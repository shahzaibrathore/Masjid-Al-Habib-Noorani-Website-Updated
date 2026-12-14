import "dotenv/config";
import { MongoClient } from "mongodb";
import { mongoUri, databaseName } from "./mongodb-config.mjs";
import { writeFile } from "node:fs/promises";

const client = new MongoClient(mongoUri, {
  serverSelectionTimeoutMS: 5000,
});

const getSetting = async (db, key) => {
  const doc = await db.collection("portal_settings").findOne(
    { _id: key },
    { projection: { _id: 0, value: 1 } }
  );
  return doc?.value;
};

const publicDate = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(parts.map(p => [p.type, p.value]));
  return `${values.year}-${values.month}-${values.day}`;
};

const text = value => typeof value === "string" ? value : "";

try {
  await client.connect();

  const db = client.db(databaseName);
  await db.command({ ping: 1 });

  const [
    prayers,
    announcements,
    activities,
    history,
    map,
  ] = await Promise.all([
    getSetting(db, "prayer_timings"),
    getSetting(db, "announcements"),
    getSetting(db, "activities"),
    getSetting(db, "history_sections"),
    getSetting(db, "map_settings"),
  ]);

  const today = publicDate();

  const snapshot = {
    schemaVersion: 1,
    publishedAt: new Date().toISOString(),

    prayerTimings: Array.isArray(prayers)
      ? prayers.map(item => ({
          id: text(item.id),
          prayerName: text(item.prayerName),
          azaanTime: text(item.azaanTime),
          prayerTime: text(item.prayerTime),
          notes: text(item.notes),
        }))
      : [],

    announcements: Array.isArray(announcements)
      ? announcements
          .filter(item =>
            item.active === true &&
            (!item.expiryDate || String(item.expiryDate) >= today)
          )
          .map(item => ({
            id: text(item.id),
            title: text(item.title),
            content: text(item.content),
            expiryDate: text(item.expiryDate),
          }))
      : [],

    activities: Array.isArray(activities)
      ? activities.map(item => ({
          id: text(item.id),
          title: text(item.title),
          timing: text(item.timing),
          description: text(item.description),
          sortOrder: Number(item.sortOrder) || 0,
        }))
      : [],

    historySections: Array.isArray(history)
      ? history.map(item => ({
          id: text(item.id),
          title: text(item.title),
          content: text(item.content),
          sortOrder: Number(item.sortOrder) || 0,
        }))
      : [],

    location: map && typeof map === "object"
      ? {
          address: text(map.address),
          details: text(map.details),
        }
      : null,
  };

  const outputPath = new URL("../public/site-data.json", import.meta.url);

  await writeFile(
    outputPath,
    JSON.stringify(snapshot, null, 2) + "\n",
    "utf8"
  );

  console.log("PUBLIC SNAPSHOT GENERATED");
  console.log("Prayer timings:", snapshot.prayerTimings.length);
  console.log("Announcements:", snapshot.announcements.length);
  console.log("Activities:", snapshot.activities.length);
  console.log("History sections:", snapshot.historySections.length);
  console.log("Location:", snapshot.location ? "Included" : "Not available");
  console.log("Output:", outputPath.pathname);
} catch (error) {
  console.error("Snapshot generation failed:", error.message);
  process.exitCode = 1;
} finally {
  await client.close();
}
