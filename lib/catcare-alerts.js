// Kitty Care unhappy-cat emails.
//
// The game runs in the browser. While the page is closed, each bar drops at a
// quarter of its normal rate and never below 20 (see catchUp() in
// catcare/index.html). From the bars and per-minute rates the page reports,
// projectUnhappyAt() works out when the cat's happiness (the average of the
// four bars) falls under UNHAPPY_BELOW, the in-game "Grumpy" mood.

export const STAT_IDS = ["food", "fun", "clean", "energy"];
export const UNHAPPY_BELOW = 50;
export const AWAY_SPEED = 0.25;
export const AWAY_FLOOR = 20;
// Wait this long after the cat turns unhappy before emailing, so a short
// grumpy spell while someone is playing doesn't send one.
export const GRACE_MS = 30 * 60 * 1000;
// At most one email per day, and only one per absence (see isDue).
export const MIN_EMAIL_GAP_MS = 24 * 60 * 60 * 1000;

const MAX_RATE = 20; // points per minute; the real ones are under 3

export function happiness(stats) {
  return STAT_IDS.reduce((sum, id) => sum + stats[id], 0) / STAT_IDS.length;
}

// Bars after `minutes` away, as the game's catchUp() computes them.
export function statsAfterAway(stats, rates, minutes) {
  const out = {};
  for (const id of STAT_IDS) {
    const cur = stats[id];
    let next = cur - rates[id] * AWAY_SPEED * minutes;
    if (next < AWAY_FLOOR) next = Math.min(cur, AWAY_FLOOR);
    out[id] = Math.max(0, Math.min(100, next));
  }
  return out;
}

// When the cat first counts as unhappy, as a Date. If it is unhappy already,
// that is unhappySince (when the page saw it turn unhappy) or else savedAt.
// If it never would (all rates zero and bars high) returns null.
export function projectUnhappyAt(stats, rates, savedAt, unhappySince = null) {
  const start = savedAt.getTime();
  if (happiness(stats) < UNHAPPY_BELOW) return unhappySince && unhappySince < savedAt ? unhappySince : new Date(start);
  // Happiness only falls while away, so binary-search the minute it crosses.
  let lo = 0;
  let hi = 7 * 24 * 60;
  if (happiness(statsAfterAway(stats, rates, hi)) >= UNHAPPY_BELOW) return null;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (happiness(statsAfterAway(stats, rates, mid)) < UNHAPPY_BELOW) hi = mid;
    else lo = mid;
  }
  return new Date(start + hi * 60 * 1000);
}

// Checks what the page sends. Returns { catName, stats, rates, savedAt, unhappySince } or null.
export function parseReport(body, now = Date.now()) {
  if (!body || typeof body !== "object") return null;
  const catName = typeof body.catName === "string" ? body.catName.trim().slice(0, 16) : "";
  if (!catName) return null;
  const stats = {};
  const rates = {};
  for (const id of STAT_IDS) {
    const s = Number(body.stats?.[id]);
    const r = Number(body.rates?.[id]);
    if (!Number.isFinite(s) || s < 0 || s > 100) return null;
    if (!Number.isFinite(r) || r < 0 || r > MAX_RATE) return null;
    stats[id] = s;
    rates[id] = r;
  }
  // The page's clock may be off; never trust a save time in the future.
  let savedAt = Number(body.savedAt);
  if (!Number.isFinite(savedAt) || savedAt > now || savedAt < now - MIN_EMAIL_GAP_MS * 30) savedAt = now;
  let unhappySince = Number(body.unhappySince);
  unhappySince = Number.isFinite(unhappySince) && unhappySince > 0 && unhappySince <= savedAt && unhappySince > savedAt - MIN_EMAIL_GAP_MS * 7
    ? new Date(unhappySince) : null;
  return { catName, stats, rates, savedAt: new Date(savedAt), unhappySince };
}

// A row is due when the cat has been unhappy for GRACE_MS, the player hasn't been back
// since the last email, and the last email is over a day old.
export function isDue(row, now = Date.now()) {
  if (!row.enabled) return false;
  if (new Date(row.unhappy_at).getTime() > now - GRACE_MS) return false;
  if (!row.last_emailed_at) return true;
  const last = new Date(row.last_emailed_at).getTime();
  return new Date(row.saved_at).getTime() > last && now - last >= MIN_EMAIL_GAP_MS;
}

export function realEmail(user) {
  const email = user?.email;
  if (!email || user.isAnonymous) return null;
  if (/@(anon\.nexusgames\.space|students\.invalid)$/i.test(email)) return null;
  return email;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

const NEEDS = {
  food: "hungry",
  fun: "bored",
  clean: "grubby",
  energy: "sleepy",
};

export function renderEmail({ catName, stats, rates, savedAt, siteUrl, unsubscribeUrl, now = Date.now() }) {
  const away = statsAfterAway(stats, rates, Math.max(0, (now - savedAt.getTime()) / 60000));
  const low = STAT_IDS.filter((id) => away[id] < 40).sort((a, b) => away[a] - away[b]).map((id) => NEEDS[id]);
  const feeling = low.length ? `${catName} is ${low.join(" and ").replace(/ and (?=.* and )/g, ", ")}.` : `${catName} misses you.`;
  const playUrl = `${siteUrl}/catcare/`;
  const subject = `${catName} isn't happy 😿`;
  const text = [
    `${feeling} Come back and look after ${catName}!`,
    playUrl,
    `You get this because you turned on cat emails in Kitty Care. Turn them off: ${unsubscribeUrl}`,
  ].join("\n\n");
  const name = escapeHtml(catName);
  const html = `<!doctype html>
<html><body style="font-family:system-ui,-apple-system,sans-serif;background:#ffe3ef;color:#2b1640;padding:32px">
  <h1 style="margin:0 0 12px">${name} isn't happy 😿</h1>
  <p style="font-size:18px">${escapeHtml(feeling)} Come back and look after ${name}!</p>
  <p><a href="${escapeHtml(playUrl)}" style="display:inline-block;padding:12px 20px;background:#ff8fb8;color:#2b1640;border:3px solid #2b1640;border-radius:14px;text-decoration:none;font-weight:800">Visit ${name} 🐾</a></p>
  <p style="color:#6b5f7d;font-size:13px">You get this because you turned on cat emails in Kitty Care. <a href="${escapeHtml(unsubscribeUrl)}" style="color:#6b5f7d">Turn them off</a>.</p>
</body></html>`;
  return { subject, text, html };
}

export async function sendEmail({ to, subject, text, html, idempotencyKey }) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.AUTH_EMAIL_FROM?.trim();
  if (!apiKey || !from) {
    console.error("Kitty Care email skipped: missing email configuration");
    return false;
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify({ from, to: [to], subject, text, html }),
    signal: AbortSignal.timeout(5000),
  });
  return response.ok;
}
