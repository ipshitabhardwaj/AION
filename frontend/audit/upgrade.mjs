import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { appendFileSync } from "node:fs";
const server = spawn(".venv/Scripts/python.exe", ["backend/app/main.py"], {
  cwd: "..",
  env: { ...process.env, PORT: "8234", AI_PROVIDER: "offline" },
  stdio: "ignore",
});
const url = "http://127.0.0.1:8234";
const browser = await chromium.launch({ channel: "chrome" });
const p = await browser.newPage({ viewport: { width: 1360, height: 768 } });
const log = (data) => {
  console.log(data);
  appendFileSync(
    "../.check/upgrade.jsonl",
    JSON.stringify({ time: new Date(), data }) + "\n",
  );
};
const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click(),
  field = (name) => p.getByLabel(name, { exact: true }),
  wait = (ms) => p.waitForTimeout(ms);
const shot = (n) =>
  p.screenshot({ path: "../.check/" + n + ".jpg", quality: 80 });
let errors = 0;
p.on("pageerror", (e) => {
  errors++;
  log(String(e));
});
p.setDefaultTimeout(25000);
try {
  for (let i = 0; i < 120; i++) {
    try {
      if ((await fetch(url + "/api/health")).ok) break;
    } catch {}
    await wait(500);
  }
  await p.goto(url);
  await p.locator(".planet").first().waitFor();
  await click("Settings");
  await field("AI provider").selectOption("offline");
  await click("Close");
  const cmd = async (q) => {
    await field("Command").fill(q);
    await click("Execute");
    await p.waitForFunction(
      () => document.querySelector(".intelligence p")?.innerText === "Complete",
    );
    log(q);
  };
  await click("AION Intelligence");
  await cmd("Show Saturn then open Mars");
  await p.locator("main aside h2").filter({ hasText: "Mars" }).waitFor();
  await cmd("Go to present day");
  assert.equal(await field("Timeline").inputValue(), "10");
  await cmd("Double solar mass");
  assert.equal(await field("Stellar mass").inputValue(), "2");
  await click("AION Intelligence");
  await click("Compare with reference");
  await wait(1500);
  assert.equal(await p.locator(".plot polyline").count(), 2);
  await shot("comparison");
  for (let i = 0; i < 7; i++) {
    await field("Ready experiments").selectOption(String(i));
    await wait(120);
  }
  await click("Laboratory");
  for (const [i, fieldName, value] of [
    [0, "Orbital radius", "1"],
    [1, "Cruise speed", "0.8"],
    [2, "Hover radius", "1.33"],
  ]) {
    await field("Laboratory").selectOption(String(i));
    await click("Start challenge");
    await field(fieldName).fill(value);
    await p.getByText(/Solved ·/).waitFor();
    await shot("lab" + i);
    await click("Reset lab");
  }
  await click("Habitat");
  await field("Disturbance").selectOption("0");
  await click("Essential power");
  await click("Start recovery · +1 kW");
  for (let i = 0; i < 8; i++) await click("+1 h");
  await p.getByRole("heading", { name: "Nominal" }).waitFor();
  await p.getByText(/Notebook ·/).click();
  await field("Observation").fill("Recovery after eight hours");
  await click("Save snapshot");
  const download = p.waitForEvent("download");
  await click("Export JSON");
  const file = await download;
  const fs = await import("node:fs");
  const entry = JSON.parse(fs.readFileSync(await file.path(), "utf8"))[0];
  assert.equal(entry.snapshot.battery, 44);
  log(entry);
  await shot("habitat");
  await click("Observatory");
  await click("Earth");
  await field("Compare body").selectOption("4");
  await p.getByText("Earth / Mars").waitFor();
  await click("Chronos");
  for (let i = 0; i < 12; i++) {
    await field("Event").selectOption(String(i));
    await wait(250);
    if (i === 3) await shot("moon");
  }
  await click("Pathfinder");
  await click("Mast");
  await wait(900);
  await shot("mast");
  await click("Map view");
  await click("Follow rover");
  await click("Speed 1×");
  await click("Speed 2×");
  await click("Start mission");
  await click("Add obstacle");
  await wait(1600);
  await shot("rover");
  await p.getByText("Mission report", { exact: true }).waitFor();
  log(await p.locator("main aside").innerText());
  assert.equal(errors, 0);
  log("pass");
} catch (e) {
  log((await p.locator("body").innerText()).slice(0, 700));
  await shot("upgrade-failure");
  throw e;
} finally {
  server.kill();
  await browser.close();
}
