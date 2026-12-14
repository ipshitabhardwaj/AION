import { Component, useState, useEffect, type ReactNode } from "react";
import { create } from "zustand";
import { Maximize, Minimize, Sparkles, Play, Pause, X } from "lucide-react";
import { Canvas } from "@react-three/fiber";
import { AdaptiveDpr } from "@react-three/drei";
import { motion } from "framer-motion";
export const useApp = create(() => ({
  quality: Number(localStorage.quality || 1),
  online: false,
  provider: localStorage.provider || "auto",
  local: localStorage.localModel || "",
  tags: [] as string[],
  cloud: "",
  defaultLocal: "",
  timeout: 45,
  lastAI: "",

  full: false,
  stage: -1,
  hold: false,
  idle: Number(localStorage.idle || 30),
}));
export const set = useApp.setState;
let requests = new AbortController();
export function preference(provider: string, local: string) {
  requests.abort();
  requests = new AbortController();
  localStorage.provider = provider;
  localStorage.localModel = local;
  const { tags, cloud } = useApp.getState();
  set({
    provider,
    local,
    online:
      provider !== "offline" &&
      (provider !== "auto" || !!cloud || !!tags.length),
    lastAI: "",
  });
}
export async function refresh() {
  try {
    const x = await api("providers");
    const provider = localStorage.provider || x.default;
    set({
      provider,
      tags: x.tags,
      cloud: x.model || "",
      defaultLocal: x.local,
      timeout: x.timeout,
      online:
        provider !== "offline" &&
        (provider !== "auto" || x.gemini || !!x.tags.length),
    });
  } catch {
    set({ online: false, cloud: "", tags: [] });
  }
}
export async function api(path: string, data?: object, signal?: AbortSignal) {
  const { provider, local, timeout } = useApp.getState();

  const res = await fetch("/api/" + path, {
    signal: AbortSignal.any([
      AbortSignal.timeout(data ? timeout * 4000 + 8000 : 5000),
      requests.signal,
      ...(signal ? [signal] : []),
    ]),
    ...(data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...data, provider, local }),
        }
      : {}),
  });
  const result = await res.json();
  if (!res.ok)
    throw Error(
      typeof result.detail === "string" ? result.detail : "Unavailable",
    );
  if (data) {
    result.label = [
      ...result.failures,
      result.provider +
        " · " +
        result.model +
        " · " +
        result.ms +
        " ms" +
        (result.cached ? " cached" : ""),
    ].join(" / ");
    set({ lastAI: result.label });
  }
  return result;
}
export function Icon({
  title,
  onClick,
  active,
  children,
}: {
  title: string;
  onClick: () => void;
  active?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      className={"icon " + (active ? "active" : "")}
      title={title}
      aria-label={title}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
export function full() {
  (document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen()
  )?.catch(() => {});
}
export function Full() {
  const f = useApp((s) => s.full);
  return document.fullscreenEnabled ? (
    <Icon title={f ? "Exit fullscreen" : "Fullscreen"} onClick={full}>
      {f ? <Minimize /> : <Maximize />}
    </Icon>
  ) : null;
}
export function Run({ run, toggle }: { run: boolean; toggle: () => void }) {
  return (
    <Icon title={run ? "Pause" : "Play"} onClick={toggle}>
      {run ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
    </Icon>
  );
}
export function Panel({
  close,
  children,
}: {
  close?: () => void;
  children: ReactNode;
}) {
  return (
    <motion.aside
      initial={{ opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      className="glass"
    >
      {close && (
        <Icon title="Close" onClick={close}>
          <X />
        </Icon>
      )}
      {children}
    </motion.aside>
  );
}
export function Stats({ data }: { data: Record<string, string | number> }) {
  return (
    <dl>
      {Object.entries(data).map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
export function Guide({
  data,
  experiment = false,
}: {
  data: unknown;
  experiment?: boolean;
}) {
  const online = useApp((s) => s.online),
    [question, Q] = useState(
      experiment ? "Explain this experiment and its limits." : "",
    ),
    [answer, A] = useState(""),
    [controller] = useState(() => new AbortController());
  useEffect(() => () => controller.abort(), [controller]);
  if (!online) return <small>Offline scientific mode</small>;
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        A("Consulting AI…");
        try {
          const response = await api(
            "ai/explain",
            {
              context: JSON.stringify(data),
              question,
            },
            controller.signal,
          );
          A(response.label + " — " + response.text);
        } catch (err) {
          A(
            String(err) +
              ". Choose another provider in Settings. Local data remains accessible.",
          );
        }
      }}
    >
      <input
        required
        maxLength={400}
        value={question}
        placeholder="Ask about this view"
        onChange={(e) => Q(e.target.value)}
      />
      <button disabled={answer === "Consulting AI…"}>
        <Sparkles />
        Ask AI
      </button>
      <p>{answer}</p>
    </form>
  );
}
class Guard extends Component<{ children: ReactNode }> {
  state = { bad: false };
  static getDerivedStateFromError() {
    return { bad: true };
  }
  render() {
    return this.state.bad ? (
      <div className="fallback">
        3D unavailable. Enable WebGL 2 and reload. Data controls remain
        available.
      </div>
    ) : (
      this.props.children
    );
  }
}
export function Space({
  children,
  ortho = false,
}: {
  children: ReactNode;
  ortho?: boolean;
}) {
  const q = useApp((s) => s.quality);
  return (
    <Guard>
      {/* Recreate the GL surface only on an explicit quality change.
          Antialiasing and AdaptiveDpr's reference ratio are set at creation. */}
      <Canvas
        key={q}
        orthographic={ortho}
        dpr={[0.6, [0.75, 1, 1.6][q]]}
        camera={{ position: [0, 8, 18], near: 0.01, far: 2000 }}
        gl={{ antialias: q > 0, alpha: true }}
        onCreated={({ gl }) =>
          gl.domElement.addEventListener("webglcontextlost", (e) =>
            e.preventDefault(),
          )
        }
      >
        <AdaptiveDpr />
        {children}
      </Canvas>
    </Guard>
  );
}
