import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MongoClient } from "mongodb";
import { mongoUri, databaseName } from "./mongodb-config.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

const backupPath = path.join(
  root,
  "firebase-backups",
  "firebase-full-backup-2026-12-04T18-44-20-088Z.json"
);



const recordCollections = [
  "funds",
  "members",
  "transactions",
  "other_fund_entries",
  "expenses",
  "projects",
  "commitments",
  "administrators",
  "religious_staff",
  "audit_logs",
];

const settingsKeys = [
  "activities",
  "ai_extra_info",
  "announcements",
  "current_theme_id",
  "custom_bg_image",
  "custom_bg_opacity",
  "custom_theme_colors",
  "history_sections",
  "map_settings",
  "notice_template",
  "prayer_timings",
  "section_bg_settings",
  "section_custom_colors",
];

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const confirmImport = process.argv.includes("--confirm-import");

  if (dryRun === confirmImport) {
    throw new Error(
      "Use exactly one mode: --dry-run OR --confirm-import"
    );
  }

  if (!fs.existsSync(backupPath)) {
    throw new Error("Firebase backup file nahi mili.");
  }

  const backup = JSON.parse(fs.readFileSync(backupPath, "utf8"));

  if (!backup.documents || typeof backup.documents !== "object") {
    throw new Error("Invalid backup structure.");
  }

  const prepared = {};
  const preparedSettings = [];

  let totalRecords = 0;

  for (const name of recordCollections) {
    const records = backup.documents[name]?.data;

    if (!Array.isArray(records)) {
      throw new Error(`${name}: source data array nahi hai.`);
    }

    const ids = new Set();

    for (const record of records) {
      if (
        !record ||
        typeof record.id !== "string" ||
        !record.id.trim()
      ) {
        throw new Error(`${name}: missing or invalid record ID.`);
      }

      if (Object.hasOwn(record, "_id")) {
        throw new Error(`${name}: unexpected MongoDB _id in backup.`);
      }

      if (ids.has(record.id)) {
        throw new Error(`${name}: duplicate ID found.`);
      }

      ids.add(record.id);
    }

    prepared[name] = records.map((record) => ({
      ...record,
      _id: record.id,
    }));

    totalRecords += records.length;
  }

  for (const key of settingsKeys) {
    if (!Object.hasOwn(backup.documents, key)) {
      throw new Error(`Missing setting: ${key}`);
    }

    const value = backup.documents[key]?.data;

    if (value === undefined) {
      throw new Error(`Undefined setting: ${key}`);
    }

    preparedSettings.push({
      _id: key,
      value,
    });
  }

  const client = new MongoClient(mongoUri, {
    serverSelectionTimeoutMS: 5000,
  });

  try {
    await client.connect();

    const db = client.db(databaseName);

    console.log("\nMASJID FIREBASE -> MONGODB MIGRATION");
    console.log("Database:", databaseName);
    console.log("Mode:", dryRun ? "DRY RUN" : "ACTUAL IMPORT");
    console.log("");

    // Safety check: every destination must be empty.
    for (const name of [...recordCollections, "portal_settings"]) {
      const count = await db.collection(name).countDocuments();

      console.log(`${name}: existing records=${count}`);

      if (count !== 0) {
        throw new Error(
          `${name} is not empty. Import stopped to prevent overwriting.`
        );
      }
    }

    console.log("\n--- SOURCE DATA ---");

    for (const name of recordCollections) {
      console.log(`${name}: ${prepared[name].length} records`);
    }

    console.log(`portal_settings: ${preparedSettings.length} settings`);
    console.log("passwords: excluded");

    console.log(`\nTotal ordinary records: ${totalRecords}`);
    console.log(`Total settings: ${preparedSettings.length}`);

    if (dryRun) {
      console.log("\nPASS: Import preflight successful.");
      console.log("No MongoDB data was changed.");
      return;
    }

    console.log("\nStarting actual import...");

    for (const name of recordCollections) {
      const records = prepared[name];

      if (records.length > 0) {
        await db.collection(name).insertMany(records, {
          ordered: true,
        });
      }

      const count = await db.collection(name).countDocuments();

      if (count !== records.length) {
        throw new Error(
          `${name}: verification failed. Expected ${records.length}, found ${count}.`
        );
      }

      console.log(`IMPORTED AND VERIFIED: ${name} (${count})`);
    }

    if (preparedSettings.length > 0) {
      await db.collection("portal_settings").insertMany(
        preparedSettings,
        { ordered: true }
      );
    }

    const settingsCount = await db
      .collection("portal_settings")
      .countDocuments();

    if (settingsCount !== preparedSettings.length) {
      throw new Error(
        `portal_settings verification failed. Expected ${preparedSettings.length}, found ${settingsCount}.`
      );
    }

    console.log(
      `IMPORTED AND VERIFIED: portal_settings (${settingsCount})`
    );

    console.log("\nSUCCESS: All migration records verified.");
    console.log("Original Firebase backup was not modified.");
    console.log("Old password records were not imported.");
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error("\nMIGRATION STOPPED:", error.message);
  console.error(
    "If actual import had started, check MongoDB counts before retrying."
  );
  process.exitCode = 1;
});
