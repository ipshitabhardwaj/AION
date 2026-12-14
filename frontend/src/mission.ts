export const N = 21,
  base = 18 * N + 10;
export const objectives = [
  "Trace ancient water",
  "Compare three samples",
  "Survey the crater rim",
  "Find two high-value sites",
  "Retrieve a sample and return",
];
export const x = (i: number) => (i % N) - 10,
  z = (i: number) => Math.floor(i / N) - 10;
const distance = (a: number, b: number) =>
  Math.abs(x(a) - x(b)) + Math.abs(z(a) - z(b));
export function route(start: number, end: number, walls: Set<number>) {
  const open = new Set([start]),
    cost = new Map([[start, 0]]),
    prev = new Map<number, number>();
  while (open.size) {
    let best = Infinity,
      node = start;
    for (const i of open) {
      const f = cost.get(i)! + distance(i, end);
      if (f < best) {
        best = f;
        node = i;
      }
    }
    if (node === end) {
      const steps: number[] = [];
      while (node !== start) {
        steps.unshift(node);
        node = prev.get(node)!;
      }
      return steps;
    }
    open.delete(node);
    for (const next of [node - 1, node + 1, node - N, node + N]) {
      if (
        next < 0 ||
        next >= N * N ||
        distance(next, node) !== 1 ||
        walls.has(next)
      )
        continue;
      const c = cost.get(node)! + 1;
      if (c < (cost.get(next) ?? Infinity)) {
        cost.set(next, c);
        prev.set(next, node);
        open.add(next);
      }
    }
  }
  return null;
}
export function terrain(seed: number) {
  let s = seed >>> 0;
  const rand = () =>
    (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
  const heights = Array.from({ length: N * N }, (_, i) => {
    const d = Math.hypot(x(i) + 4, z(i) + 4);
    return (
      0.23 * Math.sin(x(i) * 0.8 + seed) * Math.cos(z(i) * 0.5) +
      rand() * 0.13 +
      0.75 * Math.exp(-((d - 3) ** 2)) -
      0.85 * Math.exp((-d * d) / 5) +
      1.45 * Math.exp(-((x(i) - 6) ** 2 + (z(i) + 7) ** 2) / 9)
    );
  });
  const targets = [
    { cell: base, name: "Base", value: 0, reading: "" },
    {
      cell: N * 12 + 6,
      name: "Delta beds",
      value: 9,
      reading: "Laminated mudstone · possible shallow water",
    },
    {
      cell: N * 9 + 6,
      name: "Crater rim",
      value: 7,
      reading: "Angular breccia · fractured clasts",
    },
    {
      cell: N * 6 + 15,
      name: "Clay ridge",
      value: 10,
      reading: "Hydrated clay signature · possible water alteration",
    },
    {
      cell: N * 13 + 15,
      name: "Basalt shelf",
      value: 5,
      reading: "Vesicular basalt · volcanic texture",
    },
    {
      cell: N * 4 + 9,
      name: "Salt vein",
      value: 8,
      reading: "Sulfate-rich vein · evaporite candidate",
    },
  ];
  const walls = new Set<number>();
  heights.forEach((_, i) => {
    if (rand() < 0.105 && !targets.some((t) => distance(t.cell, i) < 2))
      walls.add(i);
  });
  for (const t of targets)
    if (!route(base, t.cell, walls))
      for (const i of route(base, t.cell, new Set())!) walls.delete(i);
  return { heights, targets, walls };
}
type Decision = { action: "move_to" | "return_to_base"; target: number };
export type Planner = (
  snapshot: ReturnType<Mission["snapshot"]>,
) => Promise<unknown>;
export class Mission {
  world: ReturnType<typeof terrain>;
  pos = base;
  heading = Math.PI;
  battery = 100;
  cost = 1;
  steps = 0;
  travel = 0;
  goal = -1;
  preferred = -1;
  version = 0;
  discovered = false;
  path: number[] = [];
  visited = [base];
  samples: number[] = [];
  observations: string[] = [];
  events: string[] = [];
  log: string[] = [];
  mode = "Local Heuristic";
  action = "Ready at base";
  end = "";
  busy = false;
  failedAI = false;
  constructor(
    public seed = 17,
    public objective = 0,
  ) {
    if (!Number.isInteger(objective) || !objectives[objective])
      throw RangeError("Unknown objective");
    this.world = terrain(seed);
  }
  get targets() {
    return this.world.targets;
  }
  get quota() {
    return [2, 3, 1, 2, 1][this.objective];
  }
  relevant(i: number) {
    return this.objective === 0
      ? [1, 3, 5].includes(i)
      : this.objective === 2
        ? i === 2
        : this.objective === 3
          ? this.targets[i].value >= 8
          : true;
  }
  get progress() {
    return this.observations.filter((_, j) => this.relevant(this.samples[j]))
      .length;
  }
  record(text: string) {
    this.action = text;
    this.log.unshift(this.steps + " · " + text);
    this.log.length = Math.min(40, this.log.length);
  }
  get_rover_status() {
    return {
      cell: this.pos,
      heading: this.heading,
      battery: this.battery,
      distance: this.travel,
      seconds: this.steps * 10,
      instruments: ["Drill", "Spectrometer"],
      objective: objectives[this.objective],
      samples: [...this.samples],
      target: this.goal,
      progress: this.progress,
      quota: this.quota,
      cost: this.cost,
    };
  }
  inspect_target(i: number) {
    if (!Number.isInteger(i) || !this.targets[i])
      throw RangeError("Unknown target");
    const { cell, name, value } = this.targets[i];
    return { id: i, cell, name, value };
  }
  plan_route(i: number, from = this.pos) {
    return route(from, this.inspect_target(i).cell, this.world.walls);
  }
  scan_surroundings() {
    return this.targets.flatMap((t, i) => {
      if (!i || (i === 5 && !this.discovered) || this.samples.includes(i))
        return [];
      const there = this.plan_route(i),
        back = this.plan_route(0, t.cell);
      if (!there || !back) return [];
      const reserve = back.length * this.cost,
        energy = there.length * this.cost + 3;
      if (reserve + energy + 3 > this.battery) return [];
      return [
        {
          ...this.inspect_target(i),
          energy,
          reserve,
          relevant: this.relevant(i),
        },
      ];
    });
  }
  snapshot() {
    return {
      ...this.get_rover_status(),
      choices: this.scan_surroundings(),
      walls: [...this.world.walls],
      observations: [...this.observations],
    };
  }
  move_to(i: number) {
    if (!this.scan_surroundings().some((t) => t.id === i))
      throw Error("Unsafe or duplicate target");
    this.goal = i;
    this.path = this.plan_route(i)!;
    this.record(
      this.targets[i].name +
        " · " +
        this.path.length +
        " m route · value " +
        this.targets[i].value +
        "/10",
    );
  }
  return_to_base() {
    this.goal = 0;
    const back = this.plan_route(0);
    if (!back || back.length * this.cost > this.battery) {
      this.finish("No safe return route");
      return;
    }
    this.path = back;
    if (this.pos === base)
      this.finish(
        this.progress >= this.quota
          ? "Complete"
          : "Objective incomplete · returned early or insufficient resources",
      );
    else this.record("Returning to base · " + back.length + " m");
  }
  collect_sample(i: number) {
    if (
      !i ||
      this.inspect_target(i).cell !== this.pos ||
      this.samples.includes(i) ||
      this.battery < 3
    )
      throw Error("Invalid sample");
    this.samples.push(i);
    this.battery -= 2;
    this.record("Sample collected · " + this.targets[i].name);
  }
  analyse_sample(i: number) {
    if (
      this.samples[this.observations.length] !== i ||
      !this.targets[i] ||
      this.battery < 1
    )
      throw Error("Invalid analysis");
    this.battery--;
    this.observations.push(this.targets[i].reading);
    this.record("Analysed · " + this.targets[i].name);
  }
  replan(reason: string) {
    this.version++;
    this.goal = -1;
    this.path = [];
    this.events.push(reason);
    this.events = this.events.slice(-100);
    this.record(reason + " · replanning");
  }
  block() {
    const tile = this.path.find((i) => !this.targets.some((t) => t.cell === i));
    if (tile === undefined || this.end) return false;
    this.world.walls.add(tile);
    this.replan("Rockfall at " + tile);
    return true;
  }
  storm() {
    if (this.cost === 1 && !this.end) {
      this.cost = 1.6;
      this.replan("Dust · energy per metre +60%");
    }
  }
  prefer(i: number) {
    if (!this.end && this.scan_surroundings().some((t) => t.id === i)) {
      this.preferred = i;
      this.replan("Priority · " + this.targets[i].name);
    }
  }
  finish(reason: string) {
    this.end = reason;
    this.record(reason);
    this.version++;
  }
  generate_mission_report() {
    return {
      ...this.get_rover_status(),
      outcome: this.end,
      visited: [...this.visited],
      sampleNames: this.samples.map((i) => this.targets[i].name),
      observations: [...this.observations],
      events: [...this.events],
      limitations:
        "Synthetic geology, grid movement and simplified power costs.",
    };
  }
  async step(planner?: Planner, strict = false, source = () => "Gemini Agent") {
    if (this.end || this.busy) return;
    if (++this.steps >= 160) {
      this.finish("Step limit reached");
      return;
    }
    if (this.samples.length > this.observations.length) {
      this.analyse_sample(this.samples.at(-1)!);
      this.goal = -1;
      return;
    }
    if (this.path.length) {
      const cell = this.path[0];
      if (this.world.walls.has(cell) || distance(cell, this.pos) !== 1) {
        this.replan("Route invalid");
        return;
      }
      if (this.battery + 1e-8 < this.cost) {
        this.finish("Battery exhausted");
        return;
      }
      this.heading = Math.atan2(x(cell) - x(this.pos), z(cell) - z(this.pos));
      this.pos = cell;
      this.visited.push(cell);
      this.travel++;
      this.battery = Math.max(0, this.battery - this.cost);
      this.path.shift();
      this.action = "Driving to " + this.targets[this.goal].name;
      if (!this.path.length)
        this.record("Reached " + this.targets[this.goal].name);
      if (!this.discovered && distance(cell, this.targets[5].cell) <= 10) {
        this.discovered = true;
        if (this.goal > 0 && this.path.length && this.relevant(5))
          this.replan("Scan detected Salt vein");
        else this.record("Scan detected Salt vein");
      }
      return;
    }
    if (this.goal === 0 || this.progress >= this.quota) {
      this.return_to_base();
      return;
    }
    if (this.goal > 0 && this.targets[this.goal].cell === this.pos) {
      this.collect_sample(this.goal);
      return;
    }
    const choices = this.scan_surroundings();
    if (!choices.length) {
      this.return_to_base();
      return;
    }
    const score = (t: (typeof choices)[number]) =>
      (t.relevant ? 100 : 0) + t.value * 4 - t.energy - t.reserve * 0.3;
    let target = choices.sort((a, b) => score(b) - score(a))[0].id;
    this.mode = "Local Heuristic";
    if (choices.some((t) => t.id === this.preferred)) {
      target = this.preferred;
      this.preferred = -1;
    } else if (planner && !this.failedAI) {
      const stamp = this.version;
      this.busy = true;
      this.action = "Requesting AI plan";
      try {
        const result = (await planner(this.snapshot())) as Decision;
        if (stamp !== this.version) return;
        if (
          !result ||
          Object.keys(result).sort().join() !== "action,target" ||
          !(
            (result.action === "move_to" &&
              choices.some((t) => t.id === result.target)) ||
            (result.action === "return_to_base" && result.target === 0)
          )
        )
          throw Error("Rejected");
        this.mode = source();
        target = result.target;
      } catch {
        if (stamp !== this.version) return;
        if (strict) {
          this.mode = "Planner unavailable";
          this.record(
            "Plan unavailable or invalid · retry or change provider in Settings",
          );
          return;
        }
        this.failedAI = true;
        this.record("Planner unavailable or invalid · local recovery");
      } finally {
        this.busy = false;
      }
    }
    if (target) this.move_to(target);
    else this.return_to_base();
  }
}
