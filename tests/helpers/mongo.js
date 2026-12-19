// Starts a private, temporary MongoDB server for the tests.
// The database address in .env is never used here, so real data is safe.
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { MongoClient } from "mongodb";

function findMongod() {
  if (process.env.MONGOD_PATH) return process.env.MONGOD_PATH;

  if (!spawnSync("mongod", ["--version"]).error) return "mongod";

  const base = "C:/Program Files/MongoDB/Server";
  if (fs.existsSync(base)) {
    const versions = fs
      .readdirSync(base)
      .sort((a, b) => parseFloat(b) - parseFloat(a));

    for (const version of versions) {
      const file = path.join(base, version, "bin", "mongod.exe");
      if (fs.existsSync(file)) return file;
    }
  }

  throw new Error(
    "MongoDB Server (mongod) was not found. Install MongoDB Community Server, " +
      "or set MONGOD_PATH to the full path of mongod.",
  );
}

export function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

export async function startMongo() {
  const mongodPath = findMongod();
  const port = await getFreePort();
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "masjid-test-db-"));

  const child = spawn(
    mongodPath,
    [
      "--dbpath", dataDir,
      "--port", String(port),
      "--bind_ip", "127.0.0.1",
      "--replSet", "rs0", // Transactions need a replica set.
    ],
    { stdio: "ignore" },
  );

  const exited = new Promise((resolve) => {
    child.once("exit", resolve);
    child.once("error", resolve);
  });
  const killChild = () => child.kill();
  process.once("exit", killChild);

  const uri = `mongodb://127.0.0.1:${port}/?replicaSet=rs0&directConnection=true`;
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 30000 });

  async function stop() {
    await client.close();
    killChild();
    await exited;
    process.off("exit", killChild);
    fs.rmSync(dataDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }

  try {
    const setup = new MongoClient(
      `mongodb://127.0.0.1:${port}/?directConnection=true`,
      { serverSelectionTimeoutMS: 30000 },
    );
    await setup.connect();
    await setup.db("admin").command({
      replSetInitiate: { _id: "rs0", members: [{ _id: 0, host: `127.0.0.1:${port}` }] },
    });

    let ready = false;
    for (let i = 0; i < 120 && !ready; i++) {
      ready = (await setup.db("admin").command({ hello: 1 })).isWritablePrimary;
      if (!ready) await new Promise((resolve) => setTimeout(resolve, 250));
    }
    await setup.close();
    if (!ready) throw new Error("The temporary MongoDB did not become ready.");

    await client.connect();
  } catch (error) {
    await stop();
    throw error;
  }

  return { uri, client, stop };
}
