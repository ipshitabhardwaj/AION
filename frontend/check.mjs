import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
const server = spawn(
  "../.venv/Scripts/python.exe",
  [
    "-m",
    "uvicorn",
    "backend.app.main:app",
    "--port",
    "8123",
    "--app-dir",
    "..",
  ],
  { stdio: "inherit",env:{...process.env,AI_PROVIDER:"offline"} },
);
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1360, height: 768 } });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.stack);
  }).on("console", (m) => {
    if (m.type() === "error") {
      errors.push(m.text());
      console.error(m.text());
    }
  });
  const url = "http://127.0.0.1:8123";
  for (let i = 0; i < 50; i++) {
    try {
      console.log(await (await fetch(url + "/api/health")).json());
      break;
    } catch {
      await p.waitForTimeout(400);
    }
  }
  await p.goto(url);
  p.setDefaultTimeout(25000);
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const wait = (n) => p.waitForTimeout(n);
  const shot = async (name) => {
    await wait(2200);
    await p.screenshot({ path: "../.check/" + name + ".jpg" });
  };
  await p.locator(".planet").first().waitFor();
  await shot("sky");
  await click("Earth");
  await p.locator("aside").waitFor();
  await shot("earth");
  await click("Close");
  await click("Pause");
  await click("Faster");
  console.log("Observatory checked");
  await click("Genesis");
  await p.getByLabel("Initial speed").fill("23");
  await p.getByText("Elliptical orbit").waitFor();
  await shot("genesis");
  await p.getByLabel("Experiment").selectOption("1");
  await p.getByLabel("Gravity source").selectOption("9");
  await p.getByLabel("Experiment").selectOption("2");
  await p.getByLabel("Offset").fill("0");
  await click("5×");
  await p.getByText("Collision", { exact: true }).waitFor();
  console.log("Genesis checked");
  await click("Pathfinder");
  await click("Start mission");
  await click("Add obstacle");
  await p
    .getByText(/Rockfall at/)
    .first()
    .waitFor();
  await shot("mars");
  await click("Speed 1×");
  await click("Speed 2×");
  await click("Map view");
  await shot("map");
  await p.getByText("Mission report").waitFor();
  await p.getByText("Complete", { exact: true }).waitFor();
  console.log("Pathfinder checked");
  await click("Chronos");
  await click("Next event");
  await p
    .getByText("A star takes shape", { exact: true })
    .first()
    .waitFor({ state: "attached" });
  await p.getByLabel("Timeline").fill("6");
  await shot("snow");
  await click("Present");
  await p.locator("h1").filter({ hasText: "The blue planet" }).waitFor();
  console.log("Chronos checked");
  await click("Exhibition");
  await p.waitForFunction(() => document.fullscreenElement !== null);
  await click("Pause");
  await p.getByText("Resume exhibition").waitFor();
  await p
    .getByText("Resume exhibition")
    .waitFor({ state: "hidden", timeout: 40000 });
  console.log("Fullscreen and idle resume checked");
  for (const query of [
    "aside h2",
    ".timeline",
    ".plot",
    ".mars",
    "details[open]",
    " .planet",
  ]) {
    await p.locator(query.trim()).first().waitFor({ timeout: 75000 });
    console.log("Exhibition reached", query);
  }
  await click("Exit exhibition");
  await p.waitForFunction(() => !document.fullscreenElement);
  console.log("Exhibition loop checked");
  if (errors.length) throw Error(errors.join(" "));
} finally {
  server.kill();
  await browser.close();
}
