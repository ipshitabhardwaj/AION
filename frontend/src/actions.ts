import { bodies } from "./data";
import { history } from "./history";
import { objectives } from "./mission";
export const pages = [
  "Observatory",
  "Chronos",
  "Genesis",
  "Pathfinder",
  "Laboratory",
  "Habitat",
];
export const labNames = [
  "Exoplanet",
  "Relativistic travel",
  "Black hole clocks",
];
export const presets = [
  "Double solar mass",
  "Double orbital speed",
  "Closer to Sun",
  "Moon jump",
  "Asteroid flyby",
  "Reduce orbital speed",
  "Increase speed 30%",
];
export const planets = bodies.map((b) => String(b[0]));
export const eras = history.map((h) => String(h[1]));
export const labs = [
  ...presets,
  "Reset experiment",
  "Run experiment",
  "Pause experiment",
  "Experiment results",
];
export const groups = [
  [...planets, "Compare Earth and Mars"],
  eras,
  labs,
  [...objectives, "Block route", "Dust storm", "Rover status"],
  labNames,
  ["Habitat status", "Essential power", "Repair habitat"],
];
export const allowed = [
  ...pages,
  ...groups.flat(),
  "Start exhibition",
  "Stop exhibition",
];
export function validate(list: unknown): string[] {
  if (
    !Array.isArray(list) ||
    !list.length ||
    list.length > 4 ||
    new Set(list).size !== list.length ||
    list.some((a) => !allowed.includes(a)) ||
    (list.some((a) => a.endsWith("exhibition")) && list.length > 1)
  )
    throw Error("Unsupported or invalid plan");
  return list;
}
export function checkedPlan(q: string, plan: unknown) {
  const result = validate(plan),
    intent = offline(q);
  if (
    !intent.includes("unsupported") &&
    JSON.stringify(intent) !== JSON.stringify(result)
  )
    throw Error("Plan disagreed with requested actions");
  return result;
}
export function offline(q: string) {
  const s = q
    .toLowerCase()
    .trim()
    .replace(/[.?!]+$/, "");
  if (/tour.*solar system/.test(s))
    return ["Sun", "Earth", "Saturn", "Neptune"];
  if (s.includes("time dilation")) return [labNames[1]];
  if (s.includes("habitable exoplanet")) return [labNames[0]];
  const exact = allowed.find((a) => s === a.toLowerCase());
  if (exact) return [exact];
  const rules: [RegExp, string][] = [
    [/^(start|launch) (a )?(rover mission|mission.*water.*)$/, objectives[0]],
    [/^(go to |show )?present( day)?$/, eras[10]],
    [/dinosaurs? .*extinct/, eras[9]],
    [/formation of earth/, eras[2]],
    [/largest planet/, "Jupiter"],
    [
      /^double (the )?(solar|sun.s|stellar) mass( and run( the experiment)?)?$/,
      presets[0],
    ],
    [/^increase earth.s orbital velocity by 30%$/, presets[6]],
    [/^show me how gravity differs on earth and the moon$/, presets[3]],
  ];
  for (const [re, action] of rules) if (re.test(s)) return [action];
  return s
    .split(/ then /)
    .map(
      (x) =>
        allowed.find(
          (a) =>
            a.toLowerCase() === x.replace(/^(open|show|take me to|go to) /, ""),
        ) || "unsupported",
    );
}
