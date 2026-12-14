import { useState, useEffect } from "react";
import { Guide, Stats, Panel, useApp } from "./shared";
import { useControl } from "./Agent";
import { Notebook } from "./Notebook";
import { advance, station, faults, supply, repair } from "./habitat";
export default function Habitat() {
  const { stage, hold } = useApp(),
    auto = stage === 14 && !hold;
  const [s, S] = useState(() => ({ ...station(), fault: auto ? 0 : -1 })),
    [run, R] = useState(auto),
    [fast, F] = useState(auto);
  useEffect(() => {
    if (!run || s.end) return;
    const t = setInterval(
      () =>
        S((prev) =>
          advance(
            auto && prev.hour === 3 && prev.fault === 0 && !prev.repair
              ? repair({ ...prev, essential: true })
              : prev,
          ),
        ),
      fast ? 200 : 1000,
    );
    return () => clearInterval(t);
  }, [run, s.end, fast, auto]);
  const { sun, load } = supply(s);
  const data = {
    Generation: sun + " kW",
    Demand: load + " kW",
    Stored: s.battery + " kWh",
    Oxygen: s.oxygen.toFixed(2) + " kg",
    Water: s.water.toFixed(2) + " L",
    Food: s.food.toFixed(2) + " kg",
  };
  const status = faults[s.fault] || "Nominal";
  useControl({
    page: 5,
    context: { ...s, status, sun, load },
    apply: (a) => {
      if (a === "Habitat status") return;
      if (s.end) throw Error("Scenario ended");
      if (a === "Repair habitat") S(repair(s));
      if (a === "Essential power") S({ ...s, essential: true });
    },
    verify: (a) =>
      a === "Habitat status"
        ? status + " · " + s.battery + " kWh"
        : a === "Repair habitat"
          ? s.repair > 0 && "Recovery started"
          : s.essential && "Research off",
  });
  return (
    <>
      <div className="heading">
        <div className="kicker">Mars · synthetic engineering model</div>
        <h1>Habitat control</h1>
        <small>
          {s.crew} crew · Hour {s.hour} / 72 · {s.end || status}
        </small>
      </div>
      <div className="plot">
        <svg
          viewBox="0 0 560 420"
          width="100%"
          height="100%"
          textAnchor="middle"
        >
          <path
            fill="#7b402b"
            d="M0 306L90 278L180 308L370 287L560 320V420H0Z"
          />
          <path
            fill="#b3c3c8"
            d="M140 307a72 72 0 0 1 144 0h10a48 48 0 0 1 96 0Z"
          />
          <path
            d="M30 286l25 -70h80l-25 70ZM435 286l25 -70h80l-25 70Z"
            fill={s.fault === 0 ? "#614f45" : "#2c629b"}
            stroke="#91ceff"
          />
          <g fill="#e8f6ff">
            <text x="81" y="255">
              Solar
            </text>
            <text x="480" y="255">
              Solar
            </text>
            <text x="265" y="342">
              Crew · life support ·{" "}
              {s.essential ? "research idle" : "research active"}
            </text>
            {Object.entries(data)
              .slice(2)
              .map(([name, value], i) => (
                <g
                  key={name}
                  transform={"translate(" + (87 + i * 130) + " 94)"}
                >
                  <text>{name}</text>
                  <rect x="-47" y="19" width="94" height="6" fill="#273946" />
                  <rect
                    x="-47"
                    y="19"
                    width={(94 * parseFloat(value)) / [80, 8, 20, 24][i]}
                    height="6"
                    fill="#77dcff"
                  />
                  <text y="50">{value}</text>
                </g>
              ))}
          </g>
        </svg>
      </div>
      <Panel>
        <h2>{s.end || status}</h2>
        <Stats data={data} />
        <div className="row">
          <button className="accent" disabled={!!s.end} onClick={() => R(!run)}>
            {run ? "Pause" : "Run habitat"}
          </button>
          <button disabled={run || !!s.end} onClick={() => S(advance(s))}>
            +1 h
          </button>
          <button onClick={() => F(!fast)}>{fast ? "5×" : "1×"}</button>
        </div>
        <select
          aria-label="Disturbance"
          disabled={s.fault !== -1 || !!s.end}
          value={s.fault}
          onChange={(e) => S({ ...s, fault: +e.target.value })}
        >
          <option disabled value="-1">
            Add disturbance…
          </option>
          {faults.map((v, i) => (
            <option key={v} value={i}>
              {v}
            </option>
          ))}
        </select>
        <button
          disabled={!!s.end}
          onClick={() => S({ ...s, essential: !s.essential })}
        >
          {s.essential ? "Restore research" : "Essential power"}
        </button>
        <button
          disabled={!!s.end || !!s.repair || s.fault < 0}
          onClick={() => S(repair(s))}
        >
          {s.repair
            ? "Recovery · " + s.repair + " h left"
            : "Start recovery · +1 kW"}
        </button>
        <button
          onClick={() => {
            R(false);
            S(station());
          }}
        >
          Reset station
        </button>
        <p>
          Keep the habitat powered for 72 hours. Research uses 3 kW. Storm
          mitigation takes 8 h, other repairs 4 h. Fixed average sunlight.
          Classroom model only.
        </p>
        <Notebook name="Habitat" snapshot={{ ...s, status, sun, load }} />
        {!run && (
          <Guide key={JSON.stringify(s)} data={{ ...s, status, sun, load }} />
        )}
      </Panel>
    </>
  );
}
