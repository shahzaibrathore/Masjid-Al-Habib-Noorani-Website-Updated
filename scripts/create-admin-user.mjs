import "dotenv/config";
import dns from "node:dns/promises";
import argon2 from "argon2";
import { MongoClient } from "mongodb";

if (!process.env.VERCEL) {
  dns.setServers(["8.8.8.8", "8.8.4.4"]);
}

const username = "masjid_admin";
const password = process.env.ADMIN_SETUP_PASSWORD;
const uri = process.env.MONGODB_URI;
const databaseName = process.env.MONGODB_DB_NAME;

if (!uri || !databaseName) {
  throw new Error("MongoDB configuration is missing.");
}

if (!password || password.length < 12 || password.length > 256) {
  throw new Error("Password must be between 12 and 256 characters.");
}

const client = new MongoClient(uri, {
  serverSelectionTimeoutMS: 15000,
});

try {
  await client.connect();

  const db = client.db(databaseName);
  const users = db.collection("admin_users");

  const existing = await users.findOne({ username });

  if (existing) {
    console.log("STOP: Admin account already exists. No changes made.");
    process.exitCode = 1;
  } else {
    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });

    await users.insertOne({
      username,
      passwordHash,
      role: "admin",
      active: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    console.log("ADMIN ACCOUNT CREATED SUCCESSFULLY");
    console.log("Username:", username);
    console.log("Password stored as Argon2id hash.");
  }
} finally {
  await client.close();
}
