# AION 2.0 · Exhibition release

**14 December 2026 • Ready for a supervised demonstration and the deterministic exhibition loop.** The production page and JavaScript returned HTTP 200 at [127.0.0.1:8000](http://127.0.0.1:8000). Its entry bundle index-gc2d3Wks.js matched the tested artifact by SHA-256. Refresh an old tab before presenting.

## Recommended operating mode

Use **Gemini only with gemini-3.1-flash-lite** for the supervised AI demonstration on reliable Wi-Fi. It completed the broadest live checks, including browser science questions, parameter application and rover tool calls after a rockfall. Expect seconds of delay, up to 19.281 s in the successful rover run. AI explanations can still contain scientific mistakes. Show the computed values alongside them.

Use **Ollama only with phi4-mini:latest** for a local AI command. Start Ollama in advance and try “Take me to Saturn” first. Cold inference took up to 38.91 seconds in the recorded probe. It passed the short command retest after validation was tightened. A full local-model mission was not verified. Select **Offline scientific mode** for a timed presentation, a failed connection or unattended playback. A manual provider failure pauses planning. Switch in Settings and resume. The automatic exhibition uses the local heuristic for rover decisions.

The running server was started with a process-only Flash-Lite override. The original .env still specifies gemini-3.8-flash, which repeatedly timed out. If the server is already running, open the link above. After reboot run one of the following.

**PowerShell**

```powershell
Set-Location "C:\Users\Ipshita\OneDrive\Desktop\AION"
$env:GEMINI_MODEL="gemini-3.1-flash-lite"
.\.venv\Scripts\python.exe backend\app\main.py
```

**Windows CMD**

```bat
cd /d "C:\Users\Ipshita\OneDrive\Desktop\AION"
set "GEMINI_MODEL=gemini-3.1-flash-lite"
.venv\Scripts\python.exe backend\app\main.py
```

Leave that terminal open. Select Balanced rendering. Before the audience arrives, confirm the provider in Settings and use Test connection. A catalog listing alone does not confirm inference. Click Exhibition for fullscreen playback. A visitor interaction holds the sequence. Use Resume exhibition, wait for idle recovery or choose Exit exhibition. The [operator guide](exhibition-guide.md) contains three- and five-minute sequences.

## Continuous tests

All runs used headless Chrome on this laptop at 1360 × 768 with Intel UHD through ANGLE. Times and counts are measured. The 2.0 loop includes additional stages, so fewer loops fit in half an hour. The release used an isolated loopback server, Offline mode and the same generated frontend as production. The two 2.0 runs overlapped for about 12 minutes. Extra browser tests and compilation affected the intermediate run. No causal speedup, projector performance or full-day endurance is claimed.

| Metric | Original audit | 2.0 before quality fix | Release |
|---|---:|---:|---:|
| Continuous seconds | 1,814.32 | 1,805.60 | 1,813.93 |
| Full loops | 15 | 12 | 12 |
| Browser CPU, time weighted across 16 logical processors | 8.92% | 5.61% | 6.27% |
| JS heap median / peak, MiB | 17.40 / 43.12 | 13.34 / 33.48 | 13.09 / 33.49 |
| Browser working set median / peak, MiB | 715 / 1,158 | 667 / 1,049 | 753 / 1,035 |
| Worst animation gap, ms | 2,138.2 | 2,249.8 | 534.8 |
| Gaps over 50 ms | 0.41% | 0.26% | 0.05% |
| Observatory median WebGL clears/s | 121.80 | 127.57 | 142.05 |
| Chronos median clears/s | 141.31 | 132.06 | 139.89 |
| Pathfinder median clears/s | 91.88 | 93.83 | 129.22 |
| Genesis median animation callbacks/s | 139.73 | 136.64 | 138.99 |

The intermediate run lost one /api/providers request and later polls succeeded. Its longest stall exceeded the original audit. On release the two new SVG views measured 141.83 and 141.63 browser animation callbacks/s. Callbacks and WebGL clears measure rendering activity, not presented frames or simulation step frequency. The final browser working-set median was about 38 MiB higher than the original. Seven separate Pathfinder-to-Observatory transitions had a median 699.5 ms until labels appeared and median worst gap 354.1 ms, with a worst single gap of 784.5 ms. Allow visible time for transitions.

The release ran from 19:58:32 to 20:28:46 IST. All 31 provider-status requests returned 200. No page, console or transport error, fallback surface, fullscreen interruption or tour exit was logged. No paid inference was requested during that soak. The 360 measured intervals captured 12 distinct completed rover reports. The 72-hour habitat success text was sampled in eight loops. With roughly five seconds between samples and a shorter end-state display, the other four outcomes cannot be certified from these logs.

Release first-to-last five-minute medians were 12.97 to 13.34 MiB heap, 884.49 to 684.58 MiB working set and 269 to 273 event listeners. DOM nodes ranged from 219 to 787, median 349. The peak listener count was 3,035. The sampler saw at most one outstanding application animation callback, two intervals, two timeouts and one live canvas. There were 39 WebGL context creations and 38 loss events, with one live Chronos canvas at the end. Tracked maxima were 351 buffers and 15 textures. No sustained accumulation was apparent in this recording. Memory can vary substantially between modules.

The raw release log ends with a completion marker followed by a late working-set sample. The summary now detects the marker independently of row order. The recorded telemetry was preserved.

## Evidence and scope

[Original summary](audit/baseline-summary.json) · [Intermediate log](audit/upgraded.jsonl) · [Intermediate summary](audit/upgraded-summary.json) · [Release log](audit/release.jsonl) · [Release summary](audit/release-summary.json) · [Transitions](audit/candidate-transitions.json)

[Implementation, deferred features and live results](upgrade.md) · [Audit](verification-audit.md) · [Architecture](architecture.md) · [Science](scientific-sources.md) · [Licensing](asset-licenses.md)

The full 23 TypeScript and 12 Python checks passed during the cycle. The final quality-only frontend fix passed lint, strict compilation, production bundling, targeted Chrome controls and the continuous run. Broader browser checks were performed on preceding builds. Vite reported a large main chunk, about 1.30 MB before gzip. Pytest emitted two dependency deprecations. The live cloud tests used isolated processes with the same model override. The final production launch was checked for HTTP readiness and provider configuration. Live quota, venue network, physical projector and visitor conditions may differ.
