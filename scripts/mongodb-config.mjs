import "dotenv/config";

export const mongoUri = process.env.MONGODB_URI;
export const databaseName = process.env.MONGODB_DB_NAME;

if (!mongoUri) {
  throw new Error("MONGODB_URI missing from .env");
}

if (!databaseName) {
  throw new Error("MONGODB_DB_NAME missing from .env");
}