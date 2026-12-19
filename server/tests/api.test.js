// Integration tests: run with `npm test` (downloads a MongoDB binary on first run).
const { test, before, after, beforeEach, describe } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server-core");

process.env.NODE_ENV = "test";
process.env.ACCESS_TOKEN_SECRET = "test-access-secret";
process.env.REFRESH_TOKEN_SECRET = "test-refresh-secret";

const app = require("../app");
const { addDays, weekdayOf, parseDateStr } = require("../utils/dates");
const { fitCounts } = require("../services/attendance");

let mongo;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(async () => {
  await mongoose.connection.db.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
});

const register = (body = {}) =>
  request(app)
    .post("/register")
    .send({ name: "Test User", email: "test@example.com", password: "password123", ...body });

const login = async (email = "test@example.com", password = "password123") => {
  const agent = request.agent(app);
  const res = await agent.post("/login").send({ email, password });
  return { agent, res, token: res.body.accessToken };
};

const setup = async () => {
  await register();
  const { agent, token } = await login();
  const auth = (req) => req.set("Authorization", `Bearer ${token}`);
  return { agent, token, auth };
};

// 2026-01-05 is a Monday
const MONDAY = "2026-01-05";

describe("date utils", () => {
  test("validates real calendar dates", () => {
    assert.equal(parseDateStr("2026-02-28"), "2026-02-28");
    assert.equal(parseDateStr("2026-02-30"), null);
    assert.equal(parseDateStr("2026-1-1"), null);
    assert.equal(parseDateStr(123), null);
  });

  test("arithmetic is timezone independent", () => {
    assert.equal(weekdayOf(MONDAY), "monday");
    assert.equal(addDays("2026-03-28", 2), "2026-03-30"); // across DST changes
    assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  });

  test("fitCounts keeps missed, then cancelled, fills attended", () => {
    assert.deepEqual(fitCounts({ missed: 1 }, 3), { attended: 2, missed: 1, cancelled: 0 });
    assert.deepEqual(fitCounts({ missed: 3, cancelled: 1 }, 2), { attended: 0, missed: 2, cancelled: 0 });
    assert.deepEqual(fitCounts({ attended: 5 }, 2), { attended: 2, missed: 0, cancelled: 0 });
  });
});

describe("auth", () => {
  test("register validates input", async () => {
    assert.equal((await request(app).post("/register")).status, 400); // no body
    assert.equal((await register({ email: "not-an-email" })).status, 400);
    assert.equal((await register({ password: "short" })).status, 400);
    assert.equal((await register()).status, 201);
  });

  test("duplicate emails are rejected case-insensitively", async () => {
    await register();
    const res = await register({ email: "  TEST@Example.com " });
    assert.equal(res.status, 409);
  });

  test("login, refresh and logout", async () => {
    await register();

    const bad = await request(app).post("/login").send({ email: "test@example.com", password: "wrong-password" });
    assert.equal(bad.status, 401);
    const unknown = await request(app).post("/login").send({ email: "nobody@example.com", password: "password123" });
    assert.equal(unknown.status, 401);
    assert.equal(unknown.body.message, bad.body.message); // no user enumeration

    const { agent, res } = await login("Test@Example.com");
    assert.equal(res.status, 200);
    assert.ok(res.body.accessToken);
    assert.equal(res.body.user.name, "Test User");
    assert.match(res.headers["set-cookie"][0], /HttpOnly/);

    const refreshed = await agent.post("/refresh");
    assert.equal(refreshed.status, 200);
    assert.ok(refreshed.body.accessToken);

    assert.equal((await agent.post("/logout")).status, 204);
    assert.equal((await agent.post("/refresh")).status, 401);
  });

  test("logging in on a second device keeps the first session", async () => {
    await register();
    const first = await login();
    const second = await login();
    assert.equal((await first.agent.post("/refresh")).status, 200);
    assert.equal((await second.agent.post("/refresh")).status, 200);
    await second.agent.post("/logout");
    assert.equal((await first.agent.post("/refresh")).status, 200);
  });

  test("protected routes require a valid token", async () => {
    assert.equal((await request(app).get("/courses")).status, 401);
    assert.equal((await request(app).get("/courses").set("Authorization", "Bearer garbage")).status, 403);
  });

  test("debug route is gone and unknown routes 404", async () => {
    const { auth } = await setup();
    assert.equal((await auth(request(app).get("/debug/debug"))).status, 404);
    assert.equal((await request(app).get("/nope")).status, 404);
  });

  test("malformed JSON returns 400, not 500", async () => {
    const res = await request(app).post("/login").set("Content-Type", "application/json").send("{bad json");
    assert.equal(res.status, 400);
  });
});

