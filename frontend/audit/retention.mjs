import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { appendFileSync, writeFileSync } from "node:fs";
const out = "../.check/audit/" + (process.argv[2] || "retention") + ".jsonl";
writeFileSync(out, "");
const server = spawn(
  ".venv/Scripts/python.exe",
  ["-m", "backend.tests.audit_server", "8223"],
  { cwd: "..", stdio: "inherit", env: { ...process.env, GEMINI_API_KEY: "" } },
);
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1360, height: 768 } });
  const c = await p.context().newCDPSession(p);
  await p.addInitScript(() => {
    const refs = (window.refs = []),
      get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (...a) {
      const context = get.apply(this, a);
      if (context && a[0] === "webgl2" && !this.hasRef) {
        this.hasRef = true;
        refs.push({
          name: document.querySelector("nav .active")?.textContent,
          canvas: new WeakRef(this),
          context: new WeakRef(context),
        });
      }
      return context;
    };
  });
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch("http://127.0.0.1:8223")).ok) break;
    } catch {}
    await p.waitForTimeout(300);
  }
  await p.goto("http://127.0.0.1:8223");
  const click = (n) =>
    p.getByRole("button", { name: n, exact: true }).first().click();
  await p.locator(".planet").first().waitFor();
  for (const name of ["Observatory", "Chronos", "Pathfinder"]) {
    for (let j = 0; j < 4; j++) {
      await click(name);
      await p.waitForFunction(() => !!document.querySelector("canvas")?.hasRef);
      await p.waitForTimeout(520);
      await click("Genesis");
      await p.locator(".plot").waitFor();
    }
    await p.waitForTimeout(2000);
    await c.send("HeapProfiler.collectGarbage");
    const data = {
      name,
      ...(await c.send("Memory.getDOMCounters")),
      alive: await p.evaluate(() =>
        window.refs.filter((o) => o.canvas.deref()).map((o) => o.name),
      ),
    };
    appendFileSync(out, JSON.stringify(data) + "\n");
    console.log(data);
  }
} finally {
  server.kill();
  await browser.close();
}
