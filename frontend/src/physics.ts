export const AU = 149597870700,
  G = 6.6743e-11,
  Sun = 1.98847e30,
  Earth = 5.9722e24,
  RE = 6371000;
function check(...nums: number[]) {
  if (nums.some((n) => !Number.isFinite(n) || Math.abs(n) > 1e33))
    throw RangeError("Non-finite or excessive input");
}
export function flight(h: number, v: number, g: number) {
  check(h, v, g);
  if (h < 0 || g <= 0) throw RangeError("Height or gravity invalid");
  const duration = (v + Math.sqrt(v * v + 2 * g * h)) / g;
  return {
    duration,
    peak: h + Math.max(0, v) ** 2 / (2 * g),
    at(t: number) {
      check(t);
      t = Math.max(0, Math.min(t, duration));
      return {
        height: Math.max(0, h + v * t - (g * t * t) / 2),
        speed: v - g * t,
      };
    },
  };
}
// Relative coordinates in SI. The reduced mass converts specific energy to joules.
export class Orbit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  mu: number;
  reduced: number;
  initial: number;
  initialScale: number;
  closest: number;
  time = 0;
  collision = false;
  constructor(
    public mass: number,
    public secondary: number,
    x: number,
    y: number,
    vx: number,
    vy: number,
    public radius: number,
  ) {
    check(mass, secondary, x, y, vx, vy, radius);
    if (Math.min(mass, secondary, radius) <= 0 || Math.hypot(x, y) <= radius)
      throw RangeError("Invalid bodies or initial separation");
    this.mu = G * (mass + secondary);
    this.reduced = (mass * secondary) / (mass + secondary);
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.closest = this.r;
    const kinetic = (this.reduced * (vx * vx + vy * vy)) / 2;
    const binding = (this.reduced * this.mu) / this.r;
    this.initial = kinetic - binding;
    this.initialScale = kinetic + binding;
  }
  get r() {
    return Math.hypot(this.x, this.y);
  }
  get stats() {
    const speed = Math.hypot(this.vx, this.vy),
      kinetic = (this.reduced * speed ** 2) / 2,
      potential = (-this.reduced * this.mu) / this.r,
      total = kinetic + potential;
    const h = this.x * this.vy - this.y * this.vx;
    const e = Math.sqrt(
      Math.max(0, 1 + ((2 * total) / this.reduced) * (h / this.mu) ** 2),
    );
    // In this isolated two-body system the sign of initial energy is invariant.
    // Near the parabolic boundary round-off can exceed the net energy.
    const outcome = this.collision
      ? "Collision"
      : this.initial >= -1e-12 * this.initialScale
        ? "Escape trajectory"
        : e < 0.01
          ? "Nearly circular"
          : "Elliptical orbit";
    return {
      speed,
      kinetic,
      potential,
      total,
      e,
      outcome,
      error:
        Math.abs(total - this.initial) /
        (this.nearParabolic ? this.initialScale : Math.abs(this.initial)),
    };
  }
  get nearParabolic() {
    return Math.abs(this.initial) < 1e-5 * this.initialScale;
  }
  advance(seconds: number) {
    check(seconds);
    if (seconds < 0 || seconds > 1e9) throw RangeError("Invalid step");
    for (let j = 0; seconds > 0 && !this.collision; j++) {
      if (j >= 50000) throw RangeError("Step budget exceeded");
      const r = this.r;
      let dt = Math.min(
        seconds,
        0.001 * Math.sqrt(r ** 3 / this.mu),
        (0.002 * r) / Math.max(1, Math.hypot(this.vx, this.vy)),
      );
      // Locate first contact on the Verlet drift, including a grazing chord
      // whose two sampled endpoints can both lie outside the surface.
      const halfAcceleration = (-0.5 * this.mu) / r ** 3;
      const distanceAt = (t: number) =>
        Math.hypot(
          this.x + t * (this.vx + t * halfAcceleration * this.x),
          this.y + t * (this.vy + t * halfAcceleration * this.y),
        );
      if (r < this.radius * 1.003) {
        let hi = dt;
        if (distanceAt(hi) > this.radius) {
          const dx = this.vx + dt * halfAcceleration * this.x;
          const dy = this.vy + dt * halfAcceleration * this.y;
          hi = Math.min(
            dt,
            Math.max(0, -(this.x * dx + this.y * dy) / (dx * dx + dy * dy)),
          );
        }
        if (distanceAt(hi) <= this.radius) {
          let lo = 0;
          for (let i = 0; i < 48; i++) {
            const mid = (lo + hi) / 2;
            if (distanceAt(mid) > this.radius) lo = mid;
            else hi = mid;
          }
          dt = hi;
          this.collision = true;
        }
      }
      const a = (-0.5 * dt * this.mu) / r ** 3;
      this.vx += a * this.x;
      this.vy += a * this.y;
      this.x += dt * this.vx;
      this.y += dt * this.vy;
      const b = (-0.5 * dt * this.mu) / this.r ** 3;
      this.vx += b * this.x;
      this.vy += b * this.y;
      this.time += dt;
      seconds -= dt;
      this.closest = Math.min(this.closest, this.r);
      this.collision ||= this.r <= this.radius;
    }
  }
}
