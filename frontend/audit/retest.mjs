import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { appendFileSync, writeFileSync } from "node:fs";
const file = "../.check/audit/retest.jsonl";
writeFileSync(file, "");
const log = (test, details) => {
  appendFileSync(
    file,
    JSON.stringify({ at: new Date(), test, details }) + "\n",
  );
  console.log(test);
};
const server = spawn(
  ".venv/Scripts/python.exe",
  ["-m", "backend.tests.audit_server", "8221"],
  { cwd: "..", stdio: "inherit", env: { ...process.env, GEMINI_API_KEY: "" } },
);
const browser = await chromium.launch({ channel: "chrome" });
try {
  const url = "http://127.0.0.1:8221";
  const p = await browser.newPage({ viewport: { width: 1360, height: 768 } });
  const c = await p.context().newCDPSession(p);
  let faults = 0,
    blocked = 0,
    attempts = 0;
  p.on("pageerror", (e) => {
    faults++;
    log("error", e.message);
  });
  const click = (n) =>
    p.getByRole("button", { name: n, exact: true }).first().click();
  const wait = (n) => p.waitForTimeout(n);
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(url)).ok) break;
    } catch {}
    await wait(500);
  }
  await p.route("**/assets/Genesis-*.js", (route) => {
    attempts++;
    if (attempts === 1) {
      blocked++;
      return route.abort("internetdisconnected");
    }
    return route.continue();
  });
  await p.goto(url);
  await click("Genesis");
  await p.getByLabel("Initial speed").waitFor({ timeout: 22000 });
  log("failed chunk retried", { blocked, attempts });
  assert.ok(blocked === 1 && attempts > 1);
  await p.getByLabel("Experiment").selectOption("2");
  await p.getByLabel("Speed", { exact: true }).fill("15");
  await p.getByLabel("Offset").fill("7");
  await click("5×");
  await p.getByRole("button", { name: "Play", exact: true }).waitFor();
  const result = await p.evaluate(() => {
    const plot = document.querySelector(".plot svg").getBoundingClientRect(),
      dot = document
        .querySelector(".plot svg > circle:last-child")
        .getBoundingClientRect();
    return {
      inside:
        dot.x >= plot.x &&
        dot.y >= plot.y &&
        dot.bottom <= plot.bottom &&
        dot.right <= plot.right,
      values: document.querySelector("dl").innerText,
    };
  });
  log("flyby remained visible", result);
  assert.ok(result.inside);
  await p.screenshot({ path: "../.check/audit/flyby-fixed.jpg" });
  await p.getByLabel("Offset").fill("0");
  await p.getByText("Collision", { exact: true }).waitFor();
  assert.equal(await p.locator("dd").first().innerText(), "1.00 R⊕");
  log("contact UI", await p.locator("dl").innerText());
  await click("Observatory");
  await p.locator(".planet").first().waitFor();
  await click("Uranus");
  log("Uranus", await p.locator("dl").innerText());
  assert.ok((await p.locator("dl").innerText()).includes("8.87"));
  await click("Close");
  const sample = async (j) => {
    await wait(1100);
    await c.send("HeapProfiler.collectGarbage");
    log("collection", {
      j,
      heap: (await c.send("Runtime.getHeapUsage")).usedSize,
      ...(await c.send("Memory.getDOMCounters")),
    });
  };
  await sample(0);
  for (let j = 1; j <= 10; j++) {
    await click("Chronos");
    await p.getByLabel("Timeline").waitFor();
    await click("Pathfinder");
    await p.getByRole("button", { name: "Start mission" }).waitFor();
    await click("Genesis");
    await p.getByLabel("Initial speed").waitFor();
    await click("Observatory");
    await p.locator(".planet").first().waitFor();
    if (j % 2 === 0) await sample(j);
  }
  await click("Exhibition");
  await p.waitForFunction(
    () => document.fullscreenElement && document.querySelector(".planet"),
  );
  for (const q of [
    "aside h2",
    ".timeline",
    ".plot",
    ".mars",
    "details[open]",
    ".planet",
  ]) {
    await p.locator(q).first().waitFor({ timeout: 75000 });
    log("tour stage", q);
  }
  await click("Exit exhibition");
  assert.equal(faults, 0);
  log("retest passed");
} finally {
  server.kill();
  await browser.close();
}
