import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MongoClient } from "mongodb";
import { mongoUri, databaseName } from "./mongodb-config.mjs";

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);

const backupPath = path.join(
  root,
  "firebase-backups",
  "firebase-full-backup-2026-12-04T18-44-20-088Z.json"
);

const collections = [
  "funds", "members", "transactions", "other_fund_entries",
  "expenses", "projects", "commitments", "administrators",
  "religious_staff", "audit_logs"
];

const settings = [
  "activities", "ai_extra_info", "announcements",
  "current_theme_id", "custom_bg_image", "custom_bg_opacity",
  "custom_theme_colors", "history_sections", "map_settings",
  "notice_template", "prayer_timings",
  "section_bg_settings", "section_custom_colors"
];

async function main() {
  const backup = JSON.parse(fs.readFileSync(backupPath, "utf8"));
  const client = new MongoClient(mongoUri);
  let errors = 0;

  try {
    await client.connect();
    const db = client.db(databaseName);
    const data = {};

    console.log("\nPOST-MIGRATION VERIFICATION\n");

    for (const name of collections) {
      const source = backup.documents[name].data;
      const target = await db.collection(name).find(
        {},
        { projection: { id: 1, fundId: 1, memberId: 1, fundModuleId: 1 } }
      ).toArray();

      const sourceIds = new Set(source.map(r => r.id));
      const targetIds = new Set(target.map(r => r.id));

      const missing = [...sourceIds].filter(id => !targetIds.has(id));
      const extra = [...targetIds].filter(id => !sourceIds.has(id));

      data[name] = target;

      const pass =
        source.length === target.length &&
        missing.length === 0 &&
        extra.length === 0;

      console.log(
        `${pass ? "PASS" : "FAIL"} ${name}: source=${source.length}, MongoDB=${target.length}, missing=${missing.length}, extra=${extra.length}`
      );

      if (!pass) errors++;
    }

    console.log("\n--- RELATIONSHIP VERIFICATION ---");

    const checks = [
      ["Members -> Funds", "members", "fundId", "funds"],
      ["Transactions -> Members", "transactions", "memberId", "members"],
      ["Other entries -> Funds", "other_fund_entries", "fundId", "funds"],
      ["Expenses -> Funds", "expenses", "fundId", "funds"],
      ["Projects -> Funds", "projects", "fundModuleId", "funds"],
      ["Commitments -> Funds", "commitments", "fundId", "funds"]
    ];

    for (const [label, child, field, parent] of checks) {
      const parentIds = new Set(data[parent].map(r => r.id));
      const broken = data[child].filter(
        r => !r[field] || !parentIds.has(r[field])
      ).length;

      console.log(`${broken === 0 ? "PASS" : "FAIL"} ${label}: broken=${broken}`);

      if (broken > 0) errors++;
    }

    console.log("\n--- SETTINGS VERIFICATION ---");

    const settingsCount = await db.collection("portal_settings").countDocuments();

    for (const key of settings) {
      const exists = await db.collection("portal_settings").findOne(
        { _id: key },
        { projection: { _id: 1 } }
      );

      console.log(`${exists ? "PASS" : "FAIL"} ${key}`);

      if (!exists) errors++;
    }

    if (settingsCount !== settings.length) errors++;

    console.log("\n--- FINAL RESULT ---");
    console.log("Settings count:", settingsCount);
    console.log("Errors:", errors);

    console.log(
      errors === 0
        ? "\nSUCCESS: Independent verification passed."
        : "\nSTOP: Verification issues need investigation."
    );

    console.log("No database records were modified.");
  } finally {
    await client.close();
  }
}

main().catch(error => {
  console.error("VERIFICATION FAILED:", error.message);
  process.exitCode = 1;
});
