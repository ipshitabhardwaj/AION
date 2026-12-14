import { spawn } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
import { once } from "node:events";
const server = spawn(
  ".venv/Scripts/python.exe",
  ["-m", "backend.tests.audit_server", "8227"],
  {
    cwd: "..",
    stdio: "inherit",
    env: { ...process.env, GEMINI_API_KEY: "", AI_PROVIDER: "offline" },
  },
);
const url = "http://127.0.0.1:8227";
try {
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(url)).ok) break;
    } catch {}
    await wait(500);
  }
  const child = spawn(
    process.execPath,
    [
      "audit/" + (process.argv[2] || "transitions") + ".mjs",
      process.argv[3] || "optimized",...process.argv.slice(4),
    ],
    { stdio: "inherit", env: { ...process.env, AION_URL: url } },
  );
  const [code] = await once(child, "exit");
  process.exitCode = code;
} finally {
  server.kill();
}
