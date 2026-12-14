import test from "node:test";
import assert from "node:assert/strict";
import { exo, clocks, initial } from "../src/labs";
test("terrestrial reference and inverse square", () => {
  const x = exo(initial(0));
  for (const [v, r] of [
    [x.flux, 1],
    [x.eq, 254.6],
    [x.g, 9.82],
    [x.density, 5513],
    [x.days, 365.25],
  ])
    assert.ok(Math.abs(v / r - 1) < 0.001);
  assert.equal(exo([1, 1, 2, 1, 1, 0.3, 33]).flux, 0.25);
  assert.throws(() => exo([1, 1, 0, 1, 1, 0.3, 33]));
});
test("clocks and horizon exclusion", () => {
  assert.ok(Math.abs(clocks(1, [0.8, 10]).proper - 6) < 1e-10);
  const h = clocks(2, [10, 2, 10]);
  assert.ok(Math.abs(h.rs - 29533) < 3 && Math.abs(h.proper - 7.071) < 0.001);
  assert.throws(() => clocks(1, [1, 10]));
  assert.throws(() => clocks(2, [10, 1, 10]));
  assert.throws(() => clocks(2, [NaN, 2, 10]));
});
