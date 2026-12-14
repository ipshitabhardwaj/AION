// No provider inference. Intercepted HTTP doubles for reproducible browser state checks.
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { appendFileSync } from "node:fs";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1360, height: 768 } });
  p.setDefaultTimeout(25000);
  const log = (s) => {
    console.log(s);
    appendFileSync(
      "../.check/audit/mocked-browser.jsonl",
      JSON.stringify({ at: new Date(), s }) + "\n",
    );
  };
  const wait = (ms) => p.waitForTimeout(ms),
    button = (name) => p.getByRole("button", { name, exact: true }).first(),
    click = (name) => button(name).click(),
    field = (name) => p.getByLabel(name, { exact: true });
  let errors = 0;
  p.on("pageerror", (e) => {
    errors++;
    log(e.message);
  });
  const provider = async (name) => {
    await click("Settings");
    await field("AI provider").selectOption(name);
    await click("Close");
  };
  await p.route("**/api/providers", (r) =>
    r.fulfill({
      json: {
        gemini: true,
        model: "cloud-test",
        default: "auto",
        tags: ["a", "b"],
        local: "a",
        timeout: 10,
      },
    }),
  );
  let response = "slow";
  await p.route("**/api/ai/**", async (r) => {
    const how = response;
    if (how === "slow") await wait(2900);
    if (how === "error")
      return r.fulfill({ status: 503, json: { detail: "quota" } });
    const provider = r.request().postDataJSON().provider;
    const data = r.request().url().endsWith("plan")
      ? { action: "move_to", target: 3 }
      : { actions: how === "mismatch" ? ["Sun"] : ["Saturn"] };
    await r
      .fulfill({
        json: { ...data, model: "test", ms: 13, failures: [], provider },
      })
      .catch(() => {});
  });
  await p.goto("http://127.0.0.1:8000");
  await p.locator(".planet").first().waitFor();
  await provider("ollama");
  await click("Settings");
  await field("Local model").selectOption("b");
  await click("Close");
  assert.equal(await p.evaluate(() => localStorage.localModel), "b");
  await click("AION Intelligence");
  await field("Command").fill("Show Saturn");
  await click("Execute");
  await click("Cancel");
  await wait(3200);
  assert.equal(await p.locator("main aside").count(), 0);
  log("cancelled late action");
  response = "mismatch";
  await click("Execute");
  await p.getByText(/Plan disagreed/).waitFor();
  assert.equal(await p.locator("main aside").count(), 0);
  log("wrong planet blocked in explicit mode");
  response = "ok";
  await field("Command").fill("visit the ringed giant");
  await click("Execute");
  await click("Discard");
  assert.equal(await p.locator("main aside").count(), 0);
  await click("Execute");
  await click("Apply plan");
  await p.locator("main aside h2").filter({ hasText: "Saturn" }).waitFor();
  await click("AION Intelligence");
  log("review discard and apply");
  await click("Pathfinder");
  response = "error";
  await click("Start mission");
  await button("Resume").waitFor();
  assert.ok(
    (await p.locator("main aside").innerText()).includes("Plan unavailable"),
  );
  assert.match(await p.locator("main dl").innerText(), /0 m/);
  log("single provider failure paused with no movement");
  response = "slow";
  await click("Resume");
  await p.getByText("Requesting AI plan", { exact: true }).first().waitFor();
  await provider("offline");
  await button("Add obstacle").waitFor();
  await p.waitForFunction(
    () =>
      !Array.from(document.querySelectorAll("button")).find(
        (el) => el.innerText === "Add obstacle",
      ).disabled,
  );
  await click("Pause");
  await wait(3100);
  const state = await p.locator("main aside").innerText();
  assert.match(state, /LOCAL HEURISTIC/i);
  assert.match(state, /Delta beds/);
  log("offline switch mid-plan rejected delayed target 3");
  await click("New terrain");
  response = "ok";
  await provider("gemini");
  await click("Start mission");
  await p.getByText(/Gemini Agent/i).waitFor();
  await click("Pause");
  assert.match(await p.locator("main aside").innerText(), /Clay ridge/);
  log("mocked Gemini target 3");
  await provider("offline");
  await click("Laboratory");
  for (const mode of ["0", "1", "2"]) {
    await field("Laboratory").selectOption(mode);
    const controls = p.locator("main input[type=range]");
    for (const c of await controls.all()) {
      const max = await c.getAttribute("max"),
        min = await c.getAttribute("min");
      await c.fill(min);
      assert.equal(await c.inputValue(), min);
      await c.fill(max);
      assert.equal(await c.inputValue(), max);
      assert.doesNotMatch(
        await p.locator("main dl").innerText(),
        /NaN|Infinity/,
      );
      log("range " + (await c.getAttribute("aria-label")));
    }
  }
  await click("Habitat");
  for (let i = 0; i < 6; i++) {
    await click("Reset station");
    await field("Disturbance").selectOption(String(i));
    await click("Essential power");
    await click("Restore research");
    await click("Start recovery · +1 kW");
    await click("1×");
    await click("Run habitat");
    await p.getByRole("heading", { name: "Nominal" }).waitFor();
    await click("Pause");
    await click("5×");
    log("habitat " + i + " recovered");
  }
  assert.equal(errors, 0);
  log("pass");
} catch (e) {
  console.log(String(e).slice(0, 550));
  process.exitCode = 1;
} finally {
  await browser.close();
}
