import { useControl } from "./Agent";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as T from "three";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { history } from "./history";
import { maps } from "./data";
import { Space, Guide, Panel, Full, Run, Icon, useApp } from "./shared";
import { eras } from "./actions";
function Epoch({ i }: { i: number }) {
  const sphere = useRef<T.Mesh>(null!),
    cloud = useRef<T.Points>(null!),
    body = useRef<T.Mesh>(null!),
    pulse = useRef<T.Mesh>(null!),
    t = useRef(0);
  const [sun, earth, moon] = useTexture([maps[0], maps[3], maps[9]]);
  useEffect(
    () => () => {
      for (const texture of [sun, earth, moon]) texture.dispose();
    },
    [sun, earth, moon],
  );
  const pts = useMemo(() => {
    const coords = [];
    for (let j = 1; j <= 4600; j++) {
      const a = j * 2.39996,
        r = Math.sqrt(j / 4600) * 6,
        b = Math.sin(j * 37);
      coords.push(
        Math.cos(a) * r,
        i === 1 || i === 3 ? b * 0.12 : b * r,
        Math.sin(a) * r,
      );
    }
    return new Float32Array(coords);
  }, [i]);
  const surface = useMemo(() => {
    const w = 512,
      h = 256,
      bytes = new Uint8ClampedArray(w * h * 4);
    const palette = [
      "#28657b",
      "#ffce68",
      "#ff7914",
      "#fa5923",
      "#14756d",
      "#3182b1",
      "#d8ebfa",
      "#97462d",
      "#ac884c",
    ];
    if (i >= 2 && i <= 8)
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const a = (x / w - 0.5) * 6.28,
            b = (y / h - 0.5) * 3.14;
          let n = 0;
          for (let f = 1; f < 50; f *= 2)
            n +=
              (Math.sin(f * (3 * a + Math.sin(4 * b))) *
                Math.cos(f * 5 * b + a)) /
              Math.pow(f, 0.62);
          const land =
            (a + 0.38 * Math.cos(3 * b)) ** 2 + (0.88 * b) ** 2 + 0.28 * n <
            0.8;
          const color = new T.Color(
            i >= 7
              ? land
                ? palette[i]
                : "#173960"
              : i === 6
                ? n < -0.9
                  ? "#77bde0"
                  : palette[i]
                : i <= 3
                  ? n < 0.38
                    ? "#441916"
                    : palette[i]
                  : n > 0.82
                    ? "#83764e"
                    : palette[i],
          );
          color
            .multiplyScalar(0.73 + 0.24 * n + 0.06 * Math.sin(y * 54 + x * 12))
            .convertLinearToSRGB();
          bytes.set(
            [color.r * 255, color.g * 255, color.b * 255, 255],
            (x + y * w) * 4,
          );
        }
    const map = new T.DataTexture(new Uint8Array(bytes.buffer), w, h);
    map.colorSpace = T.SRGBColorSpace;
    map.magFilter = T.LinearFilter;
    map.needsUpdate = true;
    return map;
  }, [i]);
  useEffect(() => () => surface.dispose(), [surface]);
  useFrame(({ camera, size }, dt) => {
    t.current += dt;
    const u = t.current % 6;
    camera.position.set(
      size.width < 700 ? 0 : 1.45,
      size.width < 700 ? -1.1 : 0,
      6 + 1.4 * Math.exp(-t.current * 0.8),
    );
    camera.lookAt(camera.position.x, camera.position.y, 0);
    if (sphere.current) {
      sphere.current.rotation.y = 4.1 + 0.095 * t.current;
      sphere.current.scale.setScalar(
        i === 11 ? 1 + u * 0.32 : i === 1 ? 0.65 : 1.88,
      );
    }
    if (cloud.current) {
      cloud.current.rotation.y = t.current * 0.14;
      cloud.current.scale.setScalar(
        i === 0
          ? 0.1 + 0.29 * u
          : i === 3
            ? 0.4 + 0.09 * (u - 3)
            : 1 - 0.04 * u,
      );
      cloud.current.visible = i !== 3 || u > 3;
    }
    if (body.current) {
      body.current.position.set(5 - u * 1.18, 2.6 - u * 0.57, 1);
      body.current.visible = u < 3.15;
      if (pulse.current) {
        pulse.current.visible = u >= 3.15;
        pulse.current.scale.setScalar(0.14 + Math.max(0, u - 3.15) * 1.2);
        (pulse.current.material as T.MeshBasicMaterial).opacity = Math.max(
          0,
          0.85 - (u - 3.15) * 0.42,
        );
      }
    }
  });
  return (
    <>
      <ambientLight intensity={0.38} />
      <directionalLight intensity={3.2} position={[-5, 3, 3]} />
      {i > 0 && (
        <mesh ref={sphere}>
          <sphereGeometry args={[1, 80, 56]} />
          {i === 1 || i === 11 ? (
            <meshBasicMaterial
              map={sun}
              color={i === 11 ? "#ff6236" : "#ffbf72"}
            />
          ) : (
            <meshStandardMaterial
              map={i >= 9 ? earth : surface}
              emissive={i <= 3 ? "#742204" : "#000"}
            />
          )}
        </mesh>
      )}
      {i > 1 && i < 11 && (
        <mesh>
          <sphereGeometry args={[1.93, 48, 36]} />
          <meshBasicMaterial
            color={i < 4 ? "#fc7036" : i === 4 ? "#4ee0ae" : "#80caff"}
            side={T.BackSide}
            transparent
            opacity={0.24}
            depthWrite={false}
          />
        </mesh>
      )}
      {(i === 3 || i === 9) && (
        <mesh ref={pulse} position={[1.28, 0.8, 1.2]}>
          <sphereGeometry args={[1, 32, 24]} />
          <meshBasicMaterial
            color="#ffb66c"
            transparent
            blending={T.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}
      {(i < 2 || i === 3) && (
        <points ref={cloud} rotation-x={i === 1 ? 0.34 : 0}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[pts, 3]} />
          </bufferGeometry>
          <pointsMaterial
            color={i ? "#ffb96b" : "#8fcfff"}
            size={i === 0 ? 0.041 : 0.034}
            transparent
            opacity={0.84}
            blending={T.AdditiveBlending}
          />
        </points>
      )}
      {(i === 3 || i === 9) && (
        <mesh ref={body}>
          <sphereGeometry args={[i === 3 ? 0.69 : 0.16, 40, 30]} />
          <meshStandardMaterial map={moon} />
        </mesh>
      )}
    </>
  );
}
export default function Chronos() {
  const { stage, hold } = useApp();
  const [i, I] = useState(0),
    [run, U] = useState(false),
    [speed, S] = useState(1);
  useEffect(() => {
    if (run) {
      const t = setInterval(() => I((v) => (v + 1) % 12), 8500 / speed);
      return () => clearInterval(t);
    }
  }, [run, speed]);
  useEffect(() => {
    if (!hold && stage >= 4 && stage <= 8) I([0, 1, 6, 9, 11][stage - 4]);
  }, [stage, hold]);
  useControl({
    page: 1,
    context: eras[i],
    apply: (a) => {
      I(eras.indexOf(a));
      U(false);
    },
    verify: (a) => eras[i] === a && "Selected " + a,
  });
  const [date, name, story, evidence, url] = history[i];
  return (
    <>
      <Space>
        <Epoch key={i} i={i} />
      </Space>
      <div className="heading">
        <div className="kicker">Chronos</div>
        <h1>{name}</h1>
        <small>{date}</small>
      </div>
      <div className="epoch">
        <Panel>
          <div className="kicker">
            {i === 11
              ? "Scientific projection"
              : i === 10
                ? "Modern illustration"
                : "Reconstruction"}
          </div>
          <p>{story}</p>
          <small>
            {
              [
                "Expansion of space itself, not a blast into empty space.",
                "Dust grains can stick together and grow into planetary building blocks.",
                "A hot young planet began separating into layers.",
                "Giant impact hypothesis · debris could assemble into a moon.",
                "Life left clues in ancient rocks, long before animals appeared.",
                "Oxygen changed what could survive on Earth.",
                "Ice reflects light, amplifying cooling.",
                "Earth lost much of its biodiversity.",
                "One connected landmass changed climate and migration. Conceptual outline only.",
                "Airborne debris reduced sunlight and disrupted food chains.",
                "Today’s world is one moment in a changing system.",
                "The Sun will exhaust hydrogen in its core.",
              ][i]
            }
          </small>
          <h3>Evidence & uncertainty</h3>
          <p>{evidence}</p>
          <a href={url} target="_blank" rel="noreferrer">
            Scientific source ↗
          </a>
          <hr className="my-4 opacity-15" />
          <Guide key={i} data={history[i]} />
        </Panel>
      </div>
      <div className="timeline glass">
        <div className="row">
          <small>Big Bang</small>
          <small>Event spacing · illustrative</small>
          <small>Red giant</small>
        </div>
        <input
          list="epochs"
          type="range"
          min={0}
          max={11}
          value={i}
          aria-label="Timeline"
          onChange={(e) => I(+e.target.value)}
        />
        <datalist id="epochs">
          {history.map(([d, n], j) => (
            <option key={j} value={j} label={d + " · " + n} />
          ))}
        </datalist>
        <div className="flex justify-center items-center gap-1">
          <Icon title="Previous event" onClick={() => I((i + 11) % 12)}>
            <ChevronLeft />
          </Icon>
          <Run run={run} toggle={() => U(!run)} />
          <Icon title="Next event" onClick={() => I((i + 1) % 12)}>
            <ChevronRight />
          </Icon>
          <select
            aria-label="Event"
            value={i}
            onChange={(e) => I(+e.target.value)}
          >
            {history.map((e, j) => (
              <option key={j} value={j}>
                {e[1]}
              </option>
            ))}
          </select>
          <button onClick={() => S(speed === 4 ? 1 : speed * 2)}>
            {speed}×
          </button>
          <button
            onClick={() => {
              I(10);
              U(false);
            }}
          >
            Present
          </button>
          <Full />
        </div>
      </div>
    </>
  );
}
