import "dotenv/config";
import dns from "node:dns/promises";
import { MongoClient } from "mongodb";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

const client = new MongoClient(process.env.MONGODB_URI);

try {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB_NAME);

  const members = await db.collection("members").find({}).toArray();
  const transactions = await db.collection("transactions").find({}).toArray();
  const funds = await db.collection("funds").find({}).toArray();

  console.log("\n===== COLLECTION COUNTS =====");
  console.log({
    funds: funds.length,
    members: members.length,
    transactions: transactions.length
  });

  console.log("\n===== MEMBER FIELD NAMES =====");
  console.log([...new Set(members.flatMap(x => Object.keys(x)))].sort());

  console.log("\n===== MEMBER SORT ORDER VERIFICATION =====");

  for (const fund of funds) {
    const list = members
      .filter(member => member.fundId === fund.id)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    console.log({
      fundId: fund.id,
      count: list.length,
      ordering: list.map(member => ({
        id: member.id,
        sortOrder: member.sortOrder
      }))
    });
  }

  console.log("\n===== TRANSACTION FIELD NAMES =====");
  console.log([...new Set(transactions.flatMap(x => Object.keys(x)))].sort());

  console.log("\n===== INVALID MEMBER REFERENCES =====");
  console.log(
    transactions
      .filter(transaction => !members.some(member => member.id === transaction.memberId))
      .map(transaction => transaction.id)
  );

} finally {
  await client.close();
}
