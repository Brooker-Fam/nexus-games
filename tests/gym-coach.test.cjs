// End-to-end test of the Gym Class coach settings educators control, run
// against an in-memory better-auth instance with the students and gym plugins.
const test = require("node:test");
const assert = require("node:assert/strict");

const BASE = "http://localhost:3000";

async function setup() {
  const { betterAuth } = await import("better-auth");
  const { memoryAdapter } = await import("better-auth/adapters/memory");
  const { anonymous } = await import("better-auth/plugins");
  const { students } = await import("../lib/students.js");
  const { gym } = await import("../lib/gym.js");
  const db = { user: [], session: [], account: [], verification: [], student: [], studentLoginRequest: [], gymCoach: [] };
  const auth = betterAuth({
    baseURL: BASE,
    secret: "test-secret-test-secret-test-secret-123",
    database: memoryAdapter(db),
    emailAndPassword: { enabled: true },
    rateLimit: { enabled: false },
    plugins: [gym(), students(), anonymous()],
  });

  async function call(path, { method = "POST", body, cookie } = {}) {
    const headers = { origin: BASE };
    if (body !== undefined) headers["content-type"] = "application/json";
    if (cookie) headers.cookie = cookie;
    const res = await auth.handler(new Request(BASE + "/api/auth" + path, {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body),
    }));
    const setCookie = res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
    let json = null;
    try { json = await res.json(); } catch {}
    return { status: res.status, json, cookie: setCookie };
  }

  async function signUp(email) {
    const r = await call("/sign-up/email", { body: { email, password: "password1234", name: email } });
    assert.equal(r.status, 200, JSON.stringify(r.json));
    return r.cookie;
  }

  async function addStudent(teacher, username) {
    await call("/students/add", { cookie: teacher, body: { usernames: [username] } });
    const { json } = await call("/student-login/request", { body: { username } });
    const list = await call("/students/list", { method: "GET", cookie: teacher });
    const rq = list.json.requests.find((x) => x.username === username);
    await call("/students/decide", { cookie: teacher, body: { requestId: rq.id, approve: true } });
    const r = await call("/sign-in/student", { body: { token: json.token } });
    assert.equal(r.json.status, "approved");
    return r.cookie;
  }

  return { db, call, signUp, addStudent };
}

const CLASS = {
  ageGroup: "junior",
  intensity: "light",
  rest: 20,
  lowImpact: true,
  allowSkip: false,
  excluded: ["squats", "chairHold"],
  message: "  Great   field trip, class!  ",
};

test("an educator's coach settings reach only their own students", async () => {
  const { call, signUp, addStudent, db } = await setup();
  const teacher = await signUp("teacher@example.com");
  const other = await signUp("other@example.com");
  const alex = await addStudent(teacher, "alex.k");
  const sam = await addStudent(other, "sam_1");

  // Before anything is saved, everyone gets the default coach.
  let r = await call("/gym/coach", { method: "GET", cookie: alex });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.deepEqual([r.json.managed, r.json.canEdit, r.json.settings.ageGroup], [false, false, "student"]);
  r = await call("/gym/coach", { method: "GET", cookie: teacher });
  assert.deepEqual([r.json.managed, r.json.canEdit], [false, true]);

  r = await call("/gym/coach/update", { cookie: teacher, body: { settings: CLASS } });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(r.json.settings.message, "Great field trip, class!");
  assert.deepEqual(r.json.settings.excluded, ["squats", "chairHold"]);

  r = await call("/gym/coach", { method: "GET", cookie: alex });
  assert.equal(r.json.managed, true);
  assert.equal(r.json.canEdit, false);
  assert.deepEqual(r.json.settings, { ...CLASS, message: "Great field trip, class!" });

  // The other educator's student still gets the default coach.
  r = await call("/gym/coach", { method: "GET", cookie: sam });
  assert.equal(r.json.managed, false);
  assert.equal(r.json.settings.intensity, "standard");

  // Saving again updates the one row.
  r = await call("/gym/coach/update", { cookie: teacher, body: { settings: { ...CLASS, intensity: "challenge" } } });
  assert.equal(r.status, 200);
  assert.equal(db.gymCoach.length, 1);
  r = await call("/gym/coach", { method: "GET", cookie: alex });
  assert.equal(r.json.settings.intensity, "challenge");

  // Reset goes back to the defaults.
  r = await call("/gym/coach/reset", { cookie: teacher, body: {} });
  assert.equal(r.status, 200);
  assert.equal(db.gymCoach.length, 0);
  r = await call("/gym/coach", { method: "GET", cookie: alex });
  assert.equal(r.json.managed, false);
});

test("students and guests cannot change the coach, and bad settings are refused", async () => {
  const { call, signUp, addStudent } = await setup();
  const teacher = await signUp("teacher@example.com");
  const alex = await addStudent(teacher, "alex.k");

  let r = await call("/gym/coach/update", { cookie: alex, body: { settings: CLASS } });
  assert.equal(r.status, 403);
  r = await call("/gym/coach/reset", { cookie: alex, body: {} });
  assert.equal(r.status, 403);

  const guest = (await call("/sign-in/anonymous", { body: {} })).cookie;
  r = await call("/gym/coach/update", { cookie: guest, body: { settings: CLASS } });
  assert.equal(r.status, 401);
  r = await call("/gym/coach", { method: "GET", cookie: guest });
  assert.deepEqual([r.status, r.json.managed, r.json.canEdit], [200, false, false]);

  for (const [settings, code] of [
    [{ ageGroup: "toddler" }, "age_group_invalid"],
    [{ intensity: "extreme" }, "intensity_invalid"],
    [{ rest: 2 }, "rest_invalid"],
    [{ rest: 600 }, "rest_invalid"],
    [{ excluded: ["burpees"] }, "excluded_invalid"],
    [{ excluded: ["squats", "miniSquats", "march", "punches", "reach", "toeTouch", "sideReach", "flamingo"] }, "too_few_exercises"],
    [{ message: 42 }, "message_invalid"],
  ]) {
    r = await call("/gym/coach/update", { cookie: teacher, body: { settings } });
    assert.equal(r.status, 400, JSON.stringify(settings));
    assert.equal(r.json.code, code);
  }
});
