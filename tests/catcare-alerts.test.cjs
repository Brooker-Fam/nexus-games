const assert = require("node:assert/strict");
const test = require("node:test");

const load = () => import("../lib/catcare-alerts.js");
const RATES = { food: 2.4, fun: 2.8, clean: 1.5, energy: 1.7 };
const T0 = Date.parse("2026-12-08T12:00:00.000Z");
const MIN = 60 * 1000;

test("away decay matches the game: quarter speed, floored at 20", async () => {
  const { statsAfterAway } = await load();
  const after = statsAfterAway({ food: 80, fun: 70, clean: 85, energy: 15 }, RATES, 10);
  assert.equal(after.food, 80 - 2.4 * 0.25 * 10);
  assert.equal(after.fun, 70 - 2.8 * 0.25 * 10);
  assert.equal(after.energy, 15, "a bar already under the floor doesn't drop further");
  const later = statsAfterAway({ food: 80, fun: 70, clean: 85, energy: 80 }, RATES, 10000);
  assert.deepEqual(later, { food: 20, fun: 20, clean: 20, energy: 20 });
});

test("projectUnhappyAt finds the minute happiness drops under 50", async () => {
  const { projectUnhappyAt, happiness, statsAfterAway } = await load();
  const stats = { food: 80, fun: 70, clean: 85, energy: 80 };
  const at = projectUnhappyAt(stats, RATES, new Date(T0));
  const minutes = (at.getTime() - T0) / MIN;
  assert.ok(minutes > 0 && Number.isInteger(minutes));
  assert.ok(happiness(statsAfterAway(stats, RATES, minutes)) < 50);
  assert.ok(happiness(statsAfterAway(stats, RATES, minutes - 1)) >= 50);
});

test("an already unhappy cat counts from when the page saw it turn unhappy", async () => {
  const { projectUnhappyAt } = await load();
  const sad = { food: 30, fun: 30, clean: 30, energy: 30 };
  assert.equal(projectUnhappyAt(sad, RATES, new Date(T0)).getTime(), T0);
  assert.equal(projectUnhappyAt(sad, RATES, new Date(T0), new Date(T0 - 20 * MIN)).getTime(), T0 - 20 * MIN);
  assert.equal(projectUnhappyAt({ food: 90, fun: 90, clean: 90, energy: 90 }, { food: 0, fun: 0, clean: 0, energy: 0 }, new Date(T0)), null);
});

test("parseReport rejects bad input and clamps the save time", async () => {
  const { parseReport } = await load();
  const ok = { catName: "  Mochi  ", stats: { food: 50, fun: 50, clean: 50, energy: 50 }, rates: RATES, savedAt: T0 - MIN, unhappySince: T0 - 5 * MIN };
  const r = parseReport(ok, T0);
  assert.equal(r.catName, "Mochi");
  assert.equal(r.savedAt.getTime(), T0 - MIN);
  assert.equal(r.unhappySince.getTime(), T0 - 5 * MIN);
  assert.equal(parseReport({ ...ok, savedAt: T0 + 60 * MIN }, T0).savedAt.getTime(), T0, "future save times are not trusted");
  assert.equal(parseReport({ ...ok, catName: "" }, T0), null);
  assert.equal(parseReport({ ...ok, stats: { ...ok.stats, fun: 101 } }, T0), null);
  assert.equal(parseReport({ ...ok, rates: { ...RATES, food: -1 } }, T0), null);
  assert.equal(parseReport({ ...ok, rates: { ...RATES, food: "x" } }, T0), null);
});

test("isDue waits out the grace period and emails once per absence, at most daily", async () => {
  const { isDue } = await load();
  const iso = (t) => new Date(t).toISOString();
  const row = { enabled: true, unhappy_at: iso(T0 - 40 * MIN), saved_at: iso(T0 - 90 * MIN), last_emailed_at: null };
  assert.equal(isDue(row, T0), true);
  assert.equal(isDue({ ...row, enabled: false }, T0), false);
  assert.equal(isDue({ ...row, unhappy_at: iso(T0 - 10 * MIN) }, T0), false, "inside the grace period");
  assert.equal(isDue({ ...row, saved_at: iso(T0 - 3 * 86400000), last_emailed_at: iso(T0 - 2 * 86400000) }, T0), false, "player hasn't been back since the last email");
  assert.equal(isDue({ ...row, saved_at: iso(T0 - 60 * MIN), last_emailed_at: iso(T0 - 2 * 3600000) }, T0), false, "emailed under a day ago");
  assert.equal(isDue({ ...row, saved_at: iso(T0 - 60 * MIN), last_emailed_at: iso(T0 - 25 * 3600000) }, T0), true);
});

test("guests and username students can't get emails", async () => {
  const { realEmail } = await load();
  assert.equal(realEmail({ email: "kid@example.com", isAnonymous: false }), "kid@example.com");
  assert.equal(realEmail({ email: "x@anon.nexusgames.space", isAnonymous: true }), null);
  assert.equal(realEmail({ email: "abc@students.invalid", isAnonymous: false }), null);
  assert.equal(realEmail(null), null);
});

test("the email names what the cat needs and escapes the cat's name", async () => {
  const { renderEmail } = await load();
  const email = renderEmail({
    catName: "<b>Mo</b>",
    stats: { food: 20, fun: 20, clean: 90, energy: 20 },
    rates: RATES,
    savedAt: new Date(T0),
    siteUrl: "https://www.nexusgames.space",
    unsubscribeUrl: "https://www.nexusgames.space/catcare/?unsubscribe=tok",
    now: T0,
  });
  assert.match(email.subject, /isn't happy/);
  assert.match(email.text, /is hungry, bored and sleepy\./);
  assert.match(email.text, /https:\/\/www\.nexusgames\.space\/catcare\//);
  assert.match(email.text, /unsubscribe=tok/);
  assert.ok(!email.html.includes("<b>Mo</b>"));
  assert.ok(email.html.includes("&lt;b&gt;Mo&lt;/b&gt;"));
});
