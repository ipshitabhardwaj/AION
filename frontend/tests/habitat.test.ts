import test from "node:test";
import assert from "node:assert/strict";
import { advance, station, repair, faults } from "../src/habitat";
test("72 hour energy balance and repair of all disturbances", () => {
  for (const fault of faults.keys()) {
    let s = repair({ ...station(), fault, essential: true });
    for (let i = 0; i < 72; i++) {
      s = advance(s);
      assert.equal(s.battery + s.consumed + s.spill, 60 + s.generated);
    }
    assert.equal(s.end, "72 hours sustained");
    assert.equal(s.fault, -1);
  }
  let s = { ...station(), fault: 0 };
  for (let i = 0; i < 72; i++) s = advance(s);
  assert.equal(s.end, "Power shortfall");
  assert.equal(advance(s), s);
});
