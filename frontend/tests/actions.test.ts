import test from "node:test";
import assert from "node:assert/strict";
import { offline, validate, checkedPlan } from "../src/actions";
test("command bounds and multi-step allowlist", () => {
  assert.deepEqual(validate(offline("Show Saturn then open Mars")), [
    "Saturn",
    "Mars",
  ]);
  for (const list of [
    [],
    ["Mars", "Mars"],
    ["Mars", null],
    ["mass 900"],
    ["Sun", "Earth", "Venus", "Mars", "Jupiter"],
    offline("launch shell"),
  ])
    assert.throws(() => validate(list));
});
test("reject semantic misrouting", () => {
  assert.throws(() =>
    checkedPlan("Take me to Saturn", [
      "Observatory",
      "Pathfinder",
      "Laboratory",
      "Sun",
    ]),
  );
  assert.deepEqual(checkedPlan("Take me to Saturn.", ["Saturn"]), ["Saturn"]);
});
