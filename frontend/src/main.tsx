import { lazy, Suspense, useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Orbit,
  History,
  Atom,
  Satellite,
  FlaskConical,
  House,
  Settings2,
  MonitorPlay,
  X,
} from "lucide-react";
import {
  api,
  refresh,
  preference,
  set,
  useApp,
  full,
  Icon,
  Panel,
} from "./shared";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/space-grotesk/latin-500.css";
import "./styles.css";
import { Agent } from "./Agent";
import { pages as names } from "./actions";
const pages = import.meta.glob<{ default: () => React.JSX.Element }>([
  "./Observatory.tsx",
  "./Chronos.tsx",
  "./Genesis.tsx",
  "./Pathfinder.tsx",
  "./Laboratory.tsx",
  "./Habitat.tsx",
]);
// Only one pending load per module. A rejected dynamic import otherwise
// permanently poisons React.lazy and can unmount the whole exhibit.
const loaders = names.map((name) => {
  const load = pages["./" + name + ".tsx"];
  let pending: ReturnType<typeof load> | undefined;
  async function retry(): ReturnType<typeof load> {
    for (;;) {
      try {
        return await load();
      } catch (error) {
        if (!/fetch|load|import|network/i.test(String(error))) throw error;
        await new Promise((resolve) => setTimeout(resolve, 3000));
      }
    }
  }
  return () => (pending ??= retry());
});
const views = loaders.map((load) => lazy(load));
const icons = [Orbit, History, Atom, Satellite, FlaskConical, House];
const sequence = [0, 0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 3, 4, 4, 5];
const current = () =>
  Math.max(
    0,
    names.findIndex((n) => n.toLowerCase() === location.hash.slice(1)),
  );