describe("courses", () => {
  test("create validates schedule and fields", async () => {
    const { auth } = await setup();
    const post = (body) => auth(request(app).post("/courses")).send(body);

    assert.equal((await post({})).status, 400);
    assert.equal((await post({ code: "CS1", name: "X", schedule: { monday: -1 } })).status, 400);
    assert.equal((await post({ code: "CS1", name: "X", schedule: { monday: 1.5 } })).status, 400);
    assert.equal((await post({ code: "CS1", name: "X", schedule: { monday: 0 } })).status, 400);

    const ok = await post({ code: " CS1 ", name: "Intro", schedule: { monday: 2 } });
    assert.equal(ok.status, 201);
    assert.equal(ok.body.code, "CS1");
    assert.equal(ok.body.schedule.tuesday, 0);
  });

  test("edit/delete handle bad ids and other users' courses", async () => {
    const a = await setup();
    const created = await a.auth(request(app).post("/courses")).send({ code: "CS1", name: "Intro", schedule: { monday: 1 } });

    await register({ email: "other@example.com" });
    const b = await login("other@example.com");
    const bAuth = (req) => req.set("Authorization", `Bearer ${b.token}`);

    assert.equal((await a.auth(request(app).put("/courses/not-an-id")).send({ name: "Y" })).status, 404);
    assert.equal((await bAuth(request(app).put(`/courses/${created.body._id}`)).send({ name: "Y" })).status, 404);
    assert.equal((await bAuth(request(app).delete(`/courses/${created.body._id}`))).status, 404);

    const edited = await a.auth(request(app).put(`/courses/${created.body._id}`)).send({ name: "Renamed" });
    assert.equal(edited.status, 200);
    assert.equal(edited.body.name, "Renamed");

    assert.equal((await a.auth(request(app).delete(`/courses/${created.body._id}`))).status, 204);
    assert.equal((await a.auth(request(app).get("/courses"))).body.length, 0);
  });
});

describe("semester", () => {
  test("get/set with validation", async () => {
    const { auth } = await setup();
    assert.deepEqual((await auth(request(app).get("/semester"))).body, { semester: null });

    const set = (body) => auth(request(app).post("/semester")).send(body);
    assert.equal((await set({ start: "2026-02-30", end: "2026-05-01" })).status, 400);
    assert.equal((await set({ start: "2026-05-01", end: "2026-01-01" })).status, 400);
    assert.equal((await set({ start: "2026-01-01", end: "2028-01-01" })).status, 400);

    const ok = await set({ start: "2026-01-05", end: "2026-05-01" });
    assert.equal(ok.status, 200);
    assert.deepEqual(ok.body.semester, { start: "2026-01-05", end: "2026-05-01" });
  });
});

