
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const backupDir = path.join(projectRoot, "firebase-backups");

const requiredCollections = [
  "funds",
  "members",
  "transactions",
  "other_fund_entries",
  "expenses",
  "projects",
  "commitments",
  "administrators",
  "religious_staff",
  "passwords",
  "audit_logs",
];

function report(message) {
  console.log(message);
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function getRecords(documents, collection) {
  const value = documents[collection]?.data;
  return Array.isArray(value) ? value : [];
}

function checkUniqueIds(records, collection) {
  const seen = new Set();
  let duplicates = 0;
  let missing = 0;

  for (const record of records) {
    if (!record || typeof record.id !== "string" || !record.id.trim()) {
      missing++;
      continue;
    }

    if (seen.has(record.id)) duplicates++;
    seen.add(record.id);
  }

  return { duplicates, missing };
}

function checkLinks(records, getParentId, validIds) {
  let valid = 0;
  let broken = 0;
  let missing = 0;

  for (const record of records) {
    const parentId = getParentId(record);

    if (typeof parentId !== "string" || !parentId.trim()) {
      missing++;
    } else if (validIds.has(parentId)) {
      valid++;
    } else {
      broken++;
    }
  }

  return { valid, broken, missing };
}

function safeCount(value) {
  return Array.isArray(value) ? value.length : 0;
}

async function main() {
  report("\n======================================");
  report(" MASJID WEBSITE - MIGRATION DRY RUN");
  report(" READ ONLY - NO DATABASE CHANGES");
  report("======================================\n");

  if (!fs.existsSync(backupDir)) {
    throw new Error("firebase-backups folder nahi mili.");
  }

  const files = fs.readdirSync(backupDir)
    .filter((name) =>
      name.startsWith("firebase-full-backup-") &&
      name.endsWith(".json")
    )
    .map((name) => ({
      name,
      fullPath: path.join(backupDir, name),
      modified: fs.statSync(path.join(backupDir, name)).mtimeMs,
    }))
    .sort((a, b) => b.modified - a.modified);

  if (files.length === 0) {
    throw new Error("Firebase backup JSON file nahi mili.");
  }

  const backup = JSON.parse(
    fs.readFileSync(files[0].fullPath, "utf8")
  );

  if (!isObject(backup.documents)) {
    throw new Error("Backup ka documents structure valid nahi hai.");
  }

  const documents = backup.documents;

  report("Backup file: " + files[0].name);
  report("Exported document count: " + backup.documentCount);
  report("Actual document count: " + Object.keys(documents).length);

  let errors = 0;
  let warnings = 0;

  if (backup.documentCount !== Object.keys(documents).length) {
    report("ERROR: Document count mismatch.");
    errors++;
  }

  report("\n--- COLLECTION CHECK ---");

  for (const collection of requiredCollections) {
    const exists = Object.hasOwn(documents, collection);
    const records = getRecords(documents, collection);

    if (!exists) {
      report(`MISSING COLLECTION: ${collection}`);
      warnings++;
      continue;
    }

    if (!Array.isArray(documents[collection]?.data)) {
      report(`INVALID STRUCTURE: ${collection}`);
      errors++;
      continue;
    }

    report(`${collection}: ${records.length} records`);
  }

  report("\n--- DUPLICATE ID CHECK ---");

  const collectionsWithIds = [
    "funds",
    "members",
    "transactions",
    "other_fund_entries",
    "expenses",
    "projects",
    "commitments",
    "administrators",
    "religious_staff",
  ];

  for (const collection of collectionsWithIds) {
    const records = getRecords(documents, collection);
    const result = checkUniqueIds(records, collection);

    report(
      `${collection}: duplicates=${result.duplicates}, missing IDs=${result.missing}`
    );

    if (result.duplicates > 0 || result.missing > 0) {
      errors++;
    }
  }

  report("\n--- FINANCIAL RELATIONSHIP CHECK ---");

  const funds = getRecords(documents, "funds");
  const members = getRecords(documents, "members");
  const transactions = getRecords(documents, "transactions");
  const otherEntries = getRecords(documents, "other_fund_entries");
  const expenses = getRecords(documents, "expenses");
  const projects = getRecords(documents, "projects");
  const commitments = getRecords(documents, "commitments");

  const fundIds = new Set(funds.map((item) => item.id).filter(Boolean));
  const memberIds = new Set(members.map((item) => item.id).filter(Boolean));

  const relationships = [
    ["Members -> Funds", members, (r) => r.fundId, fundIds],
    ["Transactions -> Members", transactions, (r) => r.memberId, memberIds],
    ["Other donations -> Funds", otherEntries, (r) => r.fundId, fundIds],
    ["Expenses -> Funds", expenses, (r) => r.fundId, fundIds],
    ["Projects -> Funds", projects, (r) => r.fundModuleId, fundIds],
    ["Commitments -> Funds", commitments, (r) => r.fundId, fundIds],
  ];

  for (const [label, records, getParentId, validIds] of relationships) {
    const result = checkLinks(records, getParentId, validIds);

    report(
      `${label}: valid=${result.valid}, broken=${result.broken}, missing=${result.missing}`
    );

    if (result.broken > 0) errors++;
    if (result.missing > 0) warnings++;
  }

  report("\n--- FINAL RESULT ---");
  report(`Errors: ${errors}`);
  report(`Warnings: ${warnings}`);

  if (errors === 0 && warnings === 0) {
    report("\nPASS: Basic migration checks successful.");
  } else if (errors === 0) {
    report("\nREVIEW: Warnings need checking before migration.");
  } else {
    report("\nSTOP: Fix errors before migration.");
  }

  report("\nNo Firebase or MongoDB data was modified.");
  report("No private record values were printed.\n");
}

main().catch((error) => {
  console.error("\nDRY RUN FAILED:", error.message);
  process.exitCode = 1;
});
