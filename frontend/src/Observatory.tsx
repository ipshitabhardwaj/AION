import { useControl } from "./Agent";
import { Label } from "./Label";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree, useLoader } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { OrbitControls as Controls } from "three-stdlib";
import * as T from "three";
import {
  Orbit,
  Tags,
  RotateCcw,
  Minus,
  Plus,
  Mouse,
  ChevronDown,
  Crosshair,
  Move,
  ScanLine,
} from "lucide-react";
import { Space, Full, Icon, Run, Guide, Panel, Stats, useApp } from "./shared";
import { bodies, maps, facts } from "./data";
import "./sky.css";
const radii = [8.1, 0.83, 1.39, 1.88, 1.12, 4.7, 3.54, 2.15, 2.03, 0.47];
const coords = [
  [0, 0],
  [11, -3],
  [18, 6],
  [25, -6],
  [33, 3],
  [43, -9],
  [58, 6],
  [70, -10],
  [81, -3],
  [2.8, -1.4],
];
const periods = [1, 88, 225, 365, 687, 4333, 10759, 30687, 60190, 27];
// Decode once at display resolution. Reusing decoded pixels avoids synchronously
// decoding all ten JPEGs on the render thread on each exhibition return.
const bitmapLoaders = [512, 1024, 2048].map((width) =>
  typeof createImageBitmap === "function"
    ? new T.ImageBitmapLoader().setOptions({
        imageOrientation: "flipY",
        resizeWidth: width,
        resizeHeight: width / 2,
        resizeQuality: "high",
        premultiplyAlpha: "none",
      })
    : new T.ImageLoader(),
);
export function Glow() {
  const sprite = useRef<T.Sprite>(null!);
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const ctx = c.getContext("2d")!,
      g = ctx.createRadialGradient(256, 256, 0, 256, 256, 256);
    ["#fff5ae", "#ffb11c", "#ff6500c0", "#ff59003b", "#fe580000"].forEach(
      (color, i) => g.addColorStop([0, 0.196, 0.21, 0.31, 1][i], color),
    );
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    return new T.CanvasTexture(c);
  }, []);
  useEffect(() => {
    // Three shares the sprite geometry across renderers. Release its renderer
    // callbacks as well as the canvas texture when this scene unmounts.
    const geometry = sprite.current.geometry;
    return () => {
      geometry.dispose();
      map.dispose();
    };
  }, [map]);
  return (
    <sprite ref={sprite} scale={[10, 10, 1]}>
      <spriteMaterial
        map={map}
        blending={T.AdditiveBlending}
        transparent
        depthWrite={false}
      />
    </sprite>
  );
}
function Rings() {
  return (
    <group rotation={[1.66, 0.15, -0.13]}>
      {[
        [1.18, 1.49, 0.33],
        ...Array.from({ length: 64 }, (_, i) => [
          1.5 + i * 0.007,
          1.507 + i * 0.007,
          0.72 + 0.14 * Math.cos(i * 0.47) + 0.1 * Math.sin(i * 5),
        ]),
        [2, 2.11, 0.68],
        [2.11, 2.2, 0.58],
        [2.21, 2.26, 0.7],
        [2.28, 2.31, 0.38],
      ].map(([a, b, opacity]) => (
        <mesh key={a}>
          <ringGeometry args={[a, b, 128]} />
          <meshBasicMaterial
            side={T.DoubleSide}
            color="#dbc5a4"
            transparent
            opacity={opacity}
          />
        </mesh>
      ))}
    </group>
  );
}
function Belt() {
  const points = useMemo(() => {
    let s = 19;
    const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
    return new Float32Array(
      Array.from({ length: 4100 }, () => {
        const a = rand() * Math.PI * 2,
          r = 36 + rand() * 4;
        return [r * Math.cos(a), rand() - 0.5, r * Math.sin(a)];
      }).flat(),
    );
  }, []);
  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[points, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={1.15}
        sizeAttenuation={false}
        color="#baaf9d"
        transparent
        opacity={0.45}
      />
    </points>
  );
}
type SceneProps = {
  id: number;
  pick: (i: number) => void;
  speed: number;
  labels: boolean;
  paths: boolean;
  reset: number;
};
function Scene({ id, pick, speed, labels, paths, reset }: SceneProps) {
  const { camera, size } = useThree(),
    ctrl = useRef<Controls>(null!),
    groups = useRef<T.Group[]>([]),
    spin = useRef<T.Mesh[]>([]);
  const quality = useApp((s) => s.quality);
  const images = useLoader(bitmapLoaders[quality], maps);
  const tex = useMemo(
    () =>
      images.map((image) => {
        const map = new T.Texture(image);
        map.colorSpace = T.SRGBColorSpace;
        map.needsUpdate = true;
        return map;
      }),
    [images],
  );
  useEffect(
    () => () => {
      for (const texture of tex) texture.dispose();
    },
    [tex],
  );
  const t = useRef(0),
    motion = useRef(0),
    last = useRef(new T.Vector3()),
    first = useRef(true);
  const mobile = size.width < 700;
  useEffect(() => {
    motion.current = 1.45;
  }, [id, reset, size.width, size.height]);
  useFrame((state, dt) => {
    const control = ctrl.current;
    if (!control) return;
    dt = Math.min(0.06, dt);
    t.current += speed * dt;
    groups.current.forEach((g, i) => {
      const [x, z] = coords[i],
        a = Math.atan2(z, x) - (t.current * 0.00024 * 365) / periods[i],
        d = Math.hypot(x, z);
      g.position.set(d * Math.cos(a), 0, d * Math.sin(a));
      if (i === 9) g.position.add(groups.current[3].position);
      // Face the same lunar hemisphere toward Earth throughout the orbit.
      spin.current[i].rotation.y =
        i === 9
          ? -a
          : t.current * 0.045 * (i === 2 || i === 7 ? -1 : 1) +
            (i === 3 ? 4.5 : 0);
    });
    const view = id < 0,
      width = mobile ? size.width * 0.88 : size.width;
    const zoom = view
      ? Math.min(width / 100, size.height / 47)
      : (Math.min(size.width * (mobile ? 0.24 : 0.142), size.height * 0.235) /
          radii[id]) *
        (id === 6 ? 0.79 : 1);
    const dest = view
      ? new T.Vector3(38, 0, -1)
      : groups.current[id].position
          .clone()
          .add(
            new T.Vector3(
              mobile ? 0 : 172 / zoom,
              mobile ? (-size.height * 0.225) / zoom : 0,
              0,
            ),
          );
    if (motion.current > 0) {
      const k =
        first.current || motion.current <= dt ? 1 : 1 - Math.exp(-dt * 4.7);
      control.target.lerp(dest, k);
      camera.position.lerp(dest.clone().add(new T.Vector3(0, 102, 158)), k);
      camera.zoom = Math.exp(
        T.MathUtils.lerp(Math.log(camera.zoom), Math.log(zoom), k),
      );
      camera.updateProjectionMatrix();
      motion.current -= dt;
      first.current = false;
    } else if (!view) {
      const shift = dest.clone().sub(last.current);
      control.target.add(shift);
      camera.position.add(shift);
    }
    last.current.copy(dest);
    control.update();
  });
  return (
    <>
      <OrbitControls
        ref={ctrl}
        makeDefault
        enableDamping
        minZoom={1}
        maxZoom={1600}
        onStart={() => (motion.current = 0)}
        regress
      />
      <ambientLight intensity={0.29} />
      <pointLight intensity={2.9} decay={0} position={[0, 7, 17]} />
      <directionalLight color="#aad7ff" position={[1, 4, -4]} intensity={1.2} />
      {id < 0 && <Belt />}
      {coords.map(([x, z], i) => (
        <group key={i}>
          {paths && id < 0 && i > 0 && i !== 9 && (
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry
                args={[Math.hypot(x, z) - 0.036, Math.hypot(x, z) + 0.036, 512]}
              />
              <meshBasicMaterial
                color="#9ab4d8"
                side={T.DoubleSide}
                transparent
                opacity={0.4}
                depthWrite={false}
              />
            </mesh>
          )}
          <group
            ref={(g) => {
              if (g) groups.current[i] = g;
            }}
            scale={radii[i]}
          >
            <mesh
              ref={(g) => {
                if (g) spin.current[i] = g;
              }}
              onClick={(e) => {
                e.stopPropagation();
                if (e.delta < 5) pick(i);
              }}
              onPointerOver={() => (document.body.style.cursor = "pointer")}
              onPointerOut={() => (document.body.style.cursor = "")}
              rotation-z={i === 6 ? 0.27 : 0}
            >
              <sphereGeometry args={[1, 64, 48]} />
              {i ? (
                <meshStandardMaterial
                  map={tex[i]}
                  roughness={1}
                  emissiveMap={tex[i]}
                  emissive="white"
                  emissiveIntensity={0.09}
                />
              ) : (
                <meshBasicMaterial
                  map={tex[i]}
                  color={new T.Color(2.4, 1.05, 0.4)}
                  toneMapped={false}
                />
              )}
            </mesh>
            {i === 0 && id < 1 && <Glow />}
            {i === 6 && <Rings />}
            {labels && id < 0 && i !== 9 && (
              <Label
                radius={radii[i] * (i === 6 ? 1.36 : 1)}
                text={bodies[i][0]}
                action={() => pick(i)}
              />
            )}
          </group>
        </group>
      ))}
    </>
  );
}
import { planets } from "./actions";
const speeds = [0.25, 0.5, 1, 5, 10, 50, 100, 500];
export default function Observatory() {
  const [id, pick] = useState(-1),
    [reset, R] = useState(0),
    [labels, L] = useState(true),
    [paths, O] = useState(true),
    [speed, S] = useState(2),
    [run, U] = useState(true),
    [menu, M] = useState(false);
  const [other, Compare] = useState(-1);
  const { stage, hold } = useApp();
  useEffect(() => {
    if (stage >= 0 && !hold) pick([-1, 3, 4, 6][stage] ?? -1);
  }, [stage, hold]);
  useControl({
    page: 0,
    context: planets[id] || "Solar system",
    apply: (a) => {
      M(false);
      Compare(a === "Compare Earth and Mars" ? 4 : -1);
      pick(a === "Compare Earth and Mars" ? 3 : planets.indexOf(a));
    },
    verify: (a) =>
      a === "Compare Earth and Mars"
        ? id === 3 && other === 4 && a
        : planets[id] === a && "Selected " + a,
  });
  const home = () => {
    Compare(-1);
    pick(-1);
    M(false);
    R((n) => n + 1);
  };
  const item = id >= 0 ? facts(id) : null;
  return (
    <>
      <Space ortho>
        <Scene
          {...{ id, pick, reset, labels, paths }}
          speed={run ? speeds[speed] : 0}
        />
      </Space>
      <div className="heading">
        <div className="kicker">Observatory</div>
        <h1>Solar System</h1>
        <div className="scale">
          <ScanLine />
          Sizes and distances not to scale
        </div>
      </div>
      {!item ? (
        <div className="selector">
          <button className="glass" onClick={() => M(!menu)}>
            <Crosshair />
            Select body
            <ChevronDown />
          </button>
          {menu && (
            <section className="glass">
              {bodies.map(([n], i) => (
                <button
                  key={n}
                  onClick={() => {
                    pick(i);
                    M(false);
                  }}
                >
                  <img src={maps[i]} />
                  {n}
                </button>
              ))}
            </section>
          )}
        </div>
      ) : (
        <Panel close={home}>
          <div className="kicker">{item.type}</div>
          <h2>{item.name}</h2>
          <p>{item.note}</p>
          <Stats data={item.stats} />
          <select
            aria-label="Compare body"
            value={other}
            onChange={(e) => Compare(+e.target.value)}
          >
            <option value="-1">Compare with…</option>
            {planets.map((n, i) => (
              <option key={n} value={i}>
                {n}
              </option>
            ))}
          </select>
          {other >= 0 && (
            <>
              <h3>
                {planets[id]} / {planets[other]}
              </h3>
              <svg
                viewBox="0 0 280 132"
                aria-label="Relative diameters, linear scale"
              >
                {[id, other]
                  .map((i) => Number(bodies[i][2].replaceAll(",", "")))
                  .map((diam, j, all) => (
                    <circle
                      key={j}
                      r={(64 * diam) / Math.max(...all)}
                      cx={70 + j * 140}
                      cy="66"
                      fill={j ? "#dfa274" : "#6cbac9"}
                    />
                  ))}
              </svg>
              <small>Linear diameter · very small bodies may vanish</small>
              <h3>{planets[other]}</h3>
              <Stats data={facts(other).stats} />
            </>
          )}
          {[3, 4, 5, 6, 9].includes(id) && (
            <details>
              <summary>Feature notes · illustration</summary>
              <p>
                {
                  (
                    {
                      3: "Pacific Ocean · a vast ocean basin where oceanic crust is formed and recycled.",
                      4: "Olympus Mons · a broad shield volcano built by repeated lava flows.",
                      5: "Great Red Spot · a long-lived storm in the southern hemisphere.",
                      6: "Rings · countless orbiting pieces of ice and rock.",
                      9: "Sea of Tranquility · a volcanic plain and the Apollo 11 landing region.",
                    } as Record<number, string>
                  )[id]
                }
              </p>
              <a href={item.source + "facts/"} target="_blank" rel="noreferrer">
                NASA facts ↗
              </a>
            </details>
          )}
          <div className="row">
            <a href={item.source} target="_blank" rel="noreferrer">
              NASA Science ↗
            </a>
            <button onClick={() => pick((id + 1) % 10)}>Next body →</button>
          </div>
          <Guide key={id} data={item} />
        </Panel>
      )}
      <div className="glass dock transport">
        <Run run={run} toggle={() => U(!run)} />
        <i />
        <Icon title="Slower" onClick={() => S(Math.max(0, speed - 1))}>
          <Minus />
        </Icon>
        <b>{speeds[speed]}×</b>
        <Icon
          title="Faster"
          onClick={() => S(Math.min(speeds.length - 1, speed + 1))}
        >
          <Plus />
        </Icon>
        <i />
        <button
          className={paths ? "active" : ""}
          title="Orbit paths"
          onClick={() => O(!paths)}
        >
          <Orbit />
          <span className="wide">Orbits</span>
        </button>
        <button
          className={labels ? "active" : ""}
          title="Labels"
          onClick={() => L(!labels)}
        >
          <Tags />
          <span className="wide">Labels</span>
        </button>
        <i />
        <Icon title="Reset camera" onClick={home}>
          <RotateCcw />
        </Icon>
        <Full />
      </div>
      <div className="tips">
        <Move />
        Drag to orbit
        <Mouse />
        Scroll to zoom
        <Crosshair />
        Click to explore
      </div>
    </>
  );
}
