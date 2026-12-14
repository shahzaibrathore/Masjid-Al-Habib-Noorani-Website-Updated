import "dotenv/config";
import dns from "node:dns/promises";
import { MongoClient, type Db } from "mongodb";

const uri = process.env.MONGODB_URI;
const databaseName = process.env.MONGODB_DB_NAME;

if (!uri) {
  throw new Error("MONGODB_URI is not configured.");
}

if (!databaseName) {
  throw new Error("MONGODB_DB_NAME is not configured.");
}

// Use public DNS locally; production uses its platform DNS resolver.
if (!process.env.VERCEL) {
  dns.setServers(["8.8.8.8", "8.8.4.4"]);
}

// Reuse the connection across warm serverless function instances.
declare global {
  var __masjidMongoClientPromise: Promise<MongoClient> | undefined;
}

const clientPromise =
  globalThis.__masjidMongoClientPromise ??
  new MongoClient(uri, {
    serverSelectionTimeoutMS: 10000,
  }).connect();

globalThis.__masjidMongoClientPromise = clientPromise;

export async function getMongoClient(): Promise<MongoClient> {
  return await clientPromise;
}

export async function getDatabase(): Promise<Db> {
  const client = await getMongoClient();
  return client.db(databaseName);
}
