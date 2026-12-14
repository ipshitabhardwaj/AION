import { useControl } from "./Agent";
import { Label } from "./Label";
import {
  useState,
  useEffect,
  useMemo,
  useRef,
  useReducer,
  useLayoutEffect,
} from "react";
import { useFrame } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import * as T from "three";
import { Mission, objectives, N, x, z } from "./mission";
import { api, Space, Panel, set, Stats, useApp, Full } from "./shared";
function Rover({ m }: { m: Mission }) {
  const wheels = useRef<T.Group>(null!);
  useFrame((_, dt) => {
    for (const wheel of wheels.current.children)
      wheel.rotation.x +=
        (m.travel / 0.146 - wheel.rotation.x) * (1 - Math.exp(-dt * 9));
  });
  return (
    <group>
      <mesh position-y={0.028} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.55, 18]} />
        <meshBasicMaterial transparent opacity={0.4} color="#281407" />
      </mesh>
      <group ref={wheels}>
        {[-1, 1].flatMap((side) =>
          [-0.34, 0, 0.34].map((d) => (
            <mesh
              key={side + ":" + d}
              position={[0.39 * side, 0.14, d]}
              rotation-z={Math.PI / 2}
            >
              <mesh position-y={side * 0.078}>
                <boxGeometry args={[0.245, 0.012, 0.038]} />
                <meshStandardMaterial color="#91806b" />
              </mesh>
              <cylinderGeometry args={[0.146, 0.146, 0.15, 16]} />
              <meshStandardMaterial color="#251f1c" />
            </mesh>
          )),
        )}
      </group>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 0.33, 0.21, 0]}>
            <boxGeometry args={[0.08, 0.085, 0.8]} />
            <meshStandardMaterial color="#ba8955" />
          </mesh>
          <mesh position={[side * 0.21, 0.5, -0.1]}>
            <boxGeometry args={[0.24, 0.035, 0.45]} />
            <meshStandardMaterial color="#24344b" metalness={0.35} />
          </mesh>
        </group>
      ))}
      <mesh position={[-0.26, 0.66, -0.31]} rotation-x={0.5}>
        <coneGeometry args={[0.15, 0.08, 16]} />
        <meshStandardMaterial color="white" />
      </mesh>
      <mesh
        position={[
          0.22,
          m.action.startsWith("Sample collected") ? 0.17 : 0.33,
          0.5,
        ]}
      >
        <cylinderGeometry args={[0.055, 0.024, 0.32, 10]} />
        <meshStandardMaterial color="#d09f53" />
      </mesh>
      <mesh position-y={0.32}>
        <boxGeometry args={[0.7, 0.27, 0.91]} />
        <meshStandardMaterial color="#dedad1" />
      </mesh>
      <mesh position-y={0.46}>
        <boxGeometry args={[0.65, 0.035, 0.73]} />
        <meshStandardMaterial color="#a37337" />
      </mesh>
      <mesh position={[0, 0.72, 0.28]}>
        <cylinderGeometry args={[0.036, 0.05, 0.59]} />
        <meshStandardMaterial color="white" />
      </mesh>
      <mesh position={[0, 1, 0.28]}>
        <boxGeometry args={[0.37, 0.17, 0.18]} />
        <meshStandardMaterial color="#e3dac4" />
      </mesh>
      {[-1, 1].map((i) => (
        <mesh key={i} position={[i * 0.09, 1, 0.38]}>
          <sphereGeometry args={[0.055, 10, 8]} />
          <meshStandardMaterial color="#122534" />
        </mesh>
      ))}
    </group>
  );
}
function point(m: Mission, i: number, dy = 0): [number, number, number] {
  return [x(i), m.world.heights[i] + dy, z(i)];
}
function Terrain({ m, revision }: { m: Mission; revision: number }) {
  const rocks = useRef<T.InstancedMesh>(null!);
  const geo = useMemo(() => {
    const g = new T.PlaneGeometry(20, 20, N - 1, N - 1);
    g.rotateX(-Math.PI / 2);
    const colors: number[] = [];
    m.world.heights.forEach((h, i) => {
      g.attributes.position.setY(i, h);
      colors.push(
        ...new T.Color("#b66845")
          .multiplyScalar(0.84 + 0.13 * h + 0.16 * Math.sin(i * 43))
          .toArray(),
      );
    });
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, [m]);
  useEffect(() => () => geo.dispose(), [geo]);
  useLayoutEffect(() => {
    const obj = new T.Object3D();
    let j = 0;
    function place(i: number, r: number, offset = 0) {
      obj.position.set(...point(m, i, 0.32 * r));
      obj.position.x += offset;
      obj.rotation.set(i, i * 7, j);
      obj.scale.set(r, 0.78 * r, r * 0.92);
      obj.updateMatrix();
      rocks.current.setMatrixAt(j++, obj.matrix);
    }
    for (const i of m.world.walls) place(i, 0.48);
    for (let i = 0; i < 441; i++)
      place(
        i,
        0.035 + 0.075 * Math.abs(Math.sin(i * 7)),
        0.35 * Math.cos(i * 34),
      );
    rocks.current.count = j;
    rocks.current.instanceMatrix.needsUpdate = true;
  }, [m, revision]);
  return (
    <>
      <color attach="background" args={["#c78b69"]} />
      <fog attach="fog" args={["#c78b69", 11, 34]} />
      <hemisphereLight args={["#ffe7da", "#c67152", 1.38]} />
      <directionalLight
        position={[-8, 6, -5]}
        intensity={2.9}
        color="#ffedcc"
      />
      <mesh geometry={geo}>
        <meshStandardMaterial vertexColors flatShading />
      </mesh>
      <mesh position-y={-1.1} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[150, 150]} />
        <meshStandardMaterial color="#a25436" />
      </mesh>
      {Array.from({ length: 34 }, (_, i) => (
        <mesh key={i} position={[24 * Math.cos(i), -0.6, 24 * Math.sin(i)]}>
          <cylinderGeometry
            args={[1 + Math.sin(i * 7), 6, 4 + 4 * Math.sin(i * 7) ** 2, 8, 3]}
          />
          <meshStandardMaterial color="#934b34" flatShading />
        </mesh>
      ))}
      <instancedMesh
        ref={rocks}
        args={[undefined, undefined, 900]}
        frustumCulled={false}
      >
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial flatShading color="#623926" />
      </instancedMesh>
      <Line
        points={m.world.heights
          .flatMap((_, i) =>
            Math.abs(x(i)) === 10 || Math.abs(z(i)) === 10 ? [i] : [],
          )
          .sort((a, b) => Math.atan2(x(a), z(a)) - Math.atan2(x(b), z(b)))
          .map((i) => point(m, i, 0.07))}
        color="#ffcf83"
        transparent
        opacity={0.7}
      />
    </>
  );
}
function Mars({
  m,
  top,
  mast,
  select,
}: {
  m: Mission;
  top: boolean;
  mast: boolean;
  select: (i: number) => void;
}) {
  const ref = useRef<T.Group>(null!),
    focus = useRef(new T.Vector3()),
    start = useRef(true);
  useFrame(({ camera, size }, dt) => {
    const rover = ref.current,
      k = start.current ? 1 : 1 - Math.exp(-dt * 9);
    rover.position.lerp(new T.Vector3(...point(m, m.pos, 0.035)), k);
    rover.rotation.y +=
      Math.atan2(
        Math.sin(m.heading - rover.rotation.y),
        Math.cos(m.heading - rover.rotation.y),
      ) * k;
    const center = top
      ? new T.Vector3(4, 0, 0)
      : rover.position.clone().add(new T.Vector3(1.4, 0.5, -1.1));
    const loc = top
      ? new T.Vector3(4, 16, 1)
      : rover.position.clone().add(new T.Vector3(1.4, 3.7, 5));
    if (size.width < 700) {
      center.x -= top ? 4 : 1.4;
      center.z += top ? 9 : 2;
      loc.z += top ? 9 : 2;
    }
    if (mast) {
      const nose = new T.Vector3(
        Math.sin(rover.rotation.y),
        0,
        Math.cos(rover.rotation.y),
      );
      loc.copy(rover.position).addScaledVector(nose, 0.47);
      loc.y += 1.03;
      center.copy(loc).addScaledVector(nose, 4);
      center.y -= 0.72;
    }
    camera.position.lerp(loc, start.current ? 1 : k * 0.48);
    focus.current.lerp(center, start.current ? 1 : k * 0.5);
    camera.lookAt(focus.current);
    start.current = false;
  });
  return (
    <>
      <Terrain m={m} revision={m.version} />
      {m.path.length > 0 && (
        <Line
          points={[m.pos, ...m.path].map((i) => point(m, i, 0.14))}
          color="#89f4ff"
          lineWidth={3}
          dashed
          dashSize={0.24}
          gapSize={0.12}
        />
      )}
      {m.visited.length > 1 && (
        <Line
          points={m.visited.map((i) => point(m, i, 0.08))}
          color="#ffcb7b"
          lineWidth={2}
        />
      )}
      {m.targets.slice(0, m.discovered ? 6 : 5).map((t, i) => (
        <group key={i} position={point(m, t.cell)}>
          <mesh rotation-x={-Math.PI / 2} position-y={0.1}>
            <ringGeometry args={[0.49, 0.54, 32]} />
            <meshBasicMaterial
              color={m.samples.includes(i) ? "#67ffbf" : "#ffeead"}
              side={T.DoubleSide}
            />
          </mesh>
          <Label
            disabled={!i || m.samples.includes(i) || !!m.end}
            action={() => select(i)}
            text={(m.samples.includes(i) ? "✓ " : "") + t.name}
          />
        </group>
      ))}
      <group ref={ref}>
        <Rover m={m} />
      </group>
    </>
  );
}
import { Notebook } from "./Notebook";
export default function Pathfinder() {
  const { stage, hold, online, provider, local } = useApp(),
    auto = stage === 11 && !hold;
  const [m, M] = useState(() => new Mission(auto ? 42 : 17)),
    [run, U] = useState(auto),
    [speed, S] = useState(auto ? 4 : 1),
    [top, Tilt] = useState(false),
    [mast, Cam] = useState(false),
    [, draw] = useReducer((n) => n + 1, 0);
  useEffect(() => {
    if (!run || m.end) return;
    const controller = new AbortController();
    m.failedAI = false;
    const timer = setInterval(async () => {
      if (m.busy || m.end) return;
      if (auto && m.travel >= 2 && !m.events.length && m.block()) {
        draw();
        return;
      }
      let source = "";
      const action = m.step(
        (online || provider === "gemini" || provider === "ollama") && !auto
          ? async (s) => {
              const a = await api(
                "ai/plan",
                {
                  question: "Choose the next safe mission action.",
                  context: JSON.stringify(s),
                },
                controller.signal,
              );
              source =
                a.provider === "ollama" ? "Ollama Local AI" : "Gemini Agent";
              return { action: a.action, target: a.target };
            }
          : undefined,
        provider === "gemini" || provider === "ollama",
        () => source,
      );
      draw();
      await action;
      if (!controller.signal.aborted && m.mode === "Planner unavailable")
        U(false);
      draw();
    }, 850 / speed);
    return () => {
      controller.abort();
      clearInterval(timer);
      m.version++;
    };
  }, [m, run, speed, auto, online, provider, local, m.end]);
  useEffect(() => {
    if (m.end && auto) {
      const timer = setTimeout(() => set({ stage: 12 }), 8000);
      return () => clearTimeout(timer);
    }
  }, [m.end, auto]);
  const report = m.generate_mission_report();
  function reset(objective = m.objective) {
    U(false);
    M(new Mission(m.seed + 1, objective));
  }
  useControl({
    page: 3,
    context: m.snapshot(),
    apply: (a) => {
      const goal = objectives.indexOf(a);
      if (goal >= 0) {
        if (m.steps && !m.end)
          throw Error("Finish or reset the current mission first");
        reset(goal);
        U(true);
      } else if (a === "Block route") {
        if (m.end || !m.block()) throw Error("No active route");
        draw();
      } else if (a === "Dust storm") {
        if (m.end || m.cost > 1) throw Error("Cannot apply storm");
        m.storm();
        draw();
      }
    },
    verify: (a) =>
      a === "Rover status"
        ? m.action + " · " + m.battery.toFixed(1) + "%"
        : a === "Block route"
          ? m.events.at(-1)?.includes("Rockfall")
            ? m.action
            : false
          : a === "Dust storm"
            ? m.cost > 1 && m.action
            : run && objectives[m.objective] === a && "Started " + a,
  });
  const select = (i: number) => {
    m.prefer(i);
    draw();
  };
  return (
    <>
      <Space>
        <Mars key={m.seed} m={m} top={top} mast={mast} select={select} />
      </Space>
      <div className="heading mars">
        <div className="kicker">Pathfinder · Mars</div>
        <h1>Rover mission</h1>
        <small>Simulated geology · Sector {m.seed}</small>
        <svg
          className="mini glass"
          viewBox="-12 -12 24 24"
          width="150"
          aria-label="Mission map"
        >
          {[...m.world.walls].map((i) => (
            <rect
              key={i}
              x={x(i) - 0.39}
              y={z(i) - 0.39}
              width=".78"
              height=".78"
              fill="#a6816a"
            />
          ))}
          {[m.visited, [m.pos, ...m.path]].map((list, j) => (
            <polyline
              key={j}
              points={list.map((i) => x(i) + "," + z(i)).join(" ")}
              fill="none"
              stroke={j ? "#6df2ff" : "#ffbc52"}
              strokeWidth=".34"
            />
          ))}
          {m.targets.slice(0, m.discovered ? 6 : 5).map((t, j) => (
            <circle
              key={j}
              cx={x(t.cell)}
              cy={z(t.cell)}
              r=".56"
              fill={!j ? "#fff" : m.samples.includes(j) ? "#55e5ab" : "#fed078"}
            />
          ))}
          <path
            transform={
              "translate(" +
              x(m.pos) +
              " " +
              z(m.pos) +
              ") rotate(" +
              (-m.heading * 180) / Math.PI +
              ")"
            }
            d="M0 1.4L-.85 -.9 0 -.55 .85 -.9Z"
            fill="#66eaff"
            stroke="#111"
            strokeWidth=".14"
          />
        </svg>
      </div>
      <Panel>
        <div className="kicker">
          {m.end ? "Mission report" : m.busy ? "Requesting AI plan" : m.mode}
        </div>
        {!m.steps && !run ? (
          <select
            aria-label="Objective"
            value={m.objective}
            onChange={(e) => reset(+e.target.value)}
          >
            {objectives.map((o, i) => (
              <option key={i} value={i}>
                {o}
              </option>
            ))}
          </select>
        ) : (
          <h3>{report.objective}</h3>
        )}
        <Stats
          data={{
            Battery: m.battery.toFixed(1) + "%",
            Distance: m.travel + " m",
            Samples: m.samples.length,
            Objective: m.progress + " / " + m.quota,
            Elapsed: report.seconds + " s",
          }}
        />
        {m.goal >= 0 && (
          <small>
            Target · {m.targets[m.goal].name} · {m.path.length} m left
          </small>
        )}
        {m.goal > 0 && (
          <small>
            · Value {m.targets[m.goal].value} · travel{" "}
            {(m.path.length * m.cost).toFixed(1)}% · return budget{" "}
            {(
              (m.plan_route(0, m.targets[m.goal].cell)?.length || 0) * m.cost
            ).toFixed(1)}
            %
          </small>
        )}
        <p aria-live="polite">{m.action}</p>
        {!m.end && (
          <>
            <div className="row">
              <button className="accent" onClick={() => U(!run)}>
                {run ? "Pause" : m.steps ? "Resume" : "Start mission"}
              </button>
              <button onClick={() => S(speed === 4 ? 1 : speed * 2)}>
                Speed {speed}×
              </button>
            </div>
            <div className="row">
              <button
                disabled={
                  !m.path.some((i) => !m.targets.some((t) => t.cell === i))
                }
                onClick={() => {
                  m.block();
                  draw();
                }}
              >
                Add obstacle
              </button>
              <button
                disabled={m.cost > 1}
                onClick={() => {
                  m.storm();
                  draw();
                }}
              >
                Dust storm
              </button>
            </div>
          </>
        )}
        <div className="row">
          <button
            onClick={() => {
              Cam(false);
              Tilt(!top);
            }}
          >
            {top ? "Follow rover" : "Map view"}
          </button>
          <button
            onClick={() => {
              Tilt(false);
              Cam(!mast);
            }}
          >
            {mast ? "Chase" : "Mast"}
          </button>
          <button onClick={() => reset()}>New terrain</button>
          <Full />
        </div>
        {m.samples.length > 0 && (
          <details open={!!m.end}>
            <summary>Sample records</summary>
            <small>Synthetic readings · no composition or life confirmed</small>
            {m.samples.map((i, j) => (
              <p key={i}>
                S{j + 1} · {m.relevant(i) ? "Objective match" : "Incidental"} ·{" "}
                {m.targets[i].name} · {m.observations[j] || "Analysis pending"}
              </p>
            ))}
          </details>
        )}
        {m.end && (
          <>
            <details>
              <summary>Visited cells and replanning</summary>
              <p>{report.visited.join(" → ")}</p>
              {report.events.map((e, i) => (
                <p key={i}>{e}</p>
              ))}
            </details>
            <p>
              {m.events.length} replans · {(100 - m.battery).toFixed(1)}%
              consumed
            </p>
            <Notebook name="Pathfinder" snapshot={report} />
            <p>{report.limitations}</p>
          </>
        )}
        <h3>Activity</h3>
        {m.log.slice(0, 5).map((s, i) => (
          <div key={i} className="mono">
            {s}
          </div>
        ))}
        {!m.log.length && (
          <p>
            Pick a site on the terrain or let the planner choose one. Cyan marks
            the route. Gold tracks the rover.
          </p>
        )}
      </Panel>
    </>
  );
}
