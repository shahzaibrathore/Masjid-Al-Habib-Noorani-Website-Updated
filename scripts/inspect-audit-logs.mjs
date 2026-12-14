import "dotenv/config";
import dns from "node:dns/promises";
import { MongoClient } from "mongodb";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

const client = new MongoClient(process.env.MONGODB_URI, {
  serverSelectionTimeoutMS: 10000,
});

try {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB_NAME);
  const logs = await db.collection("audit_logs").find({}).limit(3).toArray();
  console.log(JSON.stringify(logs, null, 2));
} catch (error) {
  console.error("Audit inspection failed:", error);
  process.exitCode = 1;
} finally {
  await client.close();
}
