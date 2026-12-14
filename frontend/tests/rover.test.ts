import test from "node:test";
import assert from "node:assert/strict";
import { base, route, Mission, terrain, N, type Planner } from "../src/mission";
async function run(m: Mission, p?: Planner) {
  for (let i = 0; i < 170 && !m.end; i++) await m.step(p);
  return m.generate_mission_report();
}
test("seed repeatability and safe A*", () => {
  assert.deepEqual(terrain(42), terrain(42));
  assert.notDeepEqual(terrain(42), terrain(43));
  const r = route(0, 2, new Set([1]))!;
  assert.equal(r.length, 4);
  assert.ok(!r.includes(1));
  assert.equal(route(0, 2, new Set([1, N])), null);
});
test("all objectives, report and battery accounting", async () => {
  for (let seed = 0; seed < 15; seed++)
    for (let j = 0; j < 5; j++) {
      const m = new Mission(seed, j),
        r = await run(m);
      assert.equal(r.outcome, "Complete");
      assert.equal(r.cell, base);
      assert.equal(r.distance, r.visited.length - 1);
      assert.equal(r.battery, 100 - r.distance - 3 * r.samples.length);
      assert.ok(r.visited.every((i) => !m.world.walls.has(i)));
      assert.equal(r.samples.length, r.observations.length);
    }
});
test("blocked route and changed cost", async () => {
  const m = new Mission();
  await m.step();
  const tile = m.path[0];
  assert.ok(m.block());
  await m.step();
  assert.ok(!m.path.includes(tile));
  await m.step();
  m.storm();
  const report = await run(m);
  assert.deepEqual(report.events, [
    "Rockfall at " + tile,
    "Dust · energy per metre +60%",
    "Scan detected Salt vein",
  ]);
  assert.ok(m.discovered);
  assert.equal(report.cell, base);
  assert.ok(!report.visited.includes(tile));
});
test("step limit and stranded", async () => {
  const m = new Mission();
  m.steps = 159;
  await m.step();
  assert.match(m.end, /limit/);
  const b = new Mission();
  b.pos = 0;
  b.battery = 1;
  await b.step();
  assert.match(b.end, /safe return/);
});
test("invalid tool calls and duplicate samples", () => {
  const m = new Mission();
  assert.throws(() => m.move_to(-3));
  assert.throws(() => m.collect_sample(2));
  assert.throws(() => m.analyse_sample(2));
  m.pos = m.targets[2].cell;
  m.collect_sample(2);
  assert.throws(() => m.collect_sample(2));
  assert.throws(() => m.move_to(2));
});
test("planner failure, bad args and unsupported actions recover", async () => {
  for (const bad of [
    null,
    { action: "move_to", target: "2" },
    { action: "move_to", target: 2, battery: 100 },
    { action: "teleport", target: 2 },
    false,
  ]) {
    const m = new Mission();
    await m.step(async (s) => {
      s.battery = 0;
      if (bad === false) throw Error();
      return bad;
    });
    assert.equal(m.battery, 100);
    assert.equal(m.pos, base);
    assert.equal(m.failedAI, true);
    assert.equal((await run(m)).outcome, "Complete");
  }
});
test("valid choice affects route, repeated action falls back", async () => {
  const m = new Mission();
  const p = async () => ({ action: "move_to", target: 3 });
  await m.step(p);
  assert.equal(m.goal, 3);
  assert.equal((await run(m, p)).outcome, "Complete");
  assert.ok(m.failedAI);
});
test("stale remote decision discarded", async () => {
  const m = new Mission();
  await m.step(async () => {
    m.storm();
    return { action: "move_to", target: 1 };
  });
  assert.equal(m.goal, -1);
});
