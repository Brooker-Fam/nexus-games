// Gym Class coach settings that educators control.
//
// An educator picks how Coach Whiskers runs class (age group, intensity, rest,
// which moves, skipping, a message from the teacher). The settings apply to
// every one of their students' Gym Class. Validation is shared with the game
// (nexus/js/gym/coach.js) so both sides agree on what is allowed.
//
// Endpoints (served under /api/auth):
//   GET  /gym/coach          { settings, managed, canEdit, updatedAt }
//                            student:  their educator's settings
//                            signed in: their own (an educator previews them)
//                            guests:   defaults, managed: false
//   POST /gym/coach/update   educator: { settings } -> { settings, updatedAt }
//   POST /gym/coach/reset    educator: back to the defaults

import { APIError, createAuthEndpoint, sessionMiddleware } from "better-auth/api";
import { cleanCoachSettings, readCoachSettings } from "../nexus/js/gym/coach.js";

function bad(code, status = "BAD_REQUEST") {
  return new APIError(status, { code, message: code });
}

function parseJson(s) {
  try { return JSON.parse(s); } catch { return null; }
}

export const gymSchema = {
  gymCoach: {
    fields: {
      educatorId: { type: "string", required: true, unique: true, references: { model: "user", field: "id", onDelete: "cascade" } },
      settings: { type: "string", required: true },
      updatedAt: { type: "date", required: true },
    },
  },
};

async function studentRow(ctx, userId) {
  return ctx.context.adapter.findOne({ model: "student", where: [{ field: "userId", value: userId }] });
}

async function requireEducator(ctx) {
  const user = ctx.context.session?.user;
  if (!user || user.isAnonymous) throw bad("sign_in_required", "UNAUTHORIZED");
  if (await studentRow(ctx, user.id)) throw bad("students_cannot_manage", "FORBIDDEN");
  return user;
}

async function findSettings(ctx, educatorId) {
  return ctx.context.adapter.findOne({ model: "gymCoach", where: [{ field: "educatorId", value: educatorId }] });
}

function reply(ctx, row, extra) {
  return ctx.json({
    settings: readCoachSettings(row ? parseJson(row.settings) : null),
    updatedAt: row?.updatedAt ?? null,
    ...extra,
  });
}

export function gym() {
  return {
    id: "gym",
    schema: gymSchema,
    endpoints: {
      gymCoachGet: createAuthEndpoint("/gym/coach", { method: "GET", use: [sessionMiddleware] }, async (ctx) => {
        const user = ctx.context.session.user;
        const student = user.isAnonymous ? null : await studentRow(ctx, user.id);
        if (student) {
          const row = await findSettings(ctx, student.educatorId);
          return reply(ctx, row, { managed: !!row, canEdit: false });
        }
        // Like classwork, any signed-in account that is not a student owns
        // settings; only the Educator Dashboard saves them.
        if (!user.isAnonymous) {
          const row = await findSettings(ctx, user.id);
          return reply(ctx, row, { managed: !!row, canEdit: true });
        }
        return reply(ctx, null, { managed: false, canEdit: false });
      }),

      gymCoachUpdate: createAuthEndpoint("/gym/coach/update", { method: "POST", use: [sessionMiddleware] }, async (ctx) => {
        const educator = await requireEducator(ctx);
        const body = ctx.body && typeof ctx.body === "object" ? ctx.body : {};
        let settings;
        try { settings = cleanCoachSettings(body.settings); }
        catch (err) { throw bad(err.message); }
        const adapter = ctx.context.adapter;
        const data = { settings: JSON.stringify(settings), updatedAt: new Date() };
        const existing = await findSettings(ctx, educator.id);
        let row;
        if (existing) {
          row = await adapter.update({ model: "gymCoach", where: [{ field: "id", value: existing.id }], update: data });
        } else {
          try {
            row = await adapter.create({ model: "gymCoach", data: { educatorId: educator.id, ...data } });
          } catch {
            // Lost a race with a second save: update the row that won.
            const winner = await findSettings(ctx, educator.id);
            if (!winner) throw bad("save_failed", "INTERNAL_SERVER_ERROR");
            row = await adapter.update({ model: "gymCoach", where: [{ field: "id", value: winner.id }], update: data });
          }
        }
        return reply(ctx, row || { ...data }, { managed: true, canEdit: true });
      }),

      gymCoachReset: createAuthEndpoint("/gym/coach/reset", { method: "POST", use: [sessionMiddleware] }, async (ctx) => {
        const educator = await requireEducator(ctx);
        await ctx.context.adapter.deleteMany({ model: "gymCoach", where: [{ field: "educatorId", value: educator.id }] });
        return reply(ctx, null, { managed: false, canEdit: true });
      }),
    },
  };
}
