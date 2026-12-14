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

  for (const [fundId, expectedIds] of Object.entries(expected)) {
    const actualIds = members
      .filter(member => member.fundId === fundId)
      .sort((a, b) => String(a._id).localeCompare(String(b._id)))
      .map(member => member.id);

    if (JSON.stringify(actualIds) !== JSON.stringify(expectedIds)) {
      throw new Error(`Member IDs/order mismatch for ${fundId}. STOP.`);
    }
  }

  if (members.some(member => member.sortOrder !== undefined)) {
    throw new Error("At least one member already has sortOrder. STOP.");
  }

  console.log("\n===== VERIFIED MIGRATION PLAN =====");

  for (const [fundId, ids] of Object.entries(expected)) {
    console.log(`\n${fundId}`);

    ids.forEach((id, index) => {
      console.log({ memberId: id, sortOrder: index + 1 });
    });
  }

  if (!applyChanges) {
    console.log("\nDRY RUN ONLY. No database records modified.");
    console.log("Review the plan before using --apply.");
  } else {
    let updated = 0;

    for (const [fundId, ids] of Object.entries(expected)) {
      for (let index = 0; index < ids.length; index++) {
        const result = await collection.updateOne(
          {
            _id: ids[index],
            id: ids[index],
            fundId,
            sortOrder: { $exists: false }
          },
          { $set: { sortOrder: index + 1 } }
        );

        if (result.modifiedCount !== 1) {
          throw new Error(`Update failed for ${ids[index]}. STOP and inspect database.`);
        }

        updated++;
      }
    }

    const verification = await collection.find(
      {},
      { projection: { _id: 1, fundId: 1, sortOrder: 1 } }
    ).toArray();

    console.log("\n===== FINAL VERIFICATION =====");
    console.log({ updated, totalMembers: verification.length });

    for (const [fundId, ids] of Object.entries(expected)) {
      const actual = verification
        .filter(member => member.fundId === fundId)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map(member => member._id);

      if (JSON.stringify(actual) !== JSON.stringify(ids)) {
        throw new Error(`Final verification failed for ${fundId}.`);
      }

      console.log(fundId, actual);
    }

    console.log("\nMigration completed and verified.");
  }
} finally {
  await client.close();
}
