import test from "node:test";
import assert from "node:assert/strict";
import { Orbit, flight, G, Sun, Earth, AU } from "../src/physics";
const circular = Math.sqrt((G * (Sun + Earth)) / AU);
function init(factor = 1) {
  return new Orbit(Sun, Earth, AU, 0, 0, circular * factor, 696e6);
}
test("circular for 5 years", () => {
  const o = init();
  for (let i = 0; i < 1826; i++) {
    o.advance(86400);
    assert.ok(Math.abs(o.r / AU - 1) < 1e-5);
    assert.ok(o.stats.error < 1e-8);
  }
  assert.equal(o.stats.outcome, "Nearly circular");
});
test("ellipse energy and determinism", () => {
  const a = init(0.76),
    b = init(0.76);
  for (let i = 0; i < 365; i++) {
    a.advance(86400);
    b.advance(86400);
    assert.ok(a.stats.error < 1e-4);
  }
  assert.deepEqual(a, b);
  assert.equal(a.stats.outcome, "Elliptical orbit");
});
test("escape", () => {
  assert.equal(init(Math.SQRT2).stats.outcome, "Escape trajectory");
  assert.ok(init(1.5).stats.total > 0);
});
test("impact", () => {
  const o = init(0);
  o.advance(1e7);
  assert.equal(o.stats.outcome, "Collision");
});
test("ballistics", () => {
  const f = flight(0, 10, 10);
  assert.equal(f.peak, 5);
  assert.equal(f.duration, 2);
  assert.equal(f.at(2).speed, -10);
  assert.ok(flight(5, 0, 1.62).duration > flight(5, 0, 9.81).duration);
});
test("invalid parameters", () => {
  assert.throws(() => init(NaN));
  assert.throws(() => flight(-1, 2, 4));
  assert.throws(() => flight(1, 2, 0));
  assert.throws(() => init().advance(-1));
});
