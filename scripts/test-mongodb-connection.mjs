import { MongoClient } from "mongodb";
import { mongoUri, databaseName } from "./mongodb-config.mjs";

const uri = mongoUri;
const client = new MongoClient(uri, {
  serverSelectionTimeoutMS: 5000
});

try {
  console.log("Connecting to MongoDB...");
  await client.connect();

  const db = client.db(databaseName);
  console.log("SUCCESS: MongoDB connected!");

  const collections = await db.listCollections().toArray();

  console.log("\nDatabase: masjid_al_habib");
  console.log("Collections:");

  for (const collection of collections) {
    console.log("- " + collection.name);
  }

  console.log("\nConnection test completed successfully.");
} catch (error) {
  console.error("MongoDB connection failed:");
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await client.close();
}
