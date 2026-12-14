# AION

Explore the universe. Travel through time. Experiment with science.

A local exhibit for exploring the solar system, deep time, orbital dynamics and autonomous Mars missions. The default view is the interactive Observatory. The production server binds to the loopback interface. Run the browser and server on the same computer.

## Install once on Windows

Use PowerShell in the repository root. The build was exercised with Node 22.20, npm 10 and Python 3.10. Use a recent Node 22 release (22.12 or later) and Python 3.10–3.12. First installation requires network access. A WebGL 2 browser is required for 3D.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
Set-Location frontend
npm.cmd ci
npm.cmd run build
Set-Location ..
.\.venv\Scripts\python.exe backend\app\main.py
```

If using uv, replace the first two lines with `uv venv --python python` and `uv pip install -r backend/requirements.txt`. The workspace prepared for the exhibit already contains the environment and production build.

Open [AION](http://127.0.0.1:8000). Keep the server running. On subsequent launches only the final Python command is necessary. Ctrl+C stops a foreground server. If the address is already in use by AION, use the existing instance. Restart the server after creating the first production build or editing the environment.

## Starting an existing installation

PowerShell

```powershell
Set-Location "C:\Users\Ipshita\OneDrive\Desktop\AION"
.\.venv\Scripts\python.exe backend\app\main.py
```

Windows CMD

```bat
cd /d "C:\Users\Ipshita\OneDrive\Desktop\AION"
.venv\Scripts\python.exe backend\app\main.py
```

For cloud demos, optionally set the process override before launching. In PowerShell use `$env:GEMINI_MODEL="gemini-3.1-flash-lite"`. In CMD use `set "GEMINI_MODEL=gemini-3.1-flash-lite"`. Existing .env values are preserved. A different model can have different billing or quota.

## AI selection and Ollama

The sparkle button opens AION Intelligence. In Settings choose Offline scientific mode for no inference, Automatic for failover, or a single provider. Test connection sends a small real structured request and shows latency. A configured key or local catalog alone does not establish inference health. The unattended tour runs deterministic simulations. Manually selected AI can send the command and visible scientific context to its provider. Use Ollama only or Offline to keep inference local.

[Install Ollama for Windows](https://ollama.com/download/windows) if necessary. Start the desktop service or run `ollama serve` in another terminal, then `ollama list`. In PowerShell inspect `(Invoke-RestMethod http://127.0.0.1:11434/api/tags).models.name`. This laptop listed phi4-mini:latest, tinyllama:latest and qwen2.5vl:3b. Only phi4-mini:latest completed live tests. It is selected when installed unless OLLAMA_MODEL or the browser setting overrides it. No model was downloaded. On a new machine only run `ollama pull phi4-mini` if you approve a multi-GB download. Reload Settings after installation. A nonresponding service may need a restart. Check the exact tag before testing.

The root .env.example documents AI_PROVIDER (auto, gemini, ollama, offline), AI_TIMEOUT_SECONDS (2–60), AI_MAX_RETRIES (0 or 1), OLLAMA_BASE_URL (loopback only) and OLLAMA_MODEL. Saved browser choices override provider defaults. Avoid concurrent workloads on this 16 GB machine. If a local model stalls, switch to Offline or cancel the command.

## Optional Gemini

The app works without an environment file. To enable AI, create a root .env once.

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Edit that file locally. Supply GEMINI_API_KEY and leave GEMINI_MODEL blank for gemini-3.1-flash-lite. The previously configured gemini-3.8-flash exceeded three deadlines during the audit. Override the model for account availability. Keep PORT=8000 unless running a different production port. No frontend variable is needed. Never store the key in frontend code or share the environment file.

Restart FastAPI. [Health](http://127.0.0.1:8000/api/health) reports configuration, not successful authorization. When configured, a guide appears under the science panels and Genesis can preview a single parameter change before applying it. Try “Double the stellar mass”. The local engine always calculates the outcome. Pathfinder sends a snapshot only at decision points. Network requests can incur API charges, including on repeated tours. Select Offline for a deterministic exhibit. Keep this unauthenticated demo on localhost.

## Demonstrate

Choose **Exhibition** in the top bar. The exhibit requests fullscreen, visits each module, displays a real mission report and repeats. Escape or **Exit exhibition** ends the tour. See the [operator guide and three-minute sequence](docs/exhibition-guide.md).

## Development and checks

Run the Python server from the root. In another terminal run `Set-Location frontend` and `npm.cmd run dev`. Open the URL Vite prints. The dev proxy expects port 8000. Hash routes are #observatory, #chronos, #genesis, #pathfinder, #laboratory and #habitat. Exhibition is an overlay on those modules.

From the repository root, with Chrome installed, run

```powershell
.\.venv\Scripts\python.exe -m pytest backend -q
Set-Location frontend
npm.cmd test
npm.cmd run lint
npm.cmd run build
node check.mjs
Set-Location ..
```

The Chrome check starts its own FastAPI instance on 8123, uses the production build and saves screenshots under .check. It waits through idle recovery and a full exhibition pass. It forces the offline provider for a deterministic mission. Run `node audit/upgrade.mjs` for the new lab, mission and notebook checks. With the production server running, `node audit/faults.mjs` uses intercepted responses and `node audit/controls.mjs` replays the offline controls. See [the release report](docs/release.md) for timing tests. Chrome uses software WebGL for this check. It is a functional test, not a performance benchmark.

## Design and limitations

- [Architecture and planning](docs/architecture.md)
- [Scientific assumptions, tolerances and sources](docs/scientific-sources.md)
- [Assets and licenses](docs/asset-licenses.md)
- [Build progress and verification](PROGRESS.md)
- [Technical audit, measured results and exhibition readiness](docs/verification-audit.md)

The notebook stores up to 24 snapshots in this browser. The local simulation is in memory in the browser. Reloading or leaving a module resets its session. Quality and idle preferences persist. The exhibit uses simplified, explicitly illustrative visuals and does not implement an ephemeris, geophysical reconstruction or mission operations system. The audit records headless Chrome measurements on this laptop. It does not measure projector frame delivery. See [the upgrade report](docs/upgrade.md) for live tests, limitations and operator guidance.
