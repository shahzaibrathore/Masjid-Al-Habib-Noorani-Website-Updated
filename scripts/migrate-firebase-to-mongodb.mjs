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
  if (!process.argv.includes("--dry-run")) {
    throw new Error("Only --dry-run mode is allowed.");
  }

  if (!fs.existsSync(backupPath)) {
    throw new Error("Firebase backup file nahi mili.");
  }

  const backup = JSON.parse(fs.readFileSync(backupPath, "utf8"));

  if (!backup.documents || typeof backup.documents !== "object") {
    throw new Error("Invalid backup structure.");
  }

  const client = new MongoClient(mongoUri, {
    serverSelectionTimeoutMS: 5000,
  });

  try {
    await client.connect();

    const db = client.db(databaseName);

    console.log("\nMASJID MIGRATION - DRY RUN");
    console.log("No database changes will be made.\n");

    let errors = 0;
    let totalRecords = 0;

    for (const name of recordCollections) {
      const records = backup.documents[name]?.data;

      if (!Array.isArray(records)) {
        console.log(`ERROR: ${name} is not an array.`);
        errors++;
        continue;
      }

      const ids = new Set();
      let invalid = 0;
      let duplicates = 0;

      for (const record of records) {
        if (!record || typeof record.id !== "string" || !record.id.trim()) {
          invalid++;
          continue;
        }

        if (ids.has(record.id)) duplicates++;
        ids.add(record.id);
      }

      const targetCount = await db.collection(name).countDocuments();

      console.log(
        `${name}: source=${records.length}, target=${targetCount}, invalidIDs=${invalid}, duplicateIDs=${duplicates}`
      );

      totalRecords += records.length;

      if (invalid || duplicates) errors++;

      if (targetCount > 0) {
        console.log(`STOP: ${name} is not empty.`);
        errors++;
      }
    }

    console.log("\n--- SETTINGS CHECK ---");

    for (const key of settingsKeys) {
      if (!Object.hasOwn(backup.documents, key)) {
        console.log(`ERROR: Missing setting ${key}`);
        errors++;
        continue;
      }

      const value = backup.documents[key]?.data;

      if (value === undefined) {
        console.log(`ERROR: Undefined setting ${key}`);
        errors++;
        continue;
      }

      console.log(`${key}: present (${typeof value})`);
    }

    const settingsCount = await db
      .collection("portal_settings")
      .countDocuments();

    console.log(`portal_settings existing records: ${settingsCount}`);

    if (settingsCount > 0) errors++;

    console.log("\n--- EXCLUDED DATA ---");
    console.log("passwords: intentionally excluded");

    console.log("\n--- RESULT ---");
    console.log(`Source records checked: ${totalRecords}`);
    console.log(`Errors: ${errors}`);

    if (errors === 0) {
      console.log("\nPASS: Dry-run checks successful.");
      console.log("No MongoDB records were inserted or modified.");
    } else {
      console.log("\nSTOP: Resolve errors before migration.");
    }
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error("\nDRY RUN FAILED:", error.message);
  process.exitCode = 1;
});
