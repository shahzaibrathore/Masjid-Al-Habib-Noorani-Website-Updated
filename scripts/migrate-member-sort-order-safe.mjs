import "dotenv/config";
import dns from "node:dns/promises";
import { MongoClient } from "mongodb";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

const client = new MongoClient(process.env.MONGODB_URI);

const expected = {
  "bazm-fund": ["bm-1", "bm-2", "bm-3"],
  "masjid-fund": ["mm-1", "mm-2", "mm-3", "mm-4", "mm-5"],
  "project-solar": ["pm-1", "pm-2"]
};

const applyChanges = process.argv.includes("--apply");

try {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB_NAME);
  const collection = db.collection("members");

  const members = await collection.find({}).toArray();

  if (members.length !== 10) {
    throw new Error(`Expected 10 members, found ${members.length}. STOP.`);
  }

  for (const [fundId, ids] of Object.entries(expected)) {
    const actual = members
      .filter(member => member.fundId === fundId)
      .sort((a, b) => String(a._id).localeCompare(String(b._id)))
      .map(member => member.id);

    if (JSON.stringify(actual) !== JSON.stringify(ids)) {
      throw new Error(`Unexpected member IDs/order for ${fundId}. STOP.`);
    }
  }

  if (members.some(member => member.sortOrder !== undefined)) {
    throw new Error("sortOrder already exists on a member. STOP.");
  }

  console.log("\n===== VERIFIED PLAN =====");

  for (const [fundId, ids] of Object.entries(expected)) {
    console.log(fundId, ids);
  }

  if (!applyChanges) {
    console.log("\nDRY RUN ONLY. No database changes made.");
  } else {
    const session = client.startSession();

    try {
      await session.withTransaction(async () => {
        for (const [fundId, ids] of Object.entries(expected)) {
          for (let index = 0; index < ids.length; index++) {
            const result = await collection.updateOne(
              {
                _id: ids[index],
                id: ids[index],
                fundId,
                sortOrder: { $exists: false }
              },
              { $set: { sortOrder: index + 1 } },
              { session }
            );

            if (result.modifiedCount !== 1) {
              throw new Error(`Update failed for ${ids[index]}.`);
            }
          }
        }

        const verification = await collection.find(
          {},
          {
            session,
            projection: { _id: 1, fundId: 1, sortOrder: 1 }
          }
        ).toArray();

        if (verification.length !== 10) {
          throw new Error("Final member count mismatch.");
        }

        for (const [fundId, ids] of Object.entries(expected)) {
          const actual = verification
            .filter(member => member.fundId === fundId)
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map(member => member._id);

          if (JSON.stringify(actual) !== JSON.stringify(ids)) {
            throw new Error(`Verification failed for ${fundId}.`);
          }
        }
      });

      console.log("\n===== SUCCESS =====");
      console.log("All 10 member sortOrder values committed and verified.");
    } finally {
      await session.endSession();
    }
  }
} finally {
  await client.close();
}
