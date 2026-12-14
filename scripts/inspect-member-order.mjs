import "dotenv/config";
import dns from "node:dns/promises";
import { MongoClient } from "mongodb";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

const client = new MongoClient(process.env.MONGODB_URI);

try {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB_NAME);

  const members = await db.collection("members")
    .find(
      {},
      { projection: { _id: 1, id: 1, fundId: 1, sortOrder: 1 } }
    )
    .toArray();

  const transactions = await db.collection("transactions")
    .aggregate([
      { $group: { _id: "$memberId", count: { $sum: 1 } } }
    ])
    .toArray();

  const counts = new Map(
    transactions.map(item => [item._id, item.count])
  );

  console.log("\n===== MEMBER ORDER (CURRENT DATABASE RETURN ORDER) =====");

  console.log(JSON.stringify(
    members.map((member, index) => ({
      currentPosition: index + 1,
      id: member.id,
      fundId: member.fundId,
      sortOrder: member.sortOrder ?? null,
      transactionCount: counts.get(member.id) ?? 0,
      idMatchesMongoId: member.id === member._id
    })),
    null,
    2
  ));

  console.log("\n===== SUMMARY =====");
  console.log({
    totalMembers: members.length,
    membersWithSortOrder: members.filter(m => Number.isFinite(m.sortOrder)).length,
    membersWithoutSortOrder: members.filter(m => !Number.isFinite(m.sortOrder)).length,
    transactions: transactions.reduce((sum, item) => sum + item.count, 0)
  });
} finally {
  await client.close();
}
