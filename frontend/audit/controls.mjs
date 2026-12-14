import { chromium } from "@playwright/test";
import { mkdirSync, appendFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const name = process.argv[2] || "controls",
  folder = "../.check/audit/";
mkdirSync(folder, { recursive: true });
const file = folder + name + ".jsonl";
writeFileSync(file, "");
const log = (test, data = {}) => {
  appendFileSync(
    file,
    JSON.stringify({ at: new Date(), test, ...data }) + "\n",
  );
  console.log(test);
};
const url = process.env.AION_URL || "http://127.0.0.1:8000";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1360, height: 768 } });
  const dev = await p.context().newCDPSession(p);
  let errors = 0;
  p.on("pageerror", (e) => {
    log("pageerror", { message: e.message });
    errors++;
  });
  p.on("console", (m) => {
    if (m.type() === "error")
      log("console", { message: m.text().slice(0, 160) });
  });
  await p.addInitScript(() => {
    localStorage.provider = "offline";
    const stats = (window.graphics = {
      contexts: 0,
      loss: 0,
      draws: 0,
      renders: 0,
    });
    const proto = WebGL2RenderingContext.prototype;
    const clear = proto.clear;
    proto.clear = function (...a) {
      stats.draws = 0;
      stats.renders++;
      return clear.apply(this, a);
    };
    for (const method of [
      "drawElements",
      "drawArrays",
      "drawElementsInstanced",
      "drawArraysInstanced",
    ]) {
      const fn = proto[method];
      proto[method] = function (...args) {
        stats.draws++;
        return fn.apply(this, args);
      };
    }
    const get = HTMLCanvasElement.prototype.getContext,
      seen = new WeakSet();
    HTMLCanvasElement.prototype.getContext = function (...args) {
      const context = get.apply(this, args);
      if (context instanceof WebGL2RenderingContext && !seen.has(context)) {
        seen.add(context);
        stats.contexts++;
        this.addEventListener("webglcontextlost", () => stats.loss++);
      }
      return context;
    };
  });
  p.setDefaultTimeout(25000);
  const wait = (ms) => p.waitForTimeout(ms),
    b = (n) => p.getByRole("button", { name: n, exact: true }).first(),
    click = (n) => b(n).click(),
    loc = (s) => p.locator(s),
    item = (s) => loc(s).first().innerText(),
    field = (s) => p.getByLabel(s, { exact: true });
  const choose = async (s, v) => {
    await field(s).selectOption(String(v));
    assert.equal(await field(s).inputValue(), String(v));
  };
  const fill = async (s, v) => {
    await field(s).fill(String(v));
    await wait(170);
    assert.equal(+(await field(s).inputValue()), v);
  };
  const read = () =>
    p.evaluate(() =>
      Object.fromEntries(
        [...document.querySelectorAll("dl div")].map((n) => [
          n.querySelector("dt").innerText,
          n.querySelector("dd").innerText,
        ]),
      ),
    );
  const grab = async (s) =>
    p.screenshot({ path: folder + name + "-" + s + ".jpg", type: "jpeg" });
  const full = async () => {
    await click("Fullscreen");
    await p.waitForFunction(() => !!document.fullscreenElement);
    await click("Exit fullscreen");
    await p.waitForFunction(() => !document.fullscreenElement);
  };
  async function group(test, fn) {
    if (
      process.env.ONLY_GROUPS &&
      !process.env.ONLY_GROUPS.split(",").includes(test)
    )
      return;
    try {
      await fn();
      log(test + " passed");
    } catch (e) {
      errors++;
      log(test + " failed", { message: String(e).slice(0, 650) });
      await grab(test);
      await p.goto(url);
      await p.reload();
    }
  }
  await p.goto(url);
  await group("camera", async () => {
    await loc(".planet").first().waitFor();
    await wait(2300);
    await click("Pause");
    const pos = async () => {
      const r = await b("Earth").boundingBox();
      return [r.x, r.y];
    };
    const before = await pos();
    await p.mouse.move(620, 325);
    await p.mouse.down();
    await p.mouse.move(650, 355, { steps: 12 });
    await p.mouse.up();
    await wait(980);
    const drag = await pos();
    await p.mouse.wheel(0, -140);
    await wait(600);
    const zoom = await pos();
    await p.mouse.down({ button: "right" });
    await p.mouse.move(700, 370, { steps: 8 });
    await p.mouse.up({ button: "right" });
    await wait(900);
    const pan = await pos();
    await click("Reset camera");
    await wait(2400);
    const reset = await pos();
    const delta = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    log("camera coordinates", { before, drag, zoom, pan, reset });
    assert.ok(
      delta(before, drag) > 2 &&
        delta(drag, zoom) > 2 &&
        delta(zoom, pan) > 2 &&
        delta(before, reset) < 3,
    );
    const draws = () => p.evaluate(() => window.graphics.draws);
    const on = await draws();
    await click("Orbits");
    await wait(380);
    const off = await draws();
    await click("Orbits");
    log("orbit draw calls", { on, off });
    assert.ok(off < on);
    await click("Labels");
    await loc(".planet").first().waitFor({ state: "detached" });
    await click("Labels");
    await click("Slower");
    assert.equal(await item(".transport b"), "0.5×");
    for (let j = 0; j < 7; j++) await click("Faster");
    assert.equal(await item(".transport b"), "500×");
    const paused = await pos();
    await wait(500);
    assert.deepEqual(await pos(), paused);
    await click("Play");
    await wait(1000);
    assert.ok(delta(paused, await pos()) > 2);
    await click("Pause");
    for (let j = 0; j < 6; j++) await click("Slower");
    await full();
  });
  await group("selection", async () => {
    await click("Observatory");
    await loc(".planet").first().waitFor();
    const names = [
      "Sun",
      "Mercury",
      "Venus",
      "Earth",
      "Mars",
      "Jupiter",
      "Saturn",
      "Uranus",
      "Neptune",
      "Moon",
    ];
    for (const n of names) {
      await click("Select body");
      await loc(".selector section button")
        .filter({ hasText: new RegExp("^" + n + "$") })
        .click();
      assert.equal(await item("aside h2"), n);
      assert.equal(Object.keys(await read()).length, 9);
      assert.equal(
        await loc("aside a")
          .filter({ hasText: "NASA Science" })
          .getAttribute("href"),
        "https://science.nasa.gov/" + n.toLowerCase() + "/",
      );
      await wait(1680);
      await grab(n);
      await click("Close");
    }
    await wait(2100);
    await click("Earth");
    await click("Next body →");
    assert.equal(await item("aside h2"), "Mars");
    await click("Reset camera");
    await wait(2400);
    const r = await loc("canvas").boundingBox();
    await p.mouse.click(r.x + 0.12 * r.width, r.y + 0.5 * r.height);
    assert.equal(await item("aside h2"), "Sun");
    await click("Close");
  });
  await group("settings", async () => {
    await click("Settings");
    const s = loc(".settings select");
    const widths = [];
    for (const i of [0, 2, 1]) {
      await s.first().selectOption(String(i));
      await wait(1200);
      await loc(".planet").first().waitFor();
      await wait(500);
      widths.push(await loc("canvas").evaluate((c) => c.width));
    }
    for (const i of [30, 60, 120, 10]) await s.nth(1).selectOption(String(i));
    await click("Close");
    await p.reload();
    await click("Settings");
    log("DPR settings", { widths, idle: await s.nth(1).inputValue() });
    assert.equal(await s.nth(1).inputValue(), "10");
    assert.equal(await s.first().inputValue(), "1");
    assert.ok(widths[0] < widths[2]);
    await click("Settings");
  });
  await group("chronos", async () => {
    await click("Chronos");
    await click("Next event");
    assert.equal(await field("Timeline").inputValue(), "1");
    await click("Previous event");
    const names = [];
    for (let i = 0; i < 12; i++) {
      await fill("Timeline", i);
      await wait(250);
      assert.equal(await field("Event").inputValue(), String(i));
      names.push(await item("h1"));
      assert.equal(
        (await item("aside .kicker")).toLowerCase(),
        i === 11
          ? "scientific projection"
          : i === 10
            ? "modern illustration"
            : "reconstruction",
      );
      await grab("epoch" + i);
    }
    assert.equal(new Set(names).size, 12);
    await choose("Event", 3);
    await click("1×");
    await click("2×");
    await click("Play");
    await wait(2680);
    await click("Pause");
    const idx = await field("Timeline").inputValue();
    assert.equal(idx, "4");
    await wait(2400);
    assert.equal(await field("Timeline").inputValue(), idx);
    await click("4×");
    await click("Present");
    assert.equal(await field("Timeline").inputValue(), "10");
    await full();
  });
  await group("genesis", async () => {
    await click("Genesis");
    await click("Pause");
    const first = await read();
    await wait(450);
    assert.deepEqual(await read(), first);
    await click("Play");
    await wait(550);
    assert.notEqual((await read()).Elapsed, first.Elapsed);
    await click("Restart");
    for (const speed of ["0.25×", "2×", "5×", "1×"]) {
      await click(speed);
      assert.match(await b(speed).getAttribute("class"), /active/);
    }
    const study = [];
    for (const [s, v] of [
      ["Stellar mass", 2],
      ["Planet mass", 100],
      ["Initial speed", 23],
      ["Separation", 2],
    ]) {
      await fill(s, v);
      study.push({ s, v, data: await read() });
    }
    assert.equal(new Set(study.map((x) => x.data.Total)).size, 4);
    await fill("Initial speed", 65);
    assert.equal(await item("h1"), "Escape trajectory");
    await choose("Experiment", 1);
    await fill("Launch height", 100);
    await fill("Vertical speed", 20);
    const times = [];
    for (const i of [9, 4, 2, 5, 3]) {
      await choose("Gravity source", i);
      await wait(200);
      const d = await read(),
        g = parseFloat(d.Gravity);
      times.push(d);
      assert.ok(
        Math.abs(
          parseFloat(d["Flight time"]) - (20 + Math.sqrt(400 + 200 * g)) / g,
        ) < 0.006,
      );
    }
    await choose("Experiment", 2);
    await fill("Speed", 8);
    await fill("Approach angle", -20);
    await fill("Offset", 7);
    await click("5×");
    await p.locator("h1").filter({ hasText: "Unbound flyby" }).waitFor();
    await wait(1800);
    await grab("flyby");
    const flyby = await read();
    await fill("Approach angle", 0);
    await fill("Offset", 0);
    await p.locator("h1").filter({ hasText: "Collision" }).waitFor();
    const impact = await read();
    await click("Play");
    await click("Pause");
    await full();
    log("experiment results", { study, times, flyby, impact });
  });
  await group("rover", async () => {
    await click("Pathfinder");
    await field("Objective").waitFor();
    for (const j of [1, 2, 3, 4, 0]) await choose("Objective", j);
    await click("Map view");
    await wait(1000);
    await click("Delta beds");
    await click("Start mission");
    await b("Add obstacle").click();
    await loc("aside")
      .getByText(/Rockfall at/)
      .first()
      .waitFor();
    await click("Dust storm");
    await p.waitForFunction(
      () => parseFloat([...document.querySelectorAll("dd")][1].innerText) >= 2,
    );
    await click("Pause");
    const paused = await read();
    await wait(2200);
    assert.deepEqual(await read(), paused);
    await click("Resume");
    await click("Speed 1×");
    await click("Speed 2×");
    await click("Follow rover");
    await full();
    await p
      .getByText("Mission report", { exact: true })
      .waitFor({ timeout: 50000 });
    await p.getByText("Visited cells and replanning").click();
    const cells = (
      await item(
        'details:has(summary:text-is("Visited cells and replanning")) p',
      )
    )
      .split(" → ")
      .map(Number);
    const report = await read(),
      activity = await item("aside");
    log("mission", { report, activity });
    assert.equal(cells.length - 1, parseInt(report.Distance));
    assert.equal(cells.at(-1), 388);
    assert.ok(activity.includes("Rockfall") && activity.includes("Dust"));
    await p.getByText("Sample records").click();
    await p.getByText("Sample records").click();
    await click("New terrain");
    assert.equal((await read()).Distance, "0 m");
    await click("Speed 4×");
  });
  await group("resets", async () => {
    await click("Pathfinder");
    await field("Objective").waitFor();
    const sample = async (j) => {
      await wait(1700);
      await dev.send("HeapProfiler.collectGarbage");
      const heap = await dev.send("Runtime.getHeapUsage");
      const dom = await dev.send("Memory.getDOMCounters");
      log("reset measurement", {
        j,
        heap: heap.usedSize,
        ...dom,
        ...(await p.evaluate(() => window.graphics)),
      });
    };
    await sample(0);
    for (let j = 1; j <= 40; j++) {
      if (j % 5 === 1) {
        await click("Start mission");
        await wait(2000);
      }
      await click("New terrain");
      assert.equal((await read()).Distance, "0 m");
      assert.equal((await read()).Samples, "0");
      if (j % 10 === 0) await sample(j);
    }
    await wait(1300);
    assert.equal((await read()).Elapsed, "0 s");
  });
  await group("exhibition", async () => {
    for (const [j, mod] of [
      "Observatory",
      "Chronos",
      "Genesis",
      "Pathfinder",
    ].entries()) {
      await click(mod);
      await click("Exhibition");
      await p.waitForFunction(
        () => document.fullscreenElement && document.querySelector(".planet"),
      );
      await click("Pause");
      await b("Resume exhibition").waitFor();
      if (j === 1) {
        await b("Resume exhibition").waitFor({
          state: "hidden",
          timeout: 18000,
        });
      } else await click("Resume exhibition");
      await b("Play").waitFor({ state: "hidden" });
      if (j === 2) await p.keyboard.press("Escape");
      else await click("Exit exhibition");
      await p.waitForFunction(() => !document.fullscreenElement);
      await b("Exhibition").waitFor();
    }
  });
  log("finished", { errors });
  if (errors) process.exitCode = 1;
} finally {
  await browser.close();
}
