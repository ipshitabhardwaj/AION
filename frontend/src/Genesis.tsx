import { useControl } from "./Agent";
import { useEffect, useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import { api, Guide, Icon, Panel, Run, Stats, Full, useApp } from "./shared";
import { AU, Earth, RE, Sun, Orbit, flight } from "./physics";
import { bodies, maps } from "./data";
import { presets } from "./actions";
const fields = [
  [
    ["Stellar mass", "M☉", 0.1, 4, 0.05, 1],
    ["Planet mass", "M⊕", 0.1, 300, 0.1, 1],
    ["Initial speed", "km/s", 0, 75, 0.01, 29.78],
    ["Separation", "AU", 0.2, 3, 0.01, 1],
  ],
  [
    ["Launch height", "m", 0, 200, 1, 40],
    ["Vertical speed", "m/s", -20, 40, 1, 8],
  ],
  [
    ["Speed", "km/s", 0.1, 15, 0.1, 5],
    ["Approach angle", "°", -40, 40, 1, 0],
    ["Offset", "R⊕", -7, 7, 0.1, 3],
  ],
] as const;
const modes = ["Orbital mechanics", "Gravity comparison", "Asteroid encounter"];
const defaults = (m: number): number[] => fields[m].map((f) => f[5]);
const sci = (x: number) => x.toExponential(3);
function simulate(
  mode: number,
  p: number[],
  body: number,
  axis = p[3],
  comparison = false,
) {
  const [a, b, c, d] = p,
    g = bodies[body][4],
    fall = mode === 1,
    rock = mode === 2;
  const o = rock
    ? new Orbit(
        Earth,
        1e9,
        -10 * RE,
        c * RE,
        a * 1000 * Math.cos((b * Math.PI) / 180),
        a * 1000 * Math.sin((b * Math.PI) / 180),
        RE,
      )
    : fall
      ? null
      : new Orbit(
          a * Sun,
          b * Earth,
          d * AU,
          0,
          0,
          c * 1000,
          696340000 * a ** 0.8 + RE * b ** 0.3,
        );
  const f = fall ? flight(a, b, g) : null;
  let t = 0,
    extent = 1;
  const path: string[] = [];
  return (dt: number) => {
    const step = rock ? 1000 : 86400 * 22;
    if (o && !o.collision && o.r < (rock ? 30 * RE : 15 * AU))
      o.advance(dt * step);
    t += dt;
    const s = o?.stats,
      v = f?.at(t),
      scale = rock ? 20 / RE : 172 / (AU * axis);
    const pos = o
      ? [o.x * scale, -o.y * scale]
      : [
          -180 +
            360 *
              Math.min(
                1,
                Math.min(t, f!.duration) /
                  (comparison
                    ? Math.max(
                        f!.duration,
                        flight(a, b, bodies[3][4]).duration,
                        flight(a, b, bodies[9][4]).duration,
                        1,
                      )
                    : f!.duration || 1),
              ),
          155 -
            (305 * v!.height) /
              Math.max(
                1,
                f!.peak,
                comparison ? flight(a, b, bodies[9][4]).peak : 0,
              ),
        ];
    const pt = pos.map((n) => n.toFixed(2)).join(",");
    // Keep departing bodies and their trajectories visible with equal aspect.
    if (o)
      extent = Math.max(extent, Math.abs(pos[0]) / 275, Math.abs(pos[1]) / 205);
    if (path.at(-1) !== pt) path.push(pt);
    if (path.length > 1650) path.shift();
    const done = o
      ? o.collision || o.r >= (rock ? 30 * RE : 15 * AU)
      : t >= f!.duration;
    const outbound = o && o.x * o.vx + o.y * o.vy > 0;
    const title = s
      ? rock && s.outcome === "Escape trajectory"
        ? outbound
          ? "Unbound flyby"
          : "Inbound · unbound"
        : s.outcome
      : done
        ? "Landed"
        : v!.speed > 0
          ? "Rising"
          : "Falling";
    const data: Record<string, string> =
      o && s
        ? {
            Separation: rock
              ? (o.r / RE).toFixed(2) + " R⊕"
              : (o.r / AU).toFixed(3) + " AU",
            Velocity: (s.speed / 1000).toFixed(2) + " km/s",
            Kinetic: sci(s.kinetic) + " J",
            Potential: sci(s.potential) + " J",
            Total: sci(s.total) + " J",
            Eccentricity: s.e.toFixed(4),
            [o.nearParabolic ? "ΔE / (K₀ + |U₀|)" : "Relative energy error"]:
              sci(s.error),
            Elapsed: rock
              ? (o.time / 3600).toFixed(2) + " h"
              : (o.time / 86400).toFixed(1) + " d",
          }
        : {
            Gravity: g + " m/s²",
            "Flight time": f!.duration.toFixed(2) + " s",
            Peak: f!.peak.toFixed(2) + " m",
            Height: v!.height.toFixed(2) + " m",
            Velocity: v!.speed.toFixed(2) + " m/s",
          };
    if (rock && o) data["Closest so far"] = (o.closest / RE).toFixed(3) + " R⊕";
    return { title, data, path: path.join(" "), pos, done, extent };
  };
}
function Command({
  m,
  p,
  apply,
}: {
  m: number;
  p: number[];
  apply: (index: number, value: number) => void;
}) {
  const [controller] = useState(() => new AbortController());
  useEffect(() => () => controller.abort(), [controller]);
  const [query, Q] = useState(""),
    [busy, W] = useState(false),
    [proposal, D] = useState<{ i: number; value: number } | null>(null),
    [error, E] = useState("");
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        W(true);
        D(null);
        E("");
        try {
          const context = JSON.stringify(
            fields[m].map(([parameter, unit, min, max, step], i) => ({
              parameter,
              unit,
              min,
              max,
              step,
              current: p[i],
            })),
          );
          const answer = await api(
            "ai/experiment-command",
            {
              question: query,
              context,
            },
            controller.signal,
          );
          E(answer.label);
          const i = fields[m].findIndex(([name]) => name === answer.parameter);
          if (i === -1) throw Error();
          const [, , min, max, step] = fields[m][i],
            v = answer.value;
          if (!Number.isFinite(v) || v < min || v > max) throw Error();
          D({
            i,
            value: Number(
              (min + step * Math.round((v - min) / step)).toFixed(3),
            ),
          });
        } catch {
          E("Change unavailable. Use the sliders above.");
        } finally {
          W(false);
        }
      }}
    >
      <input
        required
        placeholder="Describe one change"
        disabled={busy}
        maxLength={400}
        value={query}
        onChange={(e) => {
          D(null);
          Q(e.target.value);
        }}
      />
      <button disabled={busy}>
        {busy ? "Interpreting…" : "Preview with AI"}
      </button>
      {proposal && (
        <button
          type="button"
          className="accent"
          onClick={() => apply(proposal.i, proposal.value)}
        >
          Apply {fields[m][proposal.i][0]} → {proposal.value}{" "}
          {fields[m][proposal.i][1]}
        </button>
      )}
      <small>{error}</small>
    </form>
  );
}
import { Notebook } from "./Notebook";
export default function Genesis() {
  const [m, M] = useState(0),
    [p, P] = useState(defaults(0)),
    [body, B] = useState(3),
    [speed, S] = useState(1),
    [run, U] = useState(true),
    [nonce, N] = useState(0),
    [change, C] = useState("Initial conditions");
  const { stage, hold, online } = useApp();
  useEffect(() => {
    if (!hold && stage === 10) {
      P([1, 1, 23, 1]);
      C("Initial speed reduced from 29.78 to 23 km/s");
    }
  }, [stage, hold]);
  const [compare, Compare] = useState(false);
  const sim = useMemo(() => {
    void nonce;
    const modified = simulate(m, p, body, p[3], compare);
    const original = simulate(m, m === 1 ? p : defaults(m), 3, p[3], compare);
    return (dt: number) => {
      const trial = modified(dt),
        ref = compare ? original(dt) : null;
      return {
        ...trial,
        ref,
        extent: Math.max(trial.extent, ref?.extent || 1),
      };
    };
  }, [m, p, body, nonce, compare]);
  const [frame, F] = useState(() => sim(0));
  useEffect(() => {
    F(sim(0));
    U(true);
  }, [sim]);
  useEffect(() => {
    if (!run) return;
    let last = performance.now(),
      raf = 0;
    function tick(now: number) {
      if (now - last > 32) {
        const next = sim(Math.min(0.1, (now - last) / 1000) * speed);
        last = now;
        F(next);
        if (next.done) {
          U(false);
          return;
        }
      }
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, sim, speed]);
  const recipes: [number, number[], number][] = [
    [0, [2, 1, 29.78, 1], 3],
    [0, [1, 1, 59.56, 1], 3],
    [0, [1, 1, 29.78, 0.7], 3],
    [1, [0, 3], 9],
    [2, [12, 0, 3], 3],
    [0, [1, 1, 23, 1], 3],
    [0, [1, 1, 38.71, 1], 3],
  ];
  function preset(i: number) {
    const [mode, params, b] = recipes[i];
    if (i === 3) Compare(true);
    M(mode);
    P(params);
    B(b);
    C(presets[i]);
    U(true);
  }
  useControl({
    page: 2,
    context: { mode: modes[m], inputs: p, run, outcome: frame.title },
    apply: (a) => {
      const i = presets.indexOf(a);
      if (i >= 0) preset(i);
      else if (a === "Reset experiment") {
        P(defaults(m));
        B(3);
        C("Initial conditions");
        N(nonce + 1);
      } else if (a === "Run experiment") {
        if (frame.done) N(nonce + 1);
        U(true);
      } else if (a === "Pause experiment") U(false);
    },
    verify: (a) => {
      const i = presets.indexOf(a);
      if (i >= 0)
        return (
          run &&
          change === a &&
          String(p) === String(recipes[i][1]) &&
          a + " · " + p
        );
      if (a === "Reset experiment")
        return String(p) === String(defaults(m)) && "Defaults restored";
      if (a === "Experiment results")
        return frame.title + " · " + frame.data.Velocity;
      return run === a.startsWith("Run") && a + " confirmed";
    },
  });
  const fall = m === 1,
    rock = m === 2;
  const limits = fall
    ? "Constant gravity without drag. Horizontal axis shows time. Jupiter uses reference atmospheric gravity."
    : rock
      ? "Earth gravity only. Dot enlarged. Dashed circle at 5 Earth radii. Ends at contact or 30 Earth radii. Hypothetical encounter."
      : "Newtonian two-body model · velocity Verlet. Body sizes exaggerated. Stops at contact or 15 AU.";
  return (
    <>
      <div className="heading">
        <div className="kicker">Genesis</div>
        <h1>{frame.title}</h1>
        <small>{change}</small>
      </div>
      <div className="plot">
        <svg
          viewBox={[-300, -230, 600, 460]
            .map((n) => n * frame.extent)
            .join(" ")}
          width="100%"
          height="100%"
        >
          <defs>
            <pattern
              id="grid"
              width="40"
              height="40"
              patternUnits="userSpaceOnUse"
            >
              <path d="M0 40V0H40" fill="none" stroke="#83d4ff26" />
            </pattern>
            <clipPath id="core">
              <circle r="20" />
            </clipPath>
          </defs>
          <rect
            x={-300 * frame.extent}
            y={-230 * frame.extent}
            width={600 * frame.extent}
            height={460 * frame.extent}
            fill="url(#grid)"
          />
          {fall ? (
            <path d="M-200 155H200" stroke="white" />
          ) : (
            <>
              <circle
                r={rock ? 100 : 172}
                fill="none"
                stroke="#99ddff66"
                strokeDasharray="3 5"
              />
              <image
                href={maps[rock ? 3 : 0]}
                x="-20"
                y="-20"
                width="40"
                height="40"
                preserveAspectRatio="xMidYMid slice"
                clipPath="url(#core)"
              />
            </>
          )}
          {frame.ref && (
            <polyline
              points={frame.ref.path}
              fill="none"
              stroke="#ffc17a"
              strokeWidth={2.5 * frame.extent}
              strokeDasharray="5 4"
            />
          )}
          <polyline
            points={frame.path}
            fill="none"
            stroke="#68ddff"
            strokeWidth={2 * frame.extent}
          />
          <circle
            cx={frame.pos[0]}
            cy={frame.pos[1]}
            r={(rock ? 4 : 7) * frame.extent}
            fill="#b7faff"
            style={{ filter: "drop-shadow(0 0 6px #53dfff)" }}
          />
        </svg>
      </div>
      <Panel>
        <select
          aria-label="Experiment"
          value={m}
          onChange={(e) => {
            const i = +e.target.value;
            M(i);
            P(defaults(i));
            C("Initial conditions");
          }}
        >
          {modes.map((name, i) => (
            <option key={i} value={i}>
              {name}
            </option>
          ))}
        </select>
        <select
          aria-label="Ready experiments"
          value=""
          onChange={(e) => preset(+e.target.value)}
        >
          <option disabled value="">
            What if…
          </option>
          {presets.map((v, i) => (
            <option key={v} value={i}>
              {v}
            </option>
          ))}
        </select>
        {fall && (
          <select
            aria-label="Gravity source"
            value={body}
            onChange={(e) => {
              B(+e.target.value);
              C(bodies[+e.target.value][0]);
            }}
          >
            {[3, 9, 4, 2, 5].map((i) => (
              <option key={i} value={i}>
                {bodies[i][0]}
              </option>
            ))}
          </select>
        )}
        {fields[m].map(([name, unit, min, max, step], i) => (
          <label key={name}>
            <div className="row">
              {name}
              <small>
                {p[i]} {unit}
              </small>
            </div>
            <input
              aria-label={name}
              type="range"
              {...{ min, max, step }}
              value={p[i]}
              onChange={(e) => {
                P(p.map((v, j) => (i === j ? +e.target.value : v)));
                C(name + " → " + e.target.value + " " + unit);
              }}
            />
          </label>
        ))}
        {online && (
          <Command
            key={m + ":" + p}
            m={m}
            p={p}
            apply={(i, v) => {
              P(p.map((n, j) => (i === j ? v : n)));
              C(fields[m][i][0] + " → " + v + " " + fields[m][i][1]);
            }}
          />
        )}
        <button
          className={compare ? "active" : ""}
          onClick={() => Compare(!compare)}
        >
          {compare ? "Hide reference" : "Compare with reference"}
        </button>
        {frame.ref && (
          <div>
            <small style={{ color: "#ffc17a" }}>
              Gold ·{" "}
              {fall
                ? "Earth with same launch"
                : rock
                  ? "5 km/s · 0° · offset 3 R⊕"
                  : "1 M☉ · 1 M⊕ · 29.78 km/s · 1 AU"}
              <br />
              {frame.ref.title} · {frame.ref.data.Velocity}
            </small>
            <p>
              Cyan · trial minus reference speed{" "}
              {(
                parseFloat(frame.data.Velocity) -
                parseFloat(frame.ref.data.Velocity)
              ).toFixed(2)}{" "}
              {fall ? "m/s (signed)" : "km/s"} · rounded displays
            </p>
          </div>
        )}
        <Stats data={frame.data} />
        <p>
          {fall
            ? "Lower gravity allows a longer flight at the same launch speed."
            : rock
              ? "Earth bends the path. Smaller offsets can bring the asteroid into contact."
              : "Gravity bends the path inward. Only gravity and the assumed contact radii change with mass, not stellar evolution."}
        </p>
        <p>{limits}</p>
        <Notebook
          name={modes[m]}
          snapshot={{
            inputs: fields[m].map(([name, unit], i) => [name, p[i], unit]),
            body: fall ? bodies[body][0] : null,
            change,
            limits,
            outcome: frame.title,
            data: frame.data,
            reference: frame.ref?.data,
          }}
        />
        <Guide
          key={m + ":" + p + body}
          experiment
          data={{
            mode: modes[m],
            ...(fall ? { body: bodies[body][0] } : {}),
            inputs: fields[m].map(([label, u], i) => [label, p[i], u]),
            change,
            limits,
            result: frame.data,
            outcome: frame.title,
          }}
        />
      </Panel>
      <div className="dock glass lab">
        <Run run={run} toggle={() => (frame.done ? N(nonce + 1) : U(!run))} />
        <Icon title="Restart" onClick={() => N(nonce + 1)}>
          <RotateCcw />
        </Icon>
        {[0.25, 1, 2, 5].map((n) => (
          <button
            key={n}
            className={n === speed ? "active" : ""}
            onClick={() => S(n)}
          >
            {n}×
          </button>
        ))}
        <Full />
      </div>
    </>
  );
}
