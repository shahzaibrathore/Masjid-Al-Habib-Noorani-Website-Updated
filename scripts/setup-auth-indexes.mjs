import "dotenv/config";
import dns from "node:dns/promises";
import { MongoClient } from "mongodb";

if (!process.env.VERCEL) {
  dns.setServers(["8.8.8.8", "8.8.4.4"]);
}

const uri = process.env.MONGODB_URI;
const databaseName = process.env.MONGODB_DB_NAME;

if (!uri || !databaseName) {
  throw new Error("MongoDB environment configuration is missing.");
}

const client = new MongoClient(uri, {
  serverSelectionTimeoutMS: 15000,
});

try {
  await client.connect();

  const db = client.db(databaseName);

  await db.collection("admin_users").createIndex(
    { username: 1 },
    { unique: true },
  );

  await db.collection("admin_auth_sessions").createIndex(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 },
  );

  await db.collection("admin_login_attempts").createIndex(
    { createdAt: 1 },
    { expireAfterSeconds: 900 },
  );

  console.log("AUTHENTICATION INDEXES CREATED SUCCESSFULLY");

  for (const name of [
    "admin_users",
    "admin_auth_sessions",
    "admin_login_attempts",
  ]) {
    const indexes = await db.collection(name).indexes();
    console.log(`\n${name}:`);
    for (const index of indexes) {
      console.log(index.name, JSON.stringify(index.key));
    }
  }
} catch (error) {
  console.error("INDEX SETUP FAILED:", error);
  process.exitCode = 1;
} finally {
  await client.close();
}
