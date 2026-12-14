import { AU, Earth, Sun, RE, G } from "./physics";
export const controls: [string, string, number, number, number, number][][] = [
  [
    ["Luminosity", "L☉", 0.1, 5, 0.01, 1],
    ["Star mass", "M☉", 0.4, 2, 0.01, 1],
    ["Orbital radius", "AU", 0.1, 4, 0.01, 1],
    ["Planet mass", "M⊕", 0.1, 10, 0.1, 1],
    ["Radius", "R⊕", 0.4, 3, 0.01, 1],
    ["Bond albedo", "", 0, 0.95, 0.01, 0.3],
    ["Assumed warming", "K", 0, 100, 1, 33],
  ],
  [
    ["Cruise speed", "c", 0, 0.999, 0.001, 0.8],
    ["Earth time", "yr", 1, 100, 1, 10],
  ],
  [
    ["Hole mass", "M☉", 3, 100, 1, 10],
    ["Hover radius", "rₛ", 1.01, 10, 0.01, 2],
    ["Distant time", "yr", 1, 100, 1, 10],
  ],
];
export const initial = (mode: number) => controls[mode].map((f) => f[5]);
function check(mode: number, p: number[]) {
  if (
    p.length !== controls[mode].length ||
    controls[mode].some(
      (f, i) => !Number.isFinite(p[i]) || p[i] < f[2] || p[i] > f[3],
    )
  )
    throw RangeError("Outside lab domain");
}
export function exo(p: number[]) {
  check(0, p);
  const [L, s, a, m, r, A, w] = p,
    flux = L / a ** 2,
    eq =
      ((3.828e26 * L * (1 - A)) /
        (16 * Math.PI * 5.670374419e-8 * (a * AU) ** 2)) **
      0.25,
    g = (G * m * Earth) / (r * RE) ** 2,
    density = (m * Earth) / ((4 * Math.PI * (r * RE) ** 3) / 3),
    days =
      (2 * Math.PI * Math.sqrt((a * AU) ** 3 / (G * (Sun * s + Earth * m)))) /
      86400;
  return {
    flux,
    eq,
    warmed: eq + w,
    g,
    density,
    days,
    candidate:
      flux >= 0.7 &&
      flux <= 1.4 &&
      eq + w >= 273 &&
      eq + w <= 310 &&
      g >= 5 &&
      g <= 20,
  };
}
export function clocks(mode: 1 | 2, p: number[]) {
  check(mode, p);
  const rs = mode === 2 ? (2 * G * p[0] * Sun) / 299792458 ** 2 : 0,
    rate = Math.sqrt(1 - (mode === 1 ? p[0] ** 2 : 1 / p[1])),
    years = p[mode];
  return { rs, years, rate, proper: years * rate, delta: years * (1 - rate) };
}
