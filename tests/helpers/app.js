// Runs the real API handlers from api/ (and optionally a built website)
// on a local port, connected to a temporary MongoDB.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import argon2 from "argon2";
import { startMongo } from "./mongo.js";

export const TEST_USER = { username: "tester", password: "test-Password-1" };

const ROUTES = {
  "/api/auth/login": "../../api/auth/login.js",
  "/api/auth/logout": "../../api/auth/logout.js",
  "/api/auth/me": "../../api/auth/me.js",
  "/api/admin/data": "../../api/admin/data.js",
  "/api/admin/members": "../../api/admin/members.js",
  "/api/admin/expenses": "../../api/admin/expenses.js",
  "/api/admin/settings": "../../api/admin/settings.js",
  "/api/public/site-data": "../../api/public/site-data.js",
  "/api/ai/admin-chat": "../../api/ai/admin-chat.js",
  "/api/ai/chat": "../../api/ai/chat.js",
};

const CONTENT_TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
};

// Must run before any file in api/ is imported. Values set here win over .env.
export function setTestEnvironment(mongoUri, databaseName) {
  process.env.MONGODB_URI = mongoUri;
  process.env.MONGODB_DB_NAME = databaseName;
  process.env.SESSION_SECRET = "test-only-secret-".repeat(5);
  process.env.GEMINI_API_KEY = ""; // Tests never call the real AI service.
}

async function seed(db) {
  await db.collection("admin_users").insertOne({
    username: TEST_USER.username,
    passwordHash: await argon2.hash(TEST_USER.password, { type: argon2.argon2id }),
    role: "admin",
    active: true,
  });

  await db.collection("funds").insertMany([
    { _id: "masjid-fund", id: "masjid-fund", name: "Masjid Fund", type: "masjid", status: "active" },
    { _id: "bazm-fund", id: "bazm-fund", name: "Bazm-e-Raza Fund", type: "bazm", status: "active" },
  ]);

  await db.collection("portal_settings").insertOne({
    _id: "prayer_timings",
    value: [
      { id: "1", prayerName: "Fajr", azaanTime: "04:15", prayerTime: "04:45", notes: "" },
      { id: "2", prayerName: "Zuhr", azaanTime: "12:30", prayerTime: "13:00", notes: "" },
      { id: "3", prayerName: "Asr", azaanTime: "16:45", prayerTime: "17:00", notes: "" },
      { id: "4", prayerName: "Maghrib", azaanTime: "19:15", prayerTime: "19:18", notes: "" },
      { id: "5", prayerName: "Isha", azaanTime: "20:45", prayerTime: "21:00", notes: "" },
    ],
  });
}

// Adds the small response helpers that Vercel gives to each handler.
function addVercelHelpers(res) {
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (data) => {
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(data));
    return res;
  };
}

export async function startApp({ siteDir } = {}) {
  const mongo = await startMongo();

  try {
    const databaseName = "masjid_test";
    setTestEnvironment(mongo.uri, databaseName);
    const db = mongo.client.db(databaseName);
    await seed(db);

    const handlers = {};
    for (const [route, file] of Object.entries(ROUTES)) {
      handlers[route] = (await import(file)).default;
    }
    const { getMongoClient } = await import("../../api/_lib/mongodb.js");

    const server = http.createServer(async (req, res) => {
      const pathname = new URL(req.url, "http://localhost").pathname;

      if (pathname.startsWith("/api/")) {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        const text = Buffer.concat(chunks).toString("utf8");
        req.body = text ? JSON.parse(text) : undefined;
        addVercelHelpers(res);

        const handler = handlers[pathname];
        if (!handler) return res.status(404).json({ error: "No such route" });
        return handler(req, res);
      }

      if (!siteDir) return res.writeHead(404).end();

      let file = path.join(siteDir, pathname);
      if (pathname === "/" || !fs.existsSync(file)) file = path.join(siteDir, "index.html");
      res.setHeader("Content-Type", CONTENT_TYPES[path.extname(file)] || "application/octet-stream");
      res.end(fs.readFileSync(file));
    });

    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

    return {
      db,
      url: `http://127.0.0.1:${server.address().port}`,
      async stop() {
        server.closeAllConnections();
        await new Promise((resolve) => server.close(resolve));
        await (await getMongoClient()).close();
        await mongo.stop();
      },
    };
  } catch (error) {
    await mongo.stop();
    throw error;
  }
}
