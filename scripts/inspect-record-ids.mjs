import "dotenv/config";
import dns from "node:dns/promises";
import { MongoClient } from "mongodb";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

const client = new MongoClient(process.env.MONGODB_URI, {
  serverSelectionTimeoutMS: 15000,
});

const collections = [
  "funds",
  "members",
  "transactions",
  "other_fund_entries",
  "expenses",
];

try {
  await client.connect();

  const db = client.db(process.env.MONGODB_DB_NAME);

  for (const name of collections) {
    const docs = await db.collection(name).find({}).limit(2).toArray();

    console.log(`\n===== ${name} =====`);
    console.log("Sample count:", docs.length);

    for (const doc of docs) {
      console.log({
        fields: Object.keys(doc),
        idType: typeof doc.id,
        idValueType: typeof doc._id,
        idEqualsMongoId: String(doc.id ?? "") === String(doc._id),
      });
    }
  }
} catch (error) {
  console.log("Read-only inspection failed:", error.message);
  process.exitCode = 1;
} finally {
  await client.close();
}
