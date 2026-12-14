import { test } from "node:test";
import assert from "node:assert/strict";
import { AU, Earth, G, RE, Sun, Orbit } from "../src/physics";
import { Mission } from "../src/mission";

test("first surface contact has no radial overshoot", () => {
  const o = new Orbit(Sun, Earth, AU, 0, 0, 0, 696340000 + RE);
  const q = o.radius / AU;
  const time =
    Math.sqrt(AU ** 3 / (2 * o.mu)) *
    (Math.acos(Math.sqrt(q)) + Math.sqrt(q * (1 - q)));
  o.advance(6e6);
  assert.equal(o.stats.outcome, "Collision");
  assert.ok(Math.abs(o.r - o.radius) < 0.001);
  assert.ok(Math.abs(o.time - time) < 0.1);
});
test("parabolic error uses an energy scale and classifications survive small drift", () => {
  for (const factor of [1 - 1e-8, 1, 1 + 1e-8]) {
    const o = new Orbit(
      Sun,
      Earth,
      AU,
      0,
      0,
      factor * Math.sqrt((2 * G * (Sun + Earth)) / AU),
      696340000 + RE,
    );
    o.advance(31557600);
    assert.equal(
      o.stats.outcome,
      factor < 1 ? "Elliptical orbit" : "Escape trajectory",
    );
    assert.ok(o.nearParabolic && o.stats.error < 1e-6);
  }
});
test("encounter stores closest substep even over long display intervals", () => {
  const o = new Orbit(Earth, 1e9, -10 * RE, 3 * RE, 5000, 0, RE);
  for (let i = 0; i < 50; i++) o.advance(500);
  assert.ok(Math.abs(o.closest / RE - 1.54867187745) < 0.00001);
  assert.ok(o.r > o.closest && !o.collision);
});
test("in-flight invalidation, forced return and report stability", async () => {
  const m = new Mission(17, 0);
  await m.step(async (snapshot) => {
    snapshot.choices.splice(0);
    snapshot.walls.push(m.pos);
    m.storm();
    return { action: "move_to", target: 3 };
  });
  assert.equal(m.goal, -1);
  assert.equal(m.battery, 100);
  assert.ok(!m.world.walls.has(m.pos));
  await m.step(async () => ({ action: "return_to_base", target: 0 }));
  assert.match(m.end, /incomplete/);
  const saved = m.generate_mission_report();
  await m.step();
  assert.deepEqual(m.generate_mission_report(), saved);
});
