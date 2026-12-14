import "dotenv/config";
import dns from "node:dns/promises";
import { MongoClient } from "mongodb";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

const client = new MongoClient(process.env.MONGODB_URI);

try {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB_NAME);

  const members = await db.collection("members")
    .find({}, { projection: { _id: 1, id: 1, fundId: 1, sortOrder: 1 } })
    .sort({ _id: 1 })
    .toArray();

  const fundIds = [...new Set(members.map(member => member.fundId))];

  console.log("\n===== PROPOSED MEMBER SORT ORDER =====");

  for (const fundId of fundIds) {
    const fundMembers = members.filter(member => member.fundId === fundId);

    console.log(`\nFund: ${fundId}`);

    fundMembers.forEach((member, index) => {
      console.log({
        memberId: member.id,
        currentSortOrder: member.sortOrder ?? null,
        proposedSortOrder: index + 1
      });
    });
  }

  console.log("\nPreview only. No database records were modified.");
} finally {
  await client.close();
}
