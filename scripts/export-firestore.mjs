import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";

const config = JSON.parse(
  readFileSync(new URL("../firebase-applet-config.json", import.meta.url), "utf8")
);

const app = initializeApp(config);
const db = getFirestore(app, config.firestoreDatabaseId || undefined);

async function main() {
  console.log("Firebase se records read ho rahe hain...");

  const snapshot = await getDocs(collection(db, "portal_data"));
  const exported = {};

  snapshot.forEach((docSnap) => {
    exported[docSnap.id] = docSnap.data();
  });

  const now = new Date();
  const stamp = now.toISOString().replace(/[:.]/g, "-");
  const file = `firebase-backups/firebase-full-backup-${stamp}.json`;

  writeFileSync(file, JSON.stringify({
    projectId: config.projectId,
    exportedAt: now.toISOString(),
    collection: "portal_data",
    documentCount: snapshot.size,
    documents: exported
  }, null, 2), "utf8");

  console.log("\nBACKUP COMPLETE");
  console.log("File:", file);
  console.log("Total documents:", snapshot.size);
  console.log("\nDocument summary:");

  for (const [key, value] of Object.entries(exported)) {
    const data = value?.data;
    const count = Array.isArray(data)
      ? data.length
      : data && typeof data === "object"
        ? Object.keys(data).length
        : data == null ? 0 : 1;

    console.log(`${key}: ${count} records/items`);
  }

  console.log("\nIs JSON backup ko private rakhein. Ismein sensitive financial aur password-related data ho sakta hai.");
}

main().catch((error) => {
  console.error("Export failed:", error.message);
  process.exitCode = 1;
});
