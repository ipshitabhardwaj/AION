import { useState, useEffect } from "react";
import { Guide, Panel, Stats, useApp } from "./shared";
import { controls, initial, exo, clocks } from "./labs";
import { useControl } from "./Agent";
import { labNames } from "./actions";
function Clock({ x, years, name }: { x: number; years: number; name: string }) {
  return (
    <g
      transform={"translate(" + x + " 318)"}
      fill="#cff6ff"
      textAnchor="middle"
    >
      <circle r="48" stroke="#5798af" fill="#091726" />
      {Array.from({ length: 12 }, (_, i) => (
        <path
          key={i}
          transform={"rotate(" + i * 30 + ")"}
          d="M0 -41v4"
          stroke="#88bbce"
        />
      ))}
      <path d="M0 0V-34" stroke="#76e5ff" strokeWidth="3">
        <animateTransform
          attributeName="transform"
          type="rotate"
          from="0"
          to={String(years * 30)}
          dur="12s"
          repeatCount="indefinite"
        />
      </path>
      <text y="75">
        {name} · {years.toFixed(2)} yr
      </text>
    </g>
  );
}
const goals = [
  "Find a candidate within the three screening bands.",
  "Make 6 years pass on board in 10 Earth years (±0.05 yr).",
  "Make 5 years pass near the hole in 10 distant years (±0.05 yr).",
];
import { Notebook } from "./Notebook";
export default function Laboratory() {
  const { stage, hold } = useApp();
  const [mode, M] = useState<0 | 1 | 2>(0),
    [p, P] = useState(initial(0)),
    [challenge, C] = useState(false);
  function change(n: 0 | 1 | 2, task = false) {
    M(n);
    C(task);
    P(
      task
        ? [
            [1, 1, 2, 1, 1, 0.3, 33],
            [0.3, 10],
            [10, 4, 10],
          ][n]
        : initial(n),
    );
  }
  useEffect(() => {
    if (!hold && stage === 12) change(0);
    if (!hold && stage === 13) change(1);
  }, [stage, hold]);
  const world = mode === 0 ? exo(p) : null,
    t = mode === 0 ? null : clocks(mode, p);
  const data: Record<string, string> = world
    ? {
        "Relative flux": world.flux.toFixed(3) + " S⊕",
        Equilibrium: world.eq.toFixed(1) + " K",
        "With warming": world.warmed.toFixed(1) + " K",
        Gravity: world.g.toFixed(2) + " m/s²",
        "Mean density": world.density.toFixed(0) + " kg/m³",
        Period: world.days.toFixed(2) + " d",
      }
    : {
        [mode === 1 ? "Earth" : "Distant clock"]: t!.years + " yr",
        "Proper time": t!.proper.toFixed(3) + " yr",
        Difference: t!.delta.toFixed(3) + " yr",
        "Clock rate": t!.rate.toFixed(4),
        ...(mode === 1
          ? {
              "Lorentz γ": (1 / t!.rate).toFixed(4),
              Distance: (p[0] * p[1]).toFixed(2) + " ly",
            }
          : {
              Horizon: (t!.rs / 1000).toFixed(2) + " km",
              "Hover radius": ((t!.rs * p[1]) / 1000).toFixed(2) + " km",
            }),
      };
  const met = world
    ? world.candidate
    : t!.years === 10 && Math.abs(t!.proper - (mode === 1 ? 6 : 5)) <= 0.05;
  const limits = [
    "Hypothetical world · blackbody, uniform heat redistribution. Added warming is an assumption. Star mass and light vary independently and may be unrealistic. No atmosphere or geology model.",
    "Constant velocity relative to Earth. Acceleration and turnaround omitted. One clock division represents one year, replayed in 12 seconds.",
    "Stationary observer outside a nonrotating hole. Hovering requires acceleration. No free fall or ray tracing. One division per year, replayed in 12 seconds.",
  ][mode];
  const context = {
    lab: labNames[mode],
    inputs: controls[mode].map(([n, u], i) => [n, p[i], u]),
    data,
    limits,
  };
  useControl({
    page: 4,
    context,
    apply: (a) => change(labNames.indexOf(a) as 0 | 1 | 2),
    verify: (a) =>
      labNames[mode] === a &&
      String(p) === String(initial(mode)) &&
      a + " · " + Object.values(data).join(" · "),
  });
  const unit = 170 / Math.max(p[2] || 1, Math.sqrt(p[0] / 0.7), 1);
  return (
    <>
      <div className="heading">
        <div className="kicker">Laboratory · simulation</div>
        <h1>{labNames[mode]}</h1>
        <small>
          {world
            ? world.candidate
              ? "Inside screening bands · life unknown"
              : "Outside selected bands"
            : "Illustration · distances and sizes schematic"}
        </small>
      </div>
      <div className="plot">
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 560 460"
          fill="#abcdde"
          textAnchor="middle"
        >
          <defs>
            <radialGradient id="orb" cx=".3" cy=".3" r=".72">
              <stop stopColor="#edffff" />
              <stop
                offset=".45"
                stopColor={world && world.warmed > 310 ? "#ea894c" : "#318cb9"}
              />
              <stop offset="1" stopColor="#031224" />
            </radialGradient>
          </defs>
          {world ? (
            <g transform="translate(225 238)">
              <circle r={unit * Math.sqrt(p[0] / 0.7)} fill="#3ddcb62d" />
              <circle r={unit * Math.sqrt(p[0] / 1.4)} fill="#060d18" />
              <circle
                r={unit * p[2]}
                fill="none"
                stroke="#a6e8ff"
                strokeDasharray="4 5"
              />
              <circle r="8" fill="#ffcc77" />
              <circle cx={unit * p[2]} r="5" fill="white" />
              <circle cx="231" cy="-78" r={24 * p[4]} fill="url(#orb)" />
              <text x="231" y="19">
                Planet detail
              </text>
              <text y="198">Teal · flux screen only, 0.7–1.4 S⊕</text>
            </g>
          ) : (
            <>
              {mode === 2 ? (
                <g transform="translate(280 154)">
                  <ellipse
                    rx="173"
                    ry="27"
                    fill="none"
                    stroke="#f9b468"
                    strokeWidth="9"
                    transform="rotate(-12)"
                  />
                  <circle
                    r="41"
                    fill="black"
                    stroke="#fff4c5"
                    strokeWidth="3"
                  />
                  <text y="-68">Event horizon · rₛ</text>
                  <path
                    d="M0 -7L8 8H-8Z"
                    fill="#66eaff"
                    transform={"translate(" + (42 + 15 * (p[1] - 1)) + " 0)"}
                  />
                </g>
              ) : (
                <>
                  <circle cx="116" cy="151" r="52" fill="url(#orb)" />
                  <path
                    d="M175 151h283"
                    stroke="#639db8"
                    strokeDasharray="4 6"
                  />
                  <path
                    fill="white"
                    d="M0 0l-32 -14 8 14 -8 14Z"
                    transform={"translate(" + (210 + 240 * p[0]) + " 151)"}
                  />
                </>
              )}
              <Clock
                x={155}
                years={t!.years}
                name={mode === 1 ? "Earth" : "Distant"}
              />
              <Clock
                x={405}
                years={t!.proper}
                name={mode === 1 ? "Ship" : "Hover"}
              />
            </>
          )}
        </svg>
      </div>
      <Panel>
        <select
          aria-label="Laboratory"
          value={mode}
          onChange={(e) => change(+e.target.value as 0 | 1 | 2)}
        >
          {labNames.map((n, i) => (
            <option key={n} value={i}>
              {n}
            </option>
          ))}
        </select>
        <div className="row">
          <button onClick={() => change(mode, true)}>Start challenge</button>
          <button onClick={() => change(mode)}>Reset lab</button>
        </div>
        {challenge && (
          <p aria-live="polite">
            {met ? "Solved · " : "Goal · "}
            {goals[mode]}
          </p>
        )}
        <Stats data={data} />
        {controls[mode].map(([name, u, min, max, step], i) => (
          <label key={name}>
            <div className="row">
              {name}
              <small>
                {p[i]} {u}
              </small>
            </div>
            <input
              aria-label={name}
              type="range"
              {...{ min, max, step }}
              value={p[i]}
              onChange={(e) =>
                P(p.map((v, j) => (j === i ? +e.target.value : v)))
              }
            />
          </label>
        ))}
        {world && (
          <p>
            Classroom screen · flux 0.7–1.4 Earth, warmed 273–310 K and gravity
            5–20 m/s². No probability of life. Doubling distance quarters flux.
          </p>
        )}
        <p>{limits}</p>
        <Notebook
          name={labNames[mode]}
          snapshot={{
            ...context,
            challenge: challenge ? goals[mode] : null,
            solved: challenge && met,
          }}
        />
        <Guide key={mode + ":" + p} data={context} experiment />
      </Panel>
    </>
  );
}
