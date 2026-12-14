import "dotenv/config";
import dns from "node:dns/promises";
import { MongoClient } from "mongodb";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

const client = new MongoClient(process.env.MONGODB_URI);

try {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB_NAME);

  for (const name of ["members", "transactions", "audit_logs"]) {
    const collection = db.collection(name);

    console.log(`\n===== ${name.toUpperCase()} =====`);

    const indexes = await collection.indexes();
    console.log("INDEXES:");
    console.log(JSON.stringify(indexes, null, 2));

    const duplicates = await collection.aggregate([
      { $group: { _id: "$id", count: { $sum: 1 } } },
      { $match: { count: { $gt: 1 } } },
      { $limit: 10 }
    ]).toArray();

    console.log("DUPLICATE IDS:");
    console.log(JSON.stringify(duplicates, null, 2));
  }
} finally {
  await client.close();
}
