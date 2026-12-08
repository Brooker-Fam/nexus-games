// Kitty Care emails: tell a player when their cat isn't happy.
//
// Endpoints (served under /api/auth):
//   GET  /catcare/alerts/status       { email, enabled }: email is null when
//                                     the account can't get emails (guest,
//                                     student)
//   POST /catcare/alerts/update       { enabled, catName, stats, rates, savedAt, unhappySince }
//                                     the page sends this when alerts are on,
//                                     whenever it is closed or hidden
//   POST /catcare/alerts/unsubscribe  { token } from the link in the email
//   GET  /catcare/alerts/cron         Vercel cron (Authorization: Bearer CRON_SECRET)

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { APIError, createAuthEndpoint, sessionMiddleware } from "better-auth/api";
import { getSql } from "./db.js";
import { GRACE_MS, isDue, parseReport, projectUnhappyAt, realEmail, renderEmail, sendEmail } from "./catcare-alerts.js";

const SITE_URL = (process.env.BETTER_AUTH_URL || "https://www.nexusgames.space").replace(/\/+$/, "");
const BATCH = 100;

function bad(code, status = "BAD_REQUEST") {
  return new APIError(status, { code, message: code });
}

async function alertEmail(user) {
  const email = realEmail(user);
  if (!email) return null;
  const rows = await getSql()`SELECT 1 FROM student WHERE "userId" = ${user.id}`;
  return rows.length ? null : email;
}

function cronAuthorized(ctx) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const got = Buffer.from(ctx.headers?.get?.("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  return got.length === want.length && timingSafeEqual(got, want);
}

export async function runCatcareCron(now = Date.now()) {
  const sql = getSql();
  const rows = await sql`
    SELECT a.user_id, a.enabled, a.cat_name, a.stats, a.rates, a.saved_at, a.unhappy_at,
           a.last_emailed_at, a.unsubscribe_token, u.email, u."isAnonymous" AS is_anonymous
    FROM catcare_alert a JOIN "user" u ON u.id = a.user_id
    WHERE a.enabled AND a.unhappy_at <= ${new Date(now - GRACE_MS).toISOString()}
      AND (a.last_emailed_at IS NULL OR a.last_emailed_at < a.saved_at)
    ORDER BY a.unhappy_at
    LIMIT ${BATCH}
  `;
  let sent = 0;
  for (const row of rows) {
    if (!isDue(row, now)) continue;
    const to = realEmail({ email: row.email, isAnonymous: row.is_anonymous });
    if (!to) continue;
    const savedAt = new Date(row.saved_at);
    const email = renderEmail({
      catName: row.cat_name,
      stats: row.stats,
      rates: row.rates,
      savedAt,
      siteUrl: SITE_URL,
      unsubscribeUrl: `${SITE_URL}/catcare/?unsubscribe=${encodeURIComponent(row.unsubscribe_token)}`,
      now,
    });
    const idempotencyKey = createHash("sha256").update(JSON.stringify(["catcare", row.user_id, savedAt.toISOString()])).digest("hex");
    try {
      if (!(await sendEmail({ to, ...email, idempotencyKey }))) {
        console.error("Kitty Care email rejected by provider");
        continue;
      }
    } catch {
      console.error("Kitty Care email delivery failed");
      continue;
    }
    await sql`UPDATE catcare_alert SET last_emailed_at = ${new Date(now).toISOString()} WHERE user_id = ${row.user_id}`;
    sent++;
  }
  return { checked: rows.length, sent };
}

export function catcare() {
  return {
    id: "catcare",
    endpoints: {
      catcareAlertStatus: createAuthEndpoint("/catcare/alerts/status", { method: "GET", use: [sessionMiddleware] }, async (ctx) => {
        const user = ctx.context.session.user;
        const email = await alertEmail(user);
        if (!email) return ctx.json({ email: null, enabled: false });
        const rows = await getSql()`SELECT enabled FROM catcare_alert WHERE user_id = ${user.id}`;
        return ctx.json({ email, enabled: !!rows[0]?.enabled });
      }),

      catcareAlertUpdate: createAuthEndpoint("/catcare/alerts/update", { method: "POST", use: [sessionMiddleware] }, async (ctx) => {
        const user = ctx.context.session.user;
        const body = ctx.body && typeof ctx.body === "object" ? ctx.body : {};
        const sql = getSql();
        if (body.enabled === false) {
          await sql`UPDATE catcare_alert SET enabled = FALSE, updated_at = NOW() WHERE user_id = ${user.id}`;
          return ctx.json({ enabled: false });
        }
        const email = await alertEmail(user);
        if (!email) throw bad("no_email", "FORBIDDEN");
        const report = parseReport(body);
        if (!report) throw bad("bad_report");
        // Without an explicit enabled: true this is a routine report: it
        // updates the cat but never turns alerts back on.
        const turnOn = body.enabled === true;
        const unhappyAt = projectUnhappyAt(report.stats, report.rates, report.savedAt, report.unhappySince) ?? new Date("9999-01-01T00:00:00Z");
        const rows = await sql`
          INSERT INTO catcare_alert (user_id, enabled, cat_name, stats, rates, saved_at, unhappy_at, unsubscribe_token)
          SELECT ${user.id}, TRUE, ${report.catName}, ${JSON.stringify(report.stats)}::jsonb, ${JSON.stringify(report.rates)}::jsonb,
                 ${report.savedAt.toISOString()}, ${unhappyAt.toISOString()}, ${randomBytes(18).toString("base64url")}
          WHERE ${turnOn}::boolean
          ON CONFLICT (user_id) DO UPDATE SET
            enabled = TRUE, cat_name = EXCLUDED.cat_name, stats = EXCLUDED.stats, rates = EXCLUDED.rates,
            saved_at = EXCLUDED.saved_at, unhappy_at = EXCLUDED.unhappy_at, updated_at = NOW()
          RETURNING enabled
        `;
        if (!rows.length && !turnOn) {
          const updated = await sql`
            UPDATE catcare_alert SET cat_name = ${report.catName}, stats = ${JSON.stringify(report.stats)}::jsonb,
              rates = ${JSON.stringify(report.rates)}::jsonb, saved_at = ${report.savedAt.toISOString()},
              unhappy_at = ${unhappyAt.toISOString()}, updated_at = NOW()
            WHERE user_id = ${user.id} AND enabled AND saved_at <= ${report.savedAt.toISOString()}
            RETURNING enabled
          `;
          return ctx.json({ enabled: !!updated.length });
        }
        return ctx.json({ enabled: true });
      }),

      catcareAlertUnsubscribe: createAuthEndpoint("/catcare/alerts/unsubscribe", { method: "POST" }, async (ctx) => {
        const token = typeof ctx.body?.token === "string" ? ctx.body.token.slice(0, 100) : "";
        if (!token) throw bad("bad_token");
        const rows = await getSql()`
          UPDATE catcare_alert SET enabled = FALSE, updated_at = NOW() WHERE unsubscribe_token = ${token} RETURNING cat_name
        `;
        return ctx.json({ ok: rows.length > 0, catName: rows[0]?.cat_name ?? null });
      }),

      catcareAlertCron: createAuthEndpoint("/catcare/alerts/cron", { method: "GET" }, async (ctx) => {
        if (!cronAuthorized(ctx)) throw bad("unauthorized", "UNAUTHORIZED");
        return ctx.json(await runCatcareCron());
      }),
    },
  };
}