let idleTimer = 0;
function exit() {
  clearTimeout(idleTimer);
  set({ stage: -1, hold: false });
  if (document.fullscreenElement) full();
}
function App() {
  const [cycle, reset] = useState(0),
    [page, P] = useState(current),
    [settings, S] = useState(false);
  const {
    quality,
    idle,
    provider,
    local,
    tags,
    cloud,
    defaultLocal,
    lastAI,
    stage,
    hold,
  } = useApp();
  const tour = stage >= 0;
  const index = tour && !hold ? sequence[stage] : page,
    View = views[index];
  useEffect(() => {
    const hash = () => P(current()),
      screen = () => {
        set({ full: !!document.fullscreenElement });
        if (!document.fullscreenElement && useApp.getState().stage >= 0) exit();
      };
    const interrupt = (e: Event) => {
      const state = useApp.getState();
      if (state.stage < 0) return;
      if ((e as KeyboardEvent).key === "Escape") {
        exit();
        return;
      }
      if (!state.hold) {
        P(sequence[state.stage]);
        set({ hold: true });
      }
      clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        S(false);
        reset((n) => n + 1);
        set({ hold: false });
      }, state.idle * 1000);
    };
    window.addEventListener("hashchange", hash);
    document.addEventListener("fullscreenchange", screen);
    for (const event of ["pointerdown", "wheel", "keydown"])
      window.addEventListener(event, interrupt);
    const check = refresh;
    check();
    // Keep the initial view lazy, then cache the other local exhibit chunks
    // while the server is reachable, before a visitor changes sections.
    const warm = window.setTimeout(() => {
      void Promise.allSettled(loaders.map((load) => load()));
    }, 1200);
    const timer = setInterval(check, 60000);
    return () => {
      clearTimeout(warm);
      clearInterval(timer);
      window.removeEventListener("hashchange", hash);
      document.removeEventListener("fullscreenchange", screen);
      for (const event of ["pointerdown", "wheel", "keydown"])
        window.removeEventListener(event, interrupt);
    };
  }, []);
  useEffect(() => {
    if (!tour || hold) return;
    const t = setTimeout(
      () => set({ stage: (stage + 1) % sequence.length }),
      stage === 14
        ? 17500
        : stage === 11
          ? 130000
          : stage === 9 || stage === 10
            ? 11500
            : 8000,
    );
    return () => clearTimeout(t);
  }, [stage, hold, tour]);
  return (
    <>
      <header>
        <div
          className="brand"
          title="Explore the universe. Travel through time. Experiment with science."
        >
          <svg width="42" height="40" viewBox="0 0 44 40">
            <path d="M5 35 21 4l16 31h-6L21 14 11 35Z" fill="currentColor" />
            <path
              d="M12 23Q-12 42 21 26T39 13"
              fill="none"
              stroke="#72dcff"
              strokeWidth="2.2"
            />
            <circle cx="37" cy="14" r="2" fill="#72dcff" />
          </svg>
          AION
        </div>
        <nav>
          {names.map((n, i) => {
            const Glyph = icons[i];
            return (
              <button
                className={index === i ? "active" : ""}
                key={n}
                onClick={() => {
                  P(i);
                  location.hash = n.toLowerCase();
                  S(false);
                }}
              >
                <Glyph />
                {n}
              </button>
            );
          })}
        </nav>
        <div className="flex items-center gap-3">
          <Agent
            index={index}
            go={(i) => {
              exit();
              P(i);
              location.hash = names[i].toLowerCase();
              S(false);
            }}
            show={(on) => {
              if (on) {
                clearTimeout(idleTimer);
                set({ stage: 0, hold: false });
              } else exit();
            }}
          />
          {tour ? (
            <button
              className="accent"
              onClick={() => {
                P(current());
                exit();
              }}
            >
              <X />
              Exit exhibition
            </button>
          ) : (
            <button
              className="accent"
              onClick={() => {
                S(false);
                set({ stage: 0, hold: false });
                if (!document.fullscreenElement && document.fullscreenEnabled)
                  full();
              }}
            >
              <MonitorPlay />
              Exhibition
            </button>
          )}
          <Icon title="Settings" onClick={() => S(!settings)}>
            <Settings2 />
          </Icon>
        </div>
      </header>
      <main>
        <Suspense fallback={<small>Loading {names[index]}…</small>}>
          {View && <View key={tour ? "show" + cycle : "manual"} />}
        </Suspense>
        {hold && tour && (
          <button
            className="resume glass"
            onClick={() => {
              S(false);
              reset((n) => n + 1);
              set({ hold: false });
            }}
          >
            Resume exhibition
          </button>
        )}
        {settings && (
          <div className="settings">
            <Panel close={() => S(false)}>
              <h2>Settings</h2>Rendering quality
              <select
                value={quality}
                onChange={(e) => {
                  localStorage.quality = e.target.value;
                  set({ quality: +e.target.value });
                }}
              >
                {["Low", "Balanced", "High"].map((n, i) => (
                  <option key={n} value={i}>
                    {n}
                  </option>
                ))}
              </select>
              Resume exhibition after
              <select
                value={idle}
                onChange={(e) => {
                  localStorage.idle = e.target.value;
                  set({ idle: +e.target.value });
                }}
              >
                {[10, 30, 60, 120].map((n) => (
                  <option key={n} value={n}>
                    {n} seconds idle
                  </option>
                ))}
              </select>
              <h3>AI provider</h3>
              <select
                aria-label="AI provider"
                value={provider}
                onChange={(e) => preference(e.target.value, local)}
              >
                <option value="auto">Automatic</option>
                <option value="gemini">Gemini Cloud AI only</option>
                <option value="ollama">Ollama Local AI only</option>
                <option value="offline">
                  Offline scientific mode · AI off
                </option>
              </select>
              <small>
                Gemini · {cloud ? cloud + " configured" : "no key"}
                <br />
                Ollama ·{" "}
                {tags.length
                  ? tags.length + " installed"
                  : "unavailable or empty"}
              </small>
              <select
                aria-label="Local model"
                value={local}
                onChange={(e) => preference(provider, e.target.value)}
              >
                <option value="">Default · {defaultLocal || "none"}</option>
                {[...new Set([...tags, ...(local ? [local] : [])])].map((t) => (
                  <option key={t} value={t}>
                    {t}
                    {tags.includes(t) ? "" : " unavailable"}
                  </option>
                ))}
              </select>
              <button
                disabled={provider === "offline" || lastAI === "Testing…"}
                onClick={async () => {
                  set({ lastAI: "Testing…" });
                  try {
                    await api("ai/actions", {
                      context: JSON.stringify({
                        allowed: ["Earth", "unsupported"],
                      }),
                      question: "Select Earth",
                    });
                  } catch (err) {
                    set({
                      lastAI: String(err) + " · Try a different provider",
                    });
                  }
                  void refresh();
                }}
              >
                Test connection
              </button>
              <small>{lastAI}</small>
              <p>
                Explore the universe. Travel through time. Experiment with
                science.
              </p>
              <a
                href="https://www.solarsystemscope.com/textures/"
                target="_blank"
                rel="noreferrer"
              >
                Solar System Scope textures · CC BY 4.0 ↗
              </a>
            </Panel>
          </div>
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
