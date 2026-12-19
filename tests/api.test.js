// Tests for the API: login, protected routes, and every admin database operation.
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, test } from "node:test";
import { startApp, TEST_USER } from "./helpers/app.js";

let app;
let cookie = "";

async function call(method, route, body, { origin = app.url, withCookie = true } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (origin) headers.Origin = origin;
  if (withCookie && cookie) headers.Cookie = cookie;

  const response = await fetch(`${app.url}/api/${route}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, headers: response.headers, data: await response.json() };
}

async function login() {
  const result = await call("POST", "auth/login", TEST_USER, { withCookie: false });
  assert.equal(result.status, 200);
  cookie = result.headers.get("set-cookie").split(";")[0];
  return result;
}

const newMember = (changes = {}) => ({
  fundId: "masjid-fund",
  name: "Test Member",
  phone: "0300-1234567",
  requiredAmount: 12000,
  remainingPrevious: 0,
  paidPrevious: 0,
  paidPreviousDate: "",
  ...changes,
});

const newExpense = (changes = {}) => ({
  fundId: "masjid-fund",
  name: "Electricity bill",
  amount: 500,
  date: "2026-01-15",
  details: "",
  monthKey: "January",
  ...changes,
});

const settings = {
  prayer_timings: [{ id: "1", prayerName: "Fajr", azaanTime: "04:15", prayerTime: "04:45", notes: "" }],
  announcements: [
    { id: "1", title: "Current", content: "Shown", active: true, expiryDate: "2099-01-01", createdAt: "2026-01-01" },
    { id: "2", title: "Expired", content: "Hidden", active: true, expiryDate: "2020-01-01", createdAt: "2020-01-01" },
    { id: "3", title: "Inactive", content: "Hidden", active: false, expiryDate: "2099-01-01", createdAt: "2026-01-01" },
  ],
  history_sections: [{ id: "1", title: "History", content: "Text", sortOrder: 1 }],
  activities: [{ id: "1", title: "Dars", timing: "Maghrib", description: "", sortOrder: 1 }],
  map_settings: { id: "1", iframeUrl: "https://www.google.com/maps/embed?pb=1", address: "Wah Cantt" },
};

before(async () => {
  app = await startApp();
});

after(async () => {
  await app?.stop();
});

describe("without login", () => {
  before(() => {
    cookie = "";
  });

  for (const route of ["admin/data", "admin/members", "admin/expenses", "admin/settings", "auth/me"]) {
    test(`GET ${route} is refused`, async () => {
      assert.equal((await call("GET", route)).status, 401);
    });
  }

  test("members and expenses cannot be added", async () => {
    assert.equal((await call("POST", "admin/members", newMember())).status, 401);
    assert.equal((await call("POST", "admin/expenses", newExpense())).status, 401);
    assert.equal(await app.db.collection("members").countDocuments(), 0);
    assert.equal(await app.db.collection("expenses").countDocuments(), 0);
  });

  test("a made-up session cookie is refused", async () => {
    cookie = `masjid_admin_session=${"a".repeat(43)}`;
    assert.equal((await call("GET", "admin/data")).status, 401);
    cookie = "";
  });
});

describe("login and logout", () => {
  beforeEach(async () => {
    cookie = "";
    await app.db.collection("admin_login_attempts").deleteMany({});
  });

  test("wrong password and unknown user get the same answer", async () => {
    const wrong = await call("POST", "auth/login", { ...TEST_USER, password: "wrong" });
    const unknown = await call("POST", "auth/login", { username: "nobody", password: "wrong" });
    assert.equal(wrong.status, 401);
    assert.equal(unknown.status, 401);
    assert.deepEqual(wrong.data, unknown.data);
  });

  test("incomplete details, wrong method and other websites are refused", async () => {
    assert.equal((await call("POST", "auth/login", { username: "tester" })).status, 400);
    assert.equal((await call("GET", "auth/login")).status, 405);
    assert.equal((await call("POST", "auth/login", TEST_USER, { origin: null })).status, 403);
    assert.equal((await call("POST", "auth/login", TEST_USER, { origin: "https://evil.example" })).status, 403);
  });

  test("correct login gives a secure session, and logout ends it", async () => {
    const result = await login();
    const setCookie = result.headers.get("set-cookie");
    assert.match(setCookie, /HttpOnly/);
    assert.match(setCookie, /SameSite=Strict/);

    const me = await call("GET", "auth/me");
    assert.equal(me.status, 200);
    assert.deepEqual(me.data, { authenticated: true, admin: { username: "tester", role: "admin" } });

    assert.equal((await call("POST", "auth/logout")).status, 200);
    assert.equal((await call("GET", "auth/me")).status, 401);
    assert.equal(await app.db.collection("admin_auth_sessions").countDocuments(), 0);
  });

  test("login is locked after 5 wrong passwords", async () => {
    for (let i = 0; i < 5; i++) {
      assert.equal((await call("POST", "auth/login", { ...TEST_USER, password: "wrong" })).status, 401);
    }
    assert.equal((await call("POST", "auth/login", TEST_USER)).status, 429);
  });
});

describe("admin operations", () => {
  beforeEach(async () => {
    for (const name of ["members", "expenses", "transactions", "audit_logs", "admin_login_attempts"]) {
      await app.db.collection(name).deleteMany({});
    }
    await login();
  });

  const memberOrder = async () =>
    (await call("GET", "admin/members")).data.members.map((m) => `${m.sortOrder}:${m.name}`);

  test("members: add, place at a position, edit and delete", async () => {
    const a = await call("POST", "admin/members", newMember({ name: "A" }));
    assert.equal(a.status, 201);
    await call("POST", "admin/members", newMember({ name: "B" }));
    await call("POST", "admin/members", newMember({ name: "C", targetSNo: 1 }));
    assert.deepEqual(await memberOrder(), ["1:C", "2:A", "3:B"]);

    const id = a.data.member.id;
    const edited = await call("PUT", "admin/members", newMember({ id, name: "A2" }));
    assert.equal(edited.status, 200);
    assert.deepEqual(await memberOrder(), ["1:C", "2:A2", "3:B"]);

    await app.db.collection("transactions").insertOne({ id: "t1", memberId: id, amount: 100 });
    const deleted = await call("DELETE", "admin/members", { id });
    assert.deepEqual(deleted.data.deleted, { memberId: id, deletedTransactions: 1 });
    assert.deepEqual(await memberOrder(), ["1:C", "2:B"]);
    assert.equal(await app.db.collection("transactions").countDocuments(), 0);

    const logs = await app.db.collection("audit_logs").find().toArray();
    assert.deepEqual(logs.map((l) => l.action).sort(), ["ADD", "ADD", "ADD", "DELETE", "EDIT"]);
  });

  test("members: invalid details are refused", async () => {
    assert.equal((await call("POST", "admin/members", newMember({ name: "" }))).status, 400);
    assert.equal((await call("POST", "admin/members", newMember({ requiredAmount: -1 }))).status, 400);
    assert.equal((await call("POST", "admin/members", newMember({ fundId: "no-such-fund" }))).status, 400);
    assert.equal((await call("DELETE", "admin/members", { id: "no-such-member" })).status, 404);
    assert.equal((await call("PATCH", "admin/members", {})).status, 405);
  });

  test("members: requests from other websites are refused", async () => {
    const result = await call("POST", "admin/members", newMember(), { origin: "https://evil.example" });
    assert.equal(result.status, 403);
  });

  test("expenses: add, edit and delete", async () => {
    const added = await call("POST", "admin/expenses", newExpense());
    assert.equal(added.status, 201);

    const id = added.data.expense.id;
    const edited = await call("PUT", "admin/expenses", newExpense({ id, amount: 750 }));
    assert.equal(edited.status, 200);
    assert.equal((await call("GET", "admin/expenses")).data.expenses[0].amount, 750);

    assert.equal((await call("DELETE", "admin/expenses", { id })).status, 200);
    assert.deepEqual((await call("GET", "admin/expenses")).data.expenses, []);
    assert.equal(await app.db.collection("audit_logs").countDocuments(), 3);
  });

  test("expenses: invalid details are refused", async () => {
    assert.equal((await call("POST", "admin/expenses", newExpense({ amount: 0 }))).status, 400);
    assert.equal((await call("POST", "admin/expenses", newExpense({ name: " " }))).status, 400);
    assert.equal((await call("PUT", "admin/expenses", newExpense({ id: "no-such-expense" }))).status, 404);
  });

  test("expenses: restore replaces the list, and a bad backup changes nothing", async () => {
    await call("POST", "admin/expenses", newExpense());
    const good = [newExpense({ id: "e1" }), newExpense({ id: "e2" })];
    const restored = await call("PUT", "admin/expenses", { action: "restore", expenses: good });
    assert.deepEqual(restored.data.restored, { previousCount: 1, restoredCount: 2 });

    const duplicated = [newExpense({ id: "e9" }), newExpense({ id: "e9" })];
    const bad = await call("PUT", "admin/expenses", { action: "restore", expenses: duplicated });
    assert.equal(bad.status, 400);
    const ids = (await call("GET", "admin/expenses")).data.expenses.map((e) => e.id);
    assert.deepEqual(ids, ["e1", "e2"]);
  });

  test("settings: each section saves and loads back", async () => {
    for (const [key, value] of Object.entries(settings)) {
      assert.equal((await call("PUT", "admin/settings", { key, value })).status, 200, key);
    }
    assert.deepEqual((await call("GET", "admin/settings")).data.settings, settings);
    assert.equal((await call("GET", "admin/data")).status, 200);
  });

  test("settings: unknown keys, unsafe maps and incomplete backups are refused", async () => {
    const unsafeMap = { ...settings.map_settings, iframeUrl: "https://evil.example/maps/embed" };
    assert.equal((await call("PUT", "admin/settings", { key: "other", value: [] })).status, 400);
    assert.equal((await call("PUT", "admin/settings", { key: "map_settings", value: unsafeMap })).status, 400);
    assert.equal((await call("PUT", "admin/settings", { action: "restore", settings: {} })).status, 400);
    assert.equal((await call("PUT", "admin/settings", { action: "restore", settings })).status, 200);
  });
});

describe("public routes", () => {
  before(() => {
    cookie = "";
  });

  test("site data shows only active, unexpired announcements", async () => {
    await app.db.collection("portal_settings").updateOne(
      { _id: "announcements" },
      { $set: { value: settings.announcements } },
      { upsert: true },
    );
    const { status, data } = await call("GET", "public/site-data");
    assert.equal(status, 200);
    assert.deepEqual(data.announcements.map((a) => a.title), ["Current"]);
    assert.ok(data.prayerTimings.length > 0);
  });

  test("AI chat checks its input and reports when no API key is set", async () => {
    assert.equal((await call("GET", "ai/chat")).status, 405);
    assert.equal((await call("POST", "ai/chat", { message: "" })).status, 400);
    assert.equal((await call("POST", "ai/chat", { message: "x".repeat(1001) })).status, 400);
    assert.equal((await call("POST", "ai/chat", { message: "Salam" })).status, 503);
  });

  test("admin AI chat is still disabled", async () => {
    assert.equal((await call("POST", "ai/admin-chat", {})).status, 410);
  });
});
