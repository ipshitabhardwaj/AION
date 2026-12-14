import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, appendFileSync } from "node:fs";
import assert from "node:assert/strict";
const mode = process.argv[2],
  bad = mode === "invalid",
  live = mode === "live";
assert.ok(bad || live || mode === "local");
const port = bad ? 8217 : live ? 8218 : 8219,
  url = "http://127.0.0.1:" + port;
mkdirSync("../.check/audit", { recursive: true });
const file = "../.check/audit/" + mode + ".jsonl";
writeFileSync(file, "");
function log(test, data = {}) {
  appendFileSync(
    file,
    JSON.stringify({ at: new Date(), test, ...data }) + "\n",
  );
  console.log(test);
}
const server = spawn(".venv/Scripts/python.exe", ["backend/app/main.py"], {
  cwd: "..",
  env: {
    ...process.env,
    PORT: String(port),
    AI_PROVIDER: live ? "gemini" : bad ? "auto" : "offline",
    OLLAMA_MODEL: "none",
    ...(live ? {} : { GEMINI_API_KEY: bad ? "AION-INVALID-CREDENTIAL" : "" }),
  },
  stdio: "inherit",
});
const chrome = await chromium.launch({ channel: "chrome" });
try {
  const p = await chrome.newPage({ viewport: { width: 1360, height: 768 } });
  p.setDefaultTimeout(65000);
  const wait = (ms) => p.waitForTimeout(ms),
    loc = (s) => p.locator(s),
    btn = (t) => p.getByRole("button", { name: t, exact: true }).first(),
    click = (n) => btn(n).click(),
    title = (t) => loc("aside h2").filter({ hasText: t }).waitFor();
  let health;
  for (let i = 0; i < 100; i++) {
    try {
      health = await (await fetch(url + "/api/health")).json();
      break;
    } catch {
      await wait(400);
    }
  }
  log("config", { health });
  assert.equal(health?.gemini, mode !== "local");
  const decisions = [];
  let faults = 0;
  p.on("pageerror", (e) => {
    log("page error", { message: e.message });
    faults++;
  });
  p.on("response", async (r) => {
    if (!r.url().includes("/api/ai/")) return;
    const kind = r.url().split("/").at(-1);
    const q = r.request().postDataJSON();
    const data = {
      status: r.status(),
      kind,
      request: { question: q.question, context: JSON.parse(q.context) },
      answer: await r.json().catch(() => null),
    };
    log("ai " + kind, data);
    if (kind === "plan") decisions.push(data);
  });
  await p.goto(url);
  await click("Venus");
  await title("Venus");
  if (bad || live) {
    const ask = async (question) => {
      const f = loc("aside form").last();
      await f.locator("input").fill(question);
      await f.locator("input").press("Enter");
      await p.waitForFunction(() => {
        const a = [...document.querySelectorAll("aside form p")].at(
          -1,
        )?.innerText;
        return a && a !== "Consulting AI…";
      });
      const reply = await f.locator("p").innerText();
      assert.equal(reply.includes("Local data remains"), bad);
      log("guide UI", { reply });
    };
    if (!process.env.ROVER_ONLY) {
      await ask(
        "Why is this planet hotter than Mercury? Explain the atmospheric mechanism.",
      );
      await click("Chronos");
      await p.getByLabel("Event", { exact: true }).selectOption("6");
      await ask(
        "What is the evidence for this event and what is still debated?",
      );
      await click("Genesis");
      await click("Pause");
      const command = loc('input[placeholder="Describe one change"]');
      await command.fill("Double the stellar mass");
      await click("Preview with AI");
      const star = p.getByLabel("Stellar mass", { exact: true });
      if (bad) {
        await p.getByText(/Change unavailable/).waitFor();
        assert.equal(await star.inputValue(), "1");
      } else {
        const apply = loc("form button").filter({
          hasText: /Apply Stellar mass/,
        });
        await apply.waitFor();
        assert.equal(await star.inputValue(), "1");
        await apply.click();
        assert.equal(await star.inputValue(), "2");
        await click("Pause");
        assert.equal(await loc("h1").innerText(), "Elliptical orbit");
        await ask(
          "Explain how the mass change affected the orbit. Use only the supplied numerical results.",
        );
        await command.fill("Reduce initial speed by 30 percent");
        await loc("button").filter({ hasText: "Preview with AI" }).click();
        await loc("form button")
          .filter({ hasText: /Apply Initial speed/ })
          .click();
        assert.ok(
          Math.abs(
            +(await p.getByLabel("Initial speed").inputValue()) - 20.846,
          ) <= 0.005,
        );
      }
    }
    if (!process.env.GUIDES_ONLY) {
      await click("Pathfinder");
      await click("Speed 1×");
      await click("Speed 2×");
      await click("Start mission");
      await btn("Add obstacle").click();
      const state = async () => loc("aside").innerText();
      log("after obstacle", { text: await state() });
      await p.waitForFunction(
        () =>
          document
            .querySelector("aside small")
            ?.textContent.includes("Target") ||
          document.querySelector("details"),
      );
      await wait(350);
      log("replanned", { text: await state() });
      await p
        .getByText("Mission report", { exact: true })
        .waitFor({ timeout: 120000 });
      await p.getByText("Visited cells and replanning").click();
      log("report", { text: await state() });
      if (bad) {
        assert.ok(decisions.length === 1 && decisions[0].status === 503);
        assert.ok((await state()).includes("Complete"));
      } else
        assert.ok(
          decisions.length >= 2 && decisions.every((d) => d.status === 200),
        );
    }
  }
  if (mode === "local") await click("Close");
  if (!process.env.GUIDES_ONLY) {
    await click("Observatory");
    await loc(".planet").first().waitFor();
    await click("Settings");
    await p.getByLabel("AI provider", { exact: true }).selectOption("auto");
    await click("Close");
    await p.context().setOffline(true);
    await click("Earth");
    await title("Earth");
    if (live || bad) {
      await loc("aside form input").fill("Name this planet");
      await click("Ask AI");
      await p.getByText(/Local data remains/).waitFor();
    }
    await click("Close");
    await click("Genesis");
    if (mode === "local") {
      await wait(2500);
      log("cold navigation", {
        screen: (await loc("body").innerText()).slice(0, 200),
      });
      await p.context().setOffline(false);
      await wait(3000);
      log("network restored", {
        screen: (await loc("body").innerText()).slice(0, 200),
      });
    }
    await p.getByLabel("Initial speed").fill("23");
    await loc("h1").filter({ hasText: "Elliptical orbit" }).waitFor();
    await click("Pathfinder");
    await click("Speed 1×");
    await click("Speed 2×");
    await click("Start mission");
    await btn("Add obstacle").click();
    assert.ok(
      (await loc("aside").innerText())
        .toLowerCase()
        .includes("local heuristic"),
    );
    await p.context().setOffline(false);
    await p.getByText("Mission report", { exact: true }).waitFor();
    assert.ok((await loc("aside").innerText()).includes("Complete"));
    assert.equal(
      (await p.evaluate(async () => (await fetch("/api/health")).json()))
        .gemini,
      bad || live,
    );
    log("network interruption and restored health");
  }
  assert.equal(faults, 0);
} finally {
  server.kill();
  await chrome.close();
}
