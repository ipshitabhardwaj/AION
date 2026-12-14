import { useState, useLayoutEffect, useRef } from "react";
import { Sparkles } from "lucide-react";
import { api, useApp, Panel, Icon } from "./shared";
import {
  groups,
  allowed,
  validate,
  offline,
  pages,
  checkedPlan,
} from "./actions";
type Control = {
  page: number;
  context: unknown;
  apply: (action: string) => void;
  verify: (action: string) => string | false;
};
let active: Control | undefined;
export function useControl(control: Control) {
  useLayoutEffect(() => {
    active = control;
    return () => {
      active = undefined;
    };
  });
}
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function waitFor(
  test: () => string | false | undefined,
  signal: AbortSignal,
) {
  for (let i = 0; i < 120; i++) {
    signal.throwIfAborted();
    const result = test();
    if (result) return result;
    await delay(65);
  }
  throw Error("State change unconfirmed");
}
export function Agent({
  index,
  go,
  show,
}: {
  index: number;
  go: (i: number) => void;
  show: (on: boolean) => void;
}) {
  const [open, O] = useState(false),
    [q, Q] = useState(""),
    [log, L] = useState<string[]>([]),
    [preview, Review] = useState<string[] | null>(null),
    [busy, B] = useState(false);
  const job = useRef<AbortController | null>(null);
  const { provider, online, stage, hold } = useApp();
  const add = (line: string) => L((old) => [line, ...old].slice(0, 10));
  const cancel = () => job.current?.abort();
  async function submit(approved?: string[]) {
    if (job.current || !q.trim()) return;
    const controller = new AbortController(),
      signal = controller.signal;
    job.current = controller;
    B(true);
    add(q);
    try {
      const intent = offline(q),
        known = !intent.includes("unsupported");
      let actions: unknown = approved;
      Review(null);
      if (!approved) {
        if (online || provider === "gemini" || provider === "ollama") {
          add("Planning · " + provider);
          try {
            const plan = await api(
              "ai/actions",
              {
                question: q,
                context: JSON.stringify({
                  module: pages[index],
                  current: active?.context,
                  allowed: known ? [...intent, "unsupported"] : allowed,
                }),
              },
              signal,
            );
            add(plan.label);
            actions = checkedPlan(q, plan.actions);
            if (!known) {
              Review(validate(actions));
              add("Review before applying");
              return;
            }
          } catch (e) {
            signal.throwIfAborted();
            add(String(e));
            if (provider !== "auto") throw Error("Check provider in Settings");
          }
        }
        if (!actions) {
          add("Offline commands · deterministic");
          actions = offline(q);
        }
      }
      for (const a of validate(actions)) {
        signal.throwIfAborted();
        add("Executing · " + a);
        if (a.endsWith("exhibition")) {
          const on = a.startsWith("Start");
          show(on);
          add(
            await waitFor(
              () => useApp.getState().stage >= 0 === on && a + " confirmed",
              signal,
            ),
          );
          continue;
        }
        const page = pages.includes(a)
          ? pages.indexOf(a)
          : groups.findIndex((g) => g.includes(a));
        if (active?.page !== page || stage >= 0) go(page);
        await waitFor(() => active?.page === page && pages[page], signal);
        if (pages.includes(a)) {
          add("Opened " + a);
          continue;
        }
        active!.apply(a);
        add(
          await waitFor(
            () => active?.page === page && active.verify(a),
            signal,
          ),
        );
        await delay(/tour/i.test(q) ? 4200 : 470);
      }
      add("Complete");
    } catch (e) {
      add(signal.aborted ? "Cancelled · earlier changes retained" : String(e));
    } finally {
      job.current = null;
      B(false);
    }
  }
  useLayoutEffect(() => () => cancel(), []);
  return (
    <>
      <Icon
        title="AION Intelligence"
        active={open}
        onClick={() => {
          cancel();
          Review(null);
          O(!open);
        }}
      >
        <Sparkles />
      </Icon>
      {open && (stage < 0 || hold) && (
        <div className="intelligence">
          <Panel
            close={() => {
              cancel();
              O(false);
            }}
          >
            <div className="kicker">AION Intelligence</div>
            <small>{online ? provider : "Offline commands"}</small>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submit();
              }}
            >
              <input
                aria-label="Command"
                placeholder="Take me to Saturn"
                value={q}
                maxLength={400}
                disabled={busy}
                onChange={(e) => {
                  Review(null);
                  Q(e.target.value);
                }}
              />
              <button className="accent" disabled={busy}>
                Execute
              </button>
            </form>
            {preview && (
              <>
                <p>{preview.join(" → ")}</p>
                <button onClick={() => void submit(preview)}>Apply plan</button>
                <button onClick={() => Review(null)}>Discard</button>
              </>
            )}
            {busy ? (
              <button onClick={cancel}>Cancel</button>
            ) : (
              <div className="row">
                {[
                  ["Show Saturn", "Open Mars"],
                  ["Go to present day", "Snowball Earth"],
                  ["Double solar mass", "Moon jump"],
                  ["Start rover mission", "Rover status"],
                  ["Exoplanet", "Black hole clocks"],
                  ["Habitat status", "Essential power"],
                ][index].map((t) => (
                  <button
                    key={t}
                    onClick={() => {
                      Review(null);
                      Q(t);
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}
            <div aria-live="polite">
              {log.map((s, i) => (
                <p key={i}>{s}</p>
              ))}
            </div>
          </Panel>
        </div>
      )}
    </>
  );
}
