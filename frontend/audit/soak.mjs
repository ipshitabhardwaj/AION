import { chromium } from "@playwright/test";
import { appendFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFile } from "node:child_process";
import { cpus } from "node:os";
import { performance } from "node:perf_hooks";
const folder = "../.check/audit";
mkdirSync(folder, { recursive: true });
const file = folder + "/" + (process.argv[2] || "soak") + ".jsonl";
const seconds = Number(process.argv[3] || 1810);
const browser = await chromium.launch({
  channel: "chrome",
  args: [
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
  ],
});
try {
  const p = await browser.newPage({ viewport: { width: 1360, height: 768 } });
  const b = await browser.newBrowserCDPSession(),
    cdp = await p.context().newCDPSession(p);
  const log = (data) =>
    appendFileSync(file, JSON.stringify({ when: new Date(), ...data }) + "\n");
  writeFileSync(file, "");
  log({
    chrome: browser.version(),
    cpu: cpus()[0].model,
    cores: cpus().length,
    gpu: (await b.send("SystemInfo.getInfo")).gpu.devices.map(
      (d) => d.deviceString,
    ),
  });
  p.on("pageerror", (e) => log({ error: e.message }))
    .on("console", (m) => {
      if (m.type() === "error") log({ error: m.text() });
    })
    .on("response", (r) => {
      if (r.url().includes("/api/") || r.status() >= 400)
        log({ api: new URL(r.url()).pathname, status: r.status() });
    })
    .on("requestfailed", (r) => log({ failed: new URL(r.url()).pathname }));
  await p.addInitScript(() => {
    const raf = new Set(),
      intervals = new Set(),
      timeouts = new Set(),
      ctx = new WeakMap();
    let created = 0,
      lost = 0,
      clears = 0,
      frames = 0,
      previous = 0,
      slow = 0,
      stall = 0;
    const start = requestAnimationFrame.bind(window),
      cancel = cancelAnimationFrame.bind(window);
    window.requestAnimationFrame = (fn) => {
      const id = start((t) => {
        raf.delete(id);
        fn(t);
      });
      raf.add(id);
      return id;
    };
    window.cancelAnimationFrame = (id) => {
      raf.delete(id);
      cancel(id);
    };
    const int = setInterval.bind(window),
      timeout = setTimeout.bind(window),
      stop = clearInterval.bind(window);
    window.setInterval = (fn, ...a) => {
      const id = int(fn, ...a);
      intervals.add(id);
      return id;
    };
    window.setTimeout = (fn, ...a) => {
      if (typeof fn !== "function") return timeout(fn, ...a);
      const id = timeout(
        (...args) => {
          timeouts.delete(id);
          fn(...args);
        },
        ...a,
      );
      timeouts.add(id);
      return id;
    };
    window.clearInterval = window.clearTimeout = (id) => {
      intervals.delete(id);
      timeouts.delete(id);
      stop(id);
    };
    const proto = WebGL2RenderingContext.prototype,
      clear = proto.clear;
    proto.clear = function (...args) {
      clears++;
      return clear.apply(this, args);
    };
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (...args) {
      const gl = get.apply(this, args);
      if (gl instanceof WebGL2RenderingContext && !ctx.has(gl)) {
        created++;
        const ext = gl.getExtension("WEBGL_debug_renderer_info");
        window.renderer = ext
          ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
          : "unknown";
        const counts = {};
        ctx.set(gl, counts);
        this.resources = counts;
        this.addEventListener("webglcontextlost", () => lost++);
        for (const name of [
          "Texture",
          "Buffer",
          "Program",
          "Framebuffer",
          "Renderbuffer",
          "VertexArray",
        ]) {
          const make = gl["create" + name].bind(gl),
            del = gl["delete" + name].bind(gl),
            items = new WeakSet();
          counts[name] = 0;
          gl["create" + name] = (...a) => {
            const v = make(...a);
            if (v) {
              counts[name]++;
              items.add(v);
            }
            return v;
          };
          gl["delete" + name] = (v) => {
            if (v && items.delete(v)) counts[name]--;
            return del(v);
          };
        }
      }
      return gl;
    };
    function sample(t) {
      if (previous) {
        const dt = t - previous;
        slow += Number(dt > 50);
        stall = Math.max(stall, dt);
      }
      previous = t;
      frames++;
      start(sample);
    }
    start(sample);
    let at = performance.now();
    window.readAudit = () => {
      const now = performance.now(),
        elapsed = (now - at) / 1000;
      const result = {
        elapsed,
        frames,
        slow,
        stall,
        clears,
        created,
        lost,
        raf: raf.size,
        intervals: intervals.size,
        timeouts: timeouts.size,
        renderer: window.renderer,
        resources: document.querySelector("canvas")?.resources,
        canvases: document.querySelectorAll("canvas").length,
        mode: document.querySelector("nav .active")?.textContent,
        habitat: document.querySelector(".heading h1")?.textContent==="Habitat control"?document.querySelector(".heading small")?.textContent:null,
        scene:
          document.querySelector("aside h2")?.textContent ||
          document.querySelector("h1")?.textContent,
        full: !!document.fullscreenElement,
        tour: document.body.innerText.includes("Exit exhibition"),
        report: document.querySelector("details[open]")
          ? document.querySelector("aside p")?.textContent
          : null,
        fallback: !!document.querySelector(".fallback"),
      };
      frames = slow = stall = clears = 0;
      at = now;
      return result;
    };
  });
  await p.goto(process.env.AION_URL || "http://127.0.0.1:8000");
  await p.locator(".planet").first().waitFor({ timeout: 45000 });
  await p.getByRole("button", { name: "Exhibition", exact: true }).click();
  await p.waitForFunction(
    () => document.fullscreenElement && document.querySelector(".planet"),
  );
  const begin = performance.now();
  let cpu = new Map(),
    last = begin,
    n = 0;
  async function take() {
    const page = await p.evaluate(() => window.readAudit());
    const { processInfo } = await b.send("SystemInfo.getProcessInfo");
    const now = performance.now();
    const used = processInfo.reduce(
      (sum, d) =>
        sum + (cpu.has(d.id) ? Math.max(0, d.cpuTime - cpu.get(d.id)) : 0),
      0,
    );
    cpu = new Map(processInfo.map((d) => [d.id, d.cpuTime]));
    const stats = await cdp.send("Runtime.getHeapUsage");
    const dom = await cdp.send("Memory.getDOMCounters");
    const sec = (now - begin) / 1000;
    const record = {
      sec,
      ...page,
      cpuPct: (used * 1e5) / (now - last) / cpus().length,
      heap: stats.usedSize,
      backing: stats.backingStorageSize,
      ...dom,
    };
    last = now;
    log(record);
    if (n++ % 3 === 0) {
      const ids = processInfo.map((d) => d.id).join(",");
      execFile(
        "powershell.exe",
        [
          "-NoProfile",
          "-Command",
          "(Get-Process -Id " +
            ids +
            " -ErrorAction SilentlyContinue | Measure-Object WorkingSet64 -Sum).Sum",
        ],
        { windowsHide: true },
        (_, out) => {
          if (+out) log({ at: sec, workingSet: +out });
        },
      );
    }
    if (n % 12 === 1)
      console.log(
        Math.round(sec),
        page.mode,
        page.renderer,
        page.frames,
        page.created,
        page.lost,
      );
    return sec;
  }
  await take();
  while (true) {
    await p.waitForTimeout(5000);
    if ((await take()) >= seconds) break;
  }
  log({ completed: true });
} finally {
  await browser.close();
}
