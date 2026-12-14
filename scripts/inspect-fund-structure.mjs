import "dotenv/config";
import dns from "node:dns/promises";
import { MongoClient } from "mongodb";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

const client = new MongoClient(process.env.MONGODB_URI);

try {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB_NAME);

  const funds = await db.collection("funds").find(
    {},
    { projection: { _id: 1, id: 1, name: 1, type: 1, status: 1 } }
  ).toArray();

  console.log("\n===== FUND RECORDS =====");
  console.log(JSON.stringify(funds, null, 2));

  const members = await db.collection("members").find(
    {},
    { projection: { _id: 1, id: 1, fundId: 1, sortOrder: 1 } }
  ).toArray();

  console.log("\n===== MEMBER ORDER SUMMARY =====");

  for (const fund of funds) {
    const fundMembers = members.filter(
      member => member.fundId === fund.id
    );

    console.log({
      fundId: fund.id,
      memberCount: fundMembers.length,
      sortOrders: fundMembers.map(member => member.sortOrder ?? null)
    });
  }

  console.log("\n===== MEMBERS WITH UNKNOWN FUND IDS =====");
  console.log(
    JSON.stringify(
      members
        .filter(member => !funds.some(fund => fund.id === member.fundId))
        .map(member => ({ id: member.id, fundId: member.fundId })),
      null,
      2
    )
  );
} finally {
  await client.close();
}
