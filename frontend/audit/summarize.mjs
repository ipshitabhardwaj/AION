import { readFileSync, writeFileSync } from "node:fs";
const dir = "../.check/audit/",
  file = process.argv[2] || "baseline";
const events = readFileSync(dir + file + ".jsonl", "utf8")
  .trim()
  .split("\n")
  .map((s) => JSON.parse(s));
const samples = events.filter((r) => r.sec != null),
  first = samples[0],
  end = samples.at(-1);
const rows = samples.slice(1);
const sum = (a, k) => a.reduce((v, r) => v + r[k], 0);
const round = (n) => Math.round(n * 100) / 100;
function dist(values) {
  const t = values
    .filter((v) => v != null && isFinite(v))
    .sort((a, b) => a - b);
  if (!t.length) return null;
  return [0, 0.05, 0.5, 0.95, 1].map((q) =>
    round(t[Math.floor(q * (t.length - 1))]),
  );
}
function group(r) {
  return {
    n: r.length,
    seconds: round(sum(r, "elapsed")),
    frames: sum(r, "frames"),
    rafHz: dist(r.map((v) => v.frames / v.elapsed)),
    clearHz: dist(r.map((v) => v.clears / v.elapsed)),
    slowPercent: round((sum(r, "slow") / sum(r, "frames")) * 100),
    maxStallMs: round(Math.max(...r.map((v) => v.stall))),
    cpu: dist(r.map((v) => v.cpuPct)),
    heapMiB: dist(r.map((v) => v.heap / 2 ** 20)),
    workingSetMiB: dist(
      events
        .filter(
          (v) => v.at >= r[0]?.sec && v.at <= r.at(-1)?.sec && v.workingSet,
        )
        .map((v) => v.workingSet / 2 ** 20),
    ),
    listeners: dist(r.map((v) => v.jsEventListeners)),
    pendingRaf: dist(r.map((v) => v.raf)),
    timers: dist(r.map((v) => v.timeouts)),
    intervals: dist(r.map((v) => v.intervals)),
    contexts: dist(r.map((v) => v.created - v.lost)),
    canvases: dist(r.map((v) => v.canvases)),
    buffers: dist(r.map((v) => v.resources?.Buffer)),
    textures: dist(r.map((v) => v.resources?.Texture)),
  };
}
const transitions = rows
  .filter((r, i) => !i || r.mode !== rows[i - 1].mode)
  .map((r) => [round(r.sec), r.mode]);
const perMode = {};
for (const mode of [
  "Observatory",
  "Chronos",
  "Genesis",
  "Pathfinder",
  "Laboratory",
  "Habitat",
]) {
  const same = rows.filter(
    (r, i) =>
      r.mode === mode &&
      samples[i].mode === mode &&
      samples[i].created === r.created &&
      r.canvases === (["Genesis","Laboratory","Habitat"].includes(mode) ? 0 : 1),
  );
  if (same.length) perMode[mode] = group(same);
}
const tourReturns = transitions.filter(
  ([, name], i) =>
    name === "Observatory" &&
    ["Habitat", "Laboratory", "Pathfinder"].includes(transitions[i - 1]?.[1]),
).length;
const summary = {
  ...events[0],
  renderer: first.renderer,
  start: first.when,
  finish: end.when,
  seconds: end.sec,
  finished: events.some((event) => event.completed === true),
  tourReturns,
  created: end.created,
  lost: end.lost,
  errors: events.filter((r) => r.error || r.failed || r.status >= 400),
  api: events.filter((r) => r.api).length,
  fullscreenOrTourGaps: rows.filter((r) => !r.full || !r.tour).length,
  fallbacks: rows.filter((r) => r.fallback).length,
  workingSetSamples: events.filter((r) => r.workingSet).length,
  maxSampleGap: Math.max(...rows.map((r) => r.elapsed)),
  cpuMean: round(
    rows.reduce((s, r) => s + r.cpuPct * r.elapsed, 0) / sum(rows, "elapsed"),
  ),
  all: group(rows),
  first5: group(rows.filter((r) => r.sec < 300)),
  last5: group(rows.filter((r) => r.sec > end.sec - 300)),
  perMode,
  transitions,
  quantiles: "min, p05, p50, p95, max",
};
writeFileSync(dir + file + "-summary.json", JSON.stringify(summary, null, 2));
console.log(
  JSON.stringify({ ...summary, transitions: undefined, perMode: undefined }),
);
