// Opens the built website in a real browser (Chrome or Edge) and clicks through it.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { build } from "vite";
import { startApp, TEST_USER } from "./helpers/app.js";

let app;
let browser;
let page;
let siteDir;
const pageErrors = [];

async function openBrowser() {
  const args = ["--enable-unsafe-swiftshader"]; // 3D background without a graphics card.
  for (const channel of ["chrome", "msedge"]) {
    try {
      return await chromium.launch({ channel, args });
    } catch (error) {
      if (!/not found|doesn't exist|is not installed/i.test(error.message)) throw error;
    }
  }
  throw new Error("Google Chrome or Microsoft Edge must be installed for the browser tests.");
}

// Clicks directly on the element, because animations keep moving the page.
const click = (locator) => locator.evaluate((element) => element.click());
const button = (name) => page.getByRole("button", { name }).first();
const tabs = () => page.locator("aside button");

async function waitForRecord(find) {
  for (let i = 0; i < 50; i++) {
    const record = await find();
    if (record) return record;
    await page.waitForTimeout(200);
  }
  assert.fail("The record was not saved in the database.");
}

async function openTab(name) {
  await click(tabs().filter({ hasText: name }).first());
}

async function loginAsAdmin() {
  await click(button("Enter as Admin"));
  await page.getByPlaceholder("Enter admin username").fill(TEST_USER.username);
  await page.getByPlaceholder("Enter admin password").fill(TEST_USER.password);
  await page.keyboard.press("Enter");
  await tabs().first().waitFor();
}

before(async () => {
  siteDir = fs.mkdtempSync(path.join(os.tmpdir(), "masjid-test-site-"));
  await build({
    root: fileURLToPath(new URL("..", import.meta.url)),
    logLevel: "error",
    build: { outDir: siteDir, emptyOutDir: true, chunkSizeWarningLimit: 5000 },
  });
  app = await startApp({ siteDir });
  browser = await openBrowser();
});

beforeEach(async () => {
  await page?.context().close();
  await app.db.collection("admin_login_attempts").deleteMany({});
  pageErrors.length = 0;

  const context = await browser.newContext({ viewport: { width: 1400, height: 950 } });
  page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto(app.url);
  await button("Enter as Public").waitFor();
});

after(async () => {
  await browser?.close();
  await app?.stop();
  if (siteDir) fs.rmSync(siteDir, { recursive: true, force: true });
});

test("public site shows its sections and prayer timings", async () => {
  await click(button("Enter as Public"));
  const timings = page.locator("#namaz-timings-section");
  await timings.waitFor();
  await timings.getByText("Fajr").first().waitFor();

  const text = await timings.innerText();
  for (const prayer of ["Fajr", "Zuhr", "Asr", "Maghrib", "Isha"]) {
    assert.match(text, new RegExp(prayer, "i"));
  }
  assert.equal(await page.locator("#hero-section").count(), 1);
  assert.equal(await page.locator("#history-section").count(), 1);
  assert.deepEqual(pageErrors, []);
});

test("AI chat widget sends a message", async () => {
  await click(button("Enter as Public"));
  await click(page.locator('button[title="Ask Masjid AI Assistant!"]'));
  await page.getByPlaceholder("Sawaal likhein").fill("Salam");
  const reply = page.waitForResponse(/\/api\/ai\/chat/);
  await page.keyboard.press("Enter");
  assert.equal((await reply).status(), 503); // No API key is set during tests.
});

test("a wrong admin password is refused", async () => {
  await click(button("Enter as Admin"));
  await page.getByPlaceholder("Enter admin username").fill(TEST_USER.username);
  await page.getByPlaceholder("Enter admin password").fill("wrong");
  await page.keyboard.press("Enter");
  await page.getByText("Username or password is incorrect.").waitFor();
  assert.equal(await tabs().count(), 0);
});

test("admin login survives a reload, and logout ends it", async () => {
  await loginAsAdmin();
  await page.reload();
  await click(button("Enter as Admin"));
  await tabs().first().waitFor();

  await click(page.locator('button[title*="Go Back"]'));
  await button("Enter as Admin").waitFor();
  const status = await page.evaluate(async () => (await fetch("/api/auth/me")).status);
  assert.equal(status, 401);
});

test("every admin tab opens without errors", async () => {
  await loginAsAdmin();
  const names = await tabs().allInnerTexts();
  assert.equal(names.length, 14);

  for (const [index, name] of names.entries()) {
    await click(tabs().nth(index));
    await page.waitForTimeout(400);
    const text = await page.locator("main").innerText();
    assert.ok(text.length > 40, `The ${name.trim()} tab is empty.`);
    assert.deepEqual(pageErrors, [], `The ${name.trim()} tab caused an error.`);
  }
});

test("admin can add an announcement, a member and an expense", async () => {
  await loginAsAdmin();

  await openTab(/announcements/i);
  const announcement = page.locator("form").filter({
    has: page.getByPlaceholder("Enter statement to roll dynamically..."),
  });
  await announcement.getByPlaceholder("Ramzan-ul-Mubarak").fill("Test announcement");
  await announcement.getByPlaceholder("Enter statement to roll dynamically...").fill("Hello");
  await click(announcement.getByRole("button", { name: "Broadcast Live" }));
  await waitForRecord(async () => {
    const saved = await app.db.collection("portal_settings").findOne({ _id: "announcements" });
    return saved?.value?.find((item) => item.title === "Test announcement");
  });

  await openTab(/ledgers/i);
  const member = page.locator("form").filter({ has: page.getByPlaceholder(/e\.g\. 76/) });
  await member.getByPlaceholder("e.g. Hafiz Muhammad Mubeen Sahib").fill("Test member");
  await member.getByPlaceholder("0300-1234567").fill("0300-9999999");
  await click(member.locator('button[type="submit"]'));
  await waitForRecord(() => app.db.collection("members").findOne({ name: "Test member" }));

  const expense = page.locator("form").filter({ has: page.getByPlaceholder(/electricity bill/) });
  await expense.getByPlaceholder(/electricity bill/).fill("Test expense");
  await click(expense.getByRole("button", { name: "Save Expense" }));
  await waitForRecord(() => app.db.collection("expenses").findOne({ name: "Test expense" }));

  assert.deepEqual(pageErrors, []);
});
