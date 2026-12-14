import { chromium } from "@playwright/test";
import { writeFileSync } from "node:fs";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1360, height: 768 } });
  const results = [];
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await p.goto(process.env.AION_URL || "http://127.0.0.1:8000");
  await p.locator(".planet").first().waitFor();
  await p.waitForTimeout(1500);
  await p.screenshot({
    path:
      "../.check/audit/" + (process.argv[2] || "transitions") + "-overview.jpg",
  });
  await p.evaluate(() => {
    let prev = 0;
    function tick(t) {
      if (prev) window.maxGap = Math.max(window.maxGap, t - prev);
      prev = t;
      requestAnimationFrame(tick);
    }
    window.maxGap = 0;
    requestAnimationFrame(tick);
  });
  for (let i = 0; i < 7; i++) {
    await click("Pathfinder");
    await p.locator(".marker").first().waitFor();
    await p.waitForTimeout(1200);
    await p.evaluate(() => {
      window.maxGap = 0;
      window.t0 = performance.now();
    });
    await click("Observatory");
    await p.locator(".planet").first().waitFor();
    const labelsMs = await p.evaluate(() => performance.now() - window.t0);
    await p.waitForTimeout(2500);
    const maxGap = await p.evaluate(() => window.maxGap);
    results.push({ i, labelsMs, maxGap });
    console.log(i, labelsMs, maxGap);
  }
  writeFileSync(
    "../.check/audit/" + (process.argv[2] || "transitions") + ".json",
    JSON.stringify(results, null, 2),
  );
  await click("Earth");
  await p.waitForTimeout(2100);
  await p.screenshot({
    path:
      "../.check/audit/" + (process.argv[2] || "transitions") + "-earth.jpg",
  });
} finally {
  await browser.close();
}
