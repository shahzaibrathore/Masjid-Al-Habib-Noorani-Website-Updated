// Tests that server.js (used by "npm run dev" and "npm start") starts and responds.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { setTestEnvironment } from "./helpers/app.js";
import { getFreePort, startMongo } from "./helpers/mongo.js";

let mongo;
let server;
let url;
let output = "";

before(async () => {
  mongo = await startMongo();
  setTestEnvironment(mongo.uri, "masjid_server_test");
  const port = await getFreePort();
  url = `http://127.0.0.1:${port}`;

  server = spawn(process.execPath, ["server.js"], {
    cwd: fileURLToPath(new URL("..", import.meta.url)),
    env: { ...process.env, PORT: String(port), NODE_ENV: "development", DISABLE_HMR: "true" },
  });
  server.stdout.on("data", (text) => (output += text));
  server.stderr.on("data", (text) => (output += text));

  for (let i = 0; i < 240 && !output.includes("Server running"); i++) {
    if (server.exitCode !== null) break;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  assert.match(output, /Server running/, output);
});

after(async () => {
  if (server && server.exitCode === null) {
    const exited = new Promise((resolve) => server.once("exit", resolve));
    server.kill();
    await exited;
  }
  await mongo?.stop();
});

test("serves the website", async () => {
  const response = await fetch(url);
  assert.equal(response.status, 200);
  assert.match(await response.text(), /<div id="root">/);
});

test("serves public site data", async () => {
  const response = await fetch(`${url}/api/public/site-data`);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).success, true);
});

test("AI chat refuses an empty message", async () => {
  const response = await fetch(`${url}/api/ai/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: "" }),
  });
  assert.equal(response.status, 400);
});
