import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
const server = spawn(".venv/Scripts/python.exe", ["backend/app/main.py"], {
  cwd: "..",
  env: { ...process.env, PORT: "8238", AI_PROVIDER: "ollama" },
  stdio: "ignore",
});
const url = "http://127.0.0.1:8238";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1360, height: 768 } });
  p.setDefaultTimeout(65000);
  for (let i = 0; i < 90; i++) {
    try {
      if ((await fetch(url + "/api/health")).ok) break;
    } catch {}
    await p.waitForTimeout(500);
  }
  await p.goto(url);
  await p.locator(".planet").first().waitFor();
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await click("AION Intelligence");
  await p.getByLabel("Command", { exact: true }).fill("Take me to Saturn");
  await p.evaluate(() => {
    let previous = performance.now();
    window.sample = { n: 0, max: 0, start: previous };
    function frame(t) {
      window.sample.n++;
      window.sample.max = Math.max(t - previous, window.sample.max);
      previous = t;
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
  const answer = p.waitForResponse((r) => r.url().endsWith("ai/actions"));
  await click("Execute");
  console.log(await (await answer).json());
  console.log(
    await p.evaluate(() => ({
      ...window.sample,
      elapsed: performance.now() - window.sample.start,
    })),
  );
  await p.waitForTimeout(1700);
  console.log(await p.locator(".intelligence").innerText());
  assert.equal(await p.locator("main aside h2").innerText(), "Saturn");
} finally {
  server.kill();
  await browser.close();
}
