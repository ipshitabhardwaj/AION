import { AU, RE, G, Sun, Earth, Orbit, flight } from "../src/physics";
import { Mission, base, route, N, terrain } from "../src/mission";
import { writeFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const mu = G * (Sun + Earth),
  vc = Math.sqrt(mu / AU),
  year = (2 * Math.PI * AU) / vc;
const star = (factor: number) =>
  new Orbit(Sun, Earth, AU, 0, 0, vc * factor, 696340000 + RE);
function orbit(factor: number, cycles: number) {
  const o = star(factor),
    a = AU / (2 - factor * factor),
    period = 2 * Math.PI * Math.sqrt(a ** 3 / mu);
  let max = 0,
    peri = AU,
    apo = 0,
    half = 0;
  for (let j = 1; j <= cycles * 1000; j++) {
    o.advance(period / 1000);
    max = Math.max(max, o.stats.error);
    peri = Math.min(peri, o.r);
    apo = Math.max(apo, o.r);
    if (j === 500) half = o.r;
  }
  return {
    factor,
    cycles,
    periodDays: period / 86400,
    periAU: peri / AU,
    expectedOtherApsisAU: (2 * a - AU) / AU,
    half: half / AU,
    apoAU: apo / AU,
    closureAU: Math.hypot(o.x - AU, o.y) / AU,
    maxEnergy: max,
    expectedE: Math.abs(1 - factor ** 2),
    e: o.stats.e,
    type: o.stats.outcome,
  };
}
const trajectories = [
  orbit(1, 10),
  orbit(0.76, 1),
  orbit(1.2, 1),
  orbit(0.25, 1),
];
const escape = [Math.SQRT2 - 1e-6, Math.SQRT2, Math.SQRT2 + 1e-6, 1.5].map(
  (factor) => {
    const o = star(factor),
      initial = o.stats;
    o.advance(year);
    return {
      factor,
      expected: factor >= Math.SQRT2 ? "escape" : "bound",
      start: initial.outcome,
      end: o.stats.outcome,
      e: o.stats.e,
      rAU: o.r / AU,
      deltaOverInitialK: (o.stats.total - initial.total) / initial.kinetic,
      displayedError: o.stats.error,
    };
  },
);
const fall = star(0);
fall.advance(year);
const f = fall.radius / AU,
  expectedFall =
    Math.sqrt(AU ** 3 / (2 * mu)) *
    (Math.acos(Math.sqrt(f)) + Math.sqrt(f * (1 - f)));
const radial = {
  type: fall.stats.outcome,
  depthKm: (fall.radius - fall.r) / 1000,
  time: fall.time,
  analytical: expectedFall,
  difference: fall.time - expectedFall,
  energy: fall.stats.error,
};
const gravity = [9.81, 1.62, 3.71, 8.87, 24.79].map((g) => {
  const v = 8,
    h = 40,
    obj = flight(h, v, g);
  const vEnd = Math.sqrt(v * v + 2 * g * h),
    expected = (v + vEnd) / g;
  assert.ok(Math.abs(obj.duration - expected) < 1e-9);
  assert.ok(Math.abs(obj.at(expected).speed + vEnd) < 1e-9);
  assert.ok(Math.abs(obj.at(v / g).height - obj.peak) < 1e-9);
  return {
    g,
    duration: obj.duration,
    peak: obj.peak,
    verticalAtContact: obj.at(obj.duration).speed,
  };
});
function encounter(offset: number, speed: number, angle: number) {
  const a = (angle * Math.PI) / 180,
    o = new Orbit(
      Earth,
      1e9,
      -10 * RE,
      offset * RE,
      speed * 1000 * Math.cos(a),
      speed * 1000 * Math.sin(a),
      RE,
    );
  const h = Math.abs(o.x * o.vy - o.y * o.vx),
    eps = (speed * 1000) ** 2 / 2 - o.mu / o.r,
    e = Math.sqrt(1 + (2 * eps * h * h) / o.mu ** 2);
  const rp = (h * h) / (o.mu * (1 + e)) / RE;
  let min = Infinity,
    max = 0;
  for (let j = 0; j < 15000 && !o.collision && o.r < 30 * RE; j++) {
    o.advance(10);
    min = Math.min(min, o.r / RE);
    max = Math.max(max, o.stats.error);
    if (!o.collision && o.x * o.vx + o.y * o.vy > 0 && eps < 0) break;
  }
  return {
    offset,
    speed,
    angle,
    analyticalPeri: rp,
    min,
    energy: max,
    expected: rp < 1 ? "Collision" : eps > 0 ? "flyby" : "bound",
    computed: o.stats.outcome,
    classificationMatches:
      rp < 1 === o.collision && (o.collision || o.stats.total > 0 === eps > 0),
  };
}
const encounters = [
  [0, 5, 0],
  [3, 5, 0],
  [5, 3, 0],
  [7, 8, -20],
  [4, 6, -20],
  [0, 15, 0],
  [7, 15, 0],
].map(([b, v, a]) => encounter(b, v, a));
let completed = 0,
  maxSteps = 0,
  minBattery = 100,
  unaccounted = 0,
  blocked = 0,
  afterStorm = 0,
  comparisons = 0;
function bfs(start: number, end: number, walls: Set<number>) {
  const q = [start],
    cost = new Map([[start, 0]]);
  for (const i of q) {
    if (i === end) return cost.get(i);
    for (const n of [i - N, i + N, i - 1, i + 1]) {
      if (
        n < 0 ||
        n >= N * N ||
        walls.has(n) ||
        cost.has(n) ||
        Math.abs((n % N) - (i % N)) > 1
      )
        continue;
      cost.set(n, cost.get(i)! + 1);
      q.push(n);
    }
  }
}
for (let seed = 1; seed <= 100; seed++) {
  const t = terrain(seed);
  for (const target of t.targets) {
    comparisons++;
    assert.equal(
      route(base, target.cell, t.walls)?.length,
      bfs(base, target.cell, t.walls),
    );
  }
  for (let j = 0; j < 5; j++) {
    const m = new Mission(seed, j);
    const trail = [m.pos];
    let power = 100;
    while (!m.end && m.steps < 162) {
      const was = m.pos,
        s = m.samples.length,
        r = m.observations.length;
      await m.step();
      if (was !== m.pos) {
        assert.ok(!m.world.walls.has(m.pos));
        trail.push(m.pos);
        power -= m.cost;
      }
      power -= 2 * (m.samples.length - s) + m.observations.length - r;
    }
    const report = m.generate_mission_report();
    if (report.outcome === "Complete") completed++;
    maxSteps = Math.max(maxSteps, report.seconds / 10);
    minBattery = Math.min(minBattery, power);
    if (
      power !== report.battery ||
      report.distance !== trail.length - 1 ||
      JSON.stringify(trail) !== JSON.stringify(report.visited) ||
      report.observations.some(
        (v, i) => v !== m.targets[report.samples[i]].reading,
      )
    )
      unaccounted++;
  }
  const m = new Mission(seed);
  await m.step();
  const tile = m.path[0];
  if (m.block()) {
    await m.step();
    if (!m.path.includes(tile) && m.path.length) blocked++;
  }
  m.storm();
  while (!m.end) await m.step();
  if (m.pos === base) afterStorm++;
}
const result = {
  vc,
  year,
  trajectories,
  escape,
  radial,
  gravity,
  encounters,
  rover: {
    completed,
    maxSteps,
    minBattery,
    unaccounted,
    comparisons,
    blocked,
    afterStorm,
  },
};
mkdirSync("../.check/audit", { recursive: true });
writeFileSync(
  "../.check/audit/" + (process.argv[2] || "physics") + ".json",
  JSON.stringify(result, null, 2),
);
console.log(result.rover);