describe("attendance", () => {
  const createCourse = (auth, body) =>
    auth(request(app).post("/courses")).send(body).then((r) => r.body);

  test("unrecorded day defaults to all classes attended", async () => {
    const { auth } = await setup();
    await createCourse(auth, { code: "CS1", name: "Intro", schedule: { monday: 2 } });

    const res = await auth(request(app).get(`/attendance/${MONDAY}`));
    assert.equal(res.status, 200);
    assert.equal(res.body.recorded, false);
    assert.equal(res.body.appliedDay, "monday");
    assert.equal(res.body.classes.length, 1);
    assert.deepEqual(
      { scheduled: res.body.classes[0].scheduled, attended: res.body.classes[0].attended },
      { scheduled: 2, attended: 2 }
    );
  });

  test("partially attending a day with several classes", async () => {
    const { auth } = await setup();
    const course = await createCourse(auth, { code: "CS1", name: "Intro", schedule: { monday: 3 } });

    const put = await auth(request(app).put(`/attendance/${MONDAY}`)).send({
      classes: [{ course: course._id, attended: 1, missed: 1, cancelled: 1 }],
    });
    assert.equal(put.status, 200);
    assert.equal(put.body.recorded, true);

    const got = await auth(request(app).get(`/attendance/${MONDAY}`));
    const c = got.body.classes[0];
    assert.deepEqual([c.attended, c.missed, c.cancelled], [1, 1, 1]);

    // saving twice (the old POST-then-POST 409 bug) works
    const again = await auth(request(app).put(`/attendance/${MONDAY}`)).send({
      classes: [{ course: course._id, attended: 2, missed: 1, cancelled: 0 }],
    });
    assert.equal(again.status, 200);

    await auth(request(app).post("/semester")).send({ start: MONDAY, end: addDays(MONDAY, 6) });
    const dash = await auth(request(app).get(`/attendance/dashboard?today=${addDays(MONDAY, 6)}`));
    const m = dash.body.courses[0];
    assert.equal(m.attended, 2);
    assert.equal(m.missed, 1);
    assert.equal(m.held, 3);
    assert.equal(m.currentPercentage, 66.67);
  });

  test("counts are fitted to the timetable and validated", async () => {
    const { auth } = await setup();
    const course = await createCourse(auth, { code: "CS1", name: "Intro", schedule: { monday: 2 } });
    const put = (body) => auth(request(app).put(`/attendance/${MONDAY}`)).send(body);

    assert.equal((await put({ classes: [{ course: "bad", attended: 1 }] })).status, 400);
    assert.equal((await put({ classes: [{ course: course._id, attended: -1 }] })).status, 400);
    assert.equal((await put({ overrideDay: "funday" })).status, 400);
    assert.equal(
      (await put({ classes: [{ course: course._id, missed: 1 }, { course: course._id, missed: 1 }] })).status,
      400
    );

    const res = await put({ classes: [{ course: course._id, missed: 5 }] });
    assert.equal(res.status, 200);
    assert.deepEqual([res.body.classes[0].attended, res.body.classes[0].missed], [0, 2]);
  });

  test("timetable overrides and holidays", async () => {
    const { auth } = await setup();
    await createCourse(auth, { code: "MON", name: "Monday course", schedule: { monday: 1 } });
    const fri = await createCourse(auth, { code: "FRI", name: "Friday course", schedule: { friday: 2 } });

    const res = await auth(request(app).put(`/attendance/${MONDAY}`)).send({
      overrideDay: "friday",
      classes: [{ course: fri._id, attended: 1, missed: 1 }],
    });
    assert.equal(res.body.appliedDay, "friday");
    assert.deepEqual(res.body.classes.map((c) => c.course.code), ["FRI"]);

    const holiday = await auth(request(app).put(`/attendance/${MONDAY}`)).send({ isHoliday: true });
    assert.equal(holiday.body.isHoliday, true);
    assert.equal(holiday.body.classes.length, 0);

    const range = await auth(request(app).get(`/attendance?start=${MONDAY}&end=${addDays(MONDAY, 30)}`));
    assert.equal(range.body.length, 1);
    assert.equal(range.body[0].isHoliday, true);

    const reset = await auth(request(app).delete(`/attendance/${MONDAY}`));
    assert.equal(reset.body.recorded, false);
    assert.deepEqual(reset.body.classes.map((c) => c.course.code), ["MON"]);
  });

  test("schedule changes are reflected on stored days", async () => {
    const { auth } = await setup();
    const course = await createCourse(auth, { code: "CS1", name: "Intro", schedule: { monday: 1 } });
    await auth(request(app).put(`/attendance/${MONDAY}`)).send({ classes: [{ course: course._id, missed: 1 }] });

    await auth(request(app).put(`/courses/${course._id}`)).send({ schedule: { monday: 3 } });
    const got = await auth(request(app).get(`/attendance/${MONDAY}`));
    assert.deepEqual([got.body.classes[0].attended, got.body.classes[0].missed], [2, 1]);
  });

  test("dashboard: past defaults to attended, future only counts towards max", async () => {
    const { auth } = await setup();
    const course = await createCourse(auth, { code: "CS1", name: "Intro", schedule: { monday: 1, wednesday: 1 } });
    // Mon 5th → Sun 18th: Mondays 5, 12 and Wednesdays 7, 14 → 4 classes
    await auth(request(app).post("/semester")).send({ start: MONDAY, end: addDays(MONDAY, 13) });

    // a future day recorded as "attended" must not count as already attended
    await auth(request(app).put(`/attendance/${addDays(MONDAY, 9)}`)).send({
      classes: [{ course: course._id, missed: 1 }],
    });

    const today = addDays(MONDAY, 2); // Wednesday 7th
    const dash = await auth(request(app).get(`/attendance/dashboard?today=${today}`));
    const m = dash.body.courses[0];
    assert.equal(m.held, 2);
    assert.equal(m.attended, 2);
    assert.equal(m.remaining, 2);
    assert.equal(m.maxTotal, 4);
    assert.equal(m.maxPossiblePercentage, 75); // the future Wednesday is planned as missed
  });

  test("dashboard without semester and with invalid dates", async () => {
    const { auth } = await setup();
    const dash = await auth(request(app).get("/attendance/dashboard"));
    assert.equal(dash.status, 200);
    assert.equal(dash.body.semester, null);
    assert.equal((await auth(request(app).get("/attendance/2026-13-01"))).status, 400);
    assert.equal((await auth(request(app).get("/attendance?start=2026-01-01&end=2027-01-01"))).status, 400);
  });

  test("legacy stored records (single status per course) still work", async () => {
    const { auth, token } = await setup();
    const course = await createCourse(auth, { code: "CS1", name: "Intro", schedule: { monday: 2 } });
    const AttendanceDay = require("../models/AttendanceDay");
    const jwt = require("jsonwebtoken");
    const userId = jwt.decode(token).UserInfo.id;

    await AttendanceDay.create({
      user: userId,
      date: MONDAY,
      records: [{ course: course._id, status: "missed", count: 2 }],
    });
    const got = await auth(request(app).get(`/attendance/${MONDAY}`));
    assert.equal(got.body.classes[0].missed, 2);
  });
});

describe("hardening", () => {
  test("login is rate limited", async () => {
    let last;
    for (let i = 0; i < 21; i++) {
      last = await request(app)
        .post("/login")
        .set("x-test-rate-limit", "1")
        .send({ email: "x@example.com", password: "wrong-password" });
    }
    assert.equal(last.status, 429);
  });

  test("CORS only allows configured origins", async () => {
    const ok = await request(app).get("/health").set("Origin", "http://localhost:5173");
    assert.equal(ok.headers["access-control-allow-origin"], "http://localhost:5173");
    const evil = await request(app).get("/health").set("Origin", "https://evil.example");
    assert.equal(evil.headers["access-control-allow-origin"], undefined);
  });
});
