import { useState } from "react";
type Entry = { name: string; date: string; note: string; snapshot: unknown };
function records(): Entry[] {
  try {
    const entries = JSON.parse(localStorage.aionNotebook || "[]");
    return Array.isArray(entries) ? entries.slice(0, 24) : [];
  } catch {
    return [];
  }
}
export function Notebook({
  name,
  snapshot,
}: {
  name: string;
  snapshot: unknown;
}) {
  const [entries, E] = useState(records),
    [note, N] = useState(""),
    [error, Fail] = useState(false);
  return (
    <details>
      <summary>Notebook · {entries.length} saved</summary>
      <small>Last 24 records on this browser · visible to other visitors</small>
      <input
        aria-label="Observation"
        placeholder="Your observation"
        value={note}
        maxLength={240}
        onChange={(e) => N(e.target.value)}
      />
      <button
        onClick={() => {
          try {
            const list = [
              { name, date: new Date().toISOString(), note, snapshot },
              ...records(),
            ].slice(0, 24);
            localStorage.aionNotebook = JSON.stringify(list);
            E(list);
            N("");
            Fail(false);
          } catch {
            Fail(true);
          }
        }}
      >
        Save snapshot
      </button>
      {error && <p>Storage unavailable</p>}
      {entries.length > 0 && (
        <button
          onClick={() => {
            const link = document.createElement("a");
            link.href = URL.createObjectURL(
              new Blob([JSON.stringify(entries, null, 2)], {
                type: "application/json",
              }),
            );
            link.download = "AION-notebook.json";
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 1000);
          }}
        >
          Export JSON
        </button>
      )}
      {entries.map((e, i) => (
        <details key={i}>
          <summary>
            {e.name} · {e.date.slice(0, 16)} UTC
          </summary>
          <p>{e.note}</p>
          <pre
            style={{
              whiteSpace: "pre-wrap",
              overflowWrap: "anywhere",
              fontSize: 12,
            }}
          >
            {JSON.stringify(e.snapshot, null, 2)}
          </pre>
        </details>
      ))}
    </details>
  );
}
