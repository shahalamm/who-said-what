/**
 * Boots the built server with short phase timers, runs the integration test
 * against it, then shuts it down.
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const entry = path.join(root, "server", "dist", "index.js");
const PORT = process.env.TEST_PORT ?? "3100";

if (!existsSync(entry)) {
  console.error("Build the server first: npm run build");
  process.exit(1);
}

const server = spawn(process.execPath, [entry], {
  cwd: root,
  env: { ...process.env, PORT, ANSWER_SECONDS: "3", GUESS_SECONDS: "3" },
  stdio: ["ignore", "pipe", "pipe"],
});

let serverLog = "";
server.stdout.on("data", (d) => {
  serverLog += d;
});
server.stderr.on("data", (d) => {
  serverLog += d;
});

async function waitForHealth() {
  for (let i = 0; i < 50; i += 1) {
    try {
      const res = await fetch(`http://localhost:${PORT}/healthz`);
      if (res.ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`server did not start\n${serverLog}`);
}

try {
  await waitForHealth();
  const test = spawn(
    process.execPath,
    [path.join(root, "tests", "integration.mjs"), `http://localhost:${PORT}`],
    { cwd: root, stdio: "inherit" }
  );
  const code = await new Promise((resolve) => test.on("exit", resolve));
  if (code !== 0 && serverLog.trim()) console.error("\nServer log:\n" + serverLog);
  process.exitCode = code ?? 1;
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  server.kill("SIGTERM");
}
