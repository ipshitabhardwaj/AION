export const faults = [
  "Dust storm",
  "Oxygen offline",
  "Recycler offline",
  "Battery damage",
  "Demand surge",
  "Rover rescue",
];
export function station() {
  return {
    hour: 0,
    crew: 4,
    battery: 60,
    oxygen: 8,
    water: 20,
    food: 24,
    essential: false,
    fault: -1,
    repair: 0,
    end: "",
    consumed: 0,
    generated: 0,
    spill: 0,
  };
}
export type Station = ReturnType<typeof station>;
export function supply(s: Station) {
  const sun = s.fault === 0 ? 1 : 6,
    load =
      2 +
      (s.essential ? 0 : 3) +
      (s.fault === 4 ? 3 : s.fault === 5 ? 4 : 0) +
      (s.repair ? 1 : 0);
  return { sun, load };
}
export function advance(s: Station): Station {
  if (s.end) return s;
  const { sun, load } = supply(s),
    available = s.battery + sun;
  const capacity = s.fault === 3 ? 30 : 80,
    powered = available >= load;
  const excess = Math.max(0, available - load - capacity),
    hour = s.hour + 1;
  const oxygen =
      s.oxygen + (powered && s.fault !== 1 ? 0.16 : 0) - 0.04 * s.crew,
    water = s.water - 0.15 * s.crew * (powered && s.fault !== 2 ? 0.2 : 1),
    food = s.food - 0.035 * s.crew;
  return {
    ...s,
    hour,
    oxygen: Math.max(0, oxygen),
    water: Math.max(0, water),
    food: Math.max(0, food),
    battery: Math.max(0, available - load - excess),
    generated: s.generated + sun,
    consumed: s.consumed + Math.min(load, available),
    spill: s.spill + excess,
    repair: Math.max(0, s.repair - 1),
    fault: s.repair === 1 ? -1 : s.fault,
    end: !powered
      ? "Power shortfall"
      : Math.min(oxygen, water, food) <= 1e-8
        ? "Reserve depleted"
        : hour === 72
          ? "72 hours sustained"
          : "",
  };
}
export function repair(s: Station) {
  if (s.end || s.fault < 0 || s.repair)
    throw Error("No available intervention");
  return { ...s, repair: s.fault === 0 ? 8 : 4 };
}
