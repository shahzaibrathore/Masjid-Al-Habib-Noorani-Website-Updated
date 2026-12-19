import { getDatabase, getMongoClient } from "./mongodb.js";

/**
 * Runs related MongoDB operations atomically.
 *
 * All database writes inside the callback must use the
 * supplied session. Do not perform external side effects
 * inside the transaction callback.
 */
export async function withMongoTransaction(
  operation,
) {
  const [db, client] = await Promise.all([
    getDatabase(),
    getMongoClient(),
  ]);

  const session = client.startSession();

  try {
    let result;

    await session.withTransaction(async () => {
      result = await operation(db, session);
    });

    return result;
  } finally {
    await session.endSession();
  }
}
