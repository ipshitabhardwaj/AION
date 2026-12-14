# Architecture

## Runtime

AION uses one Vite build and one loopback FastAPI process. React mounts one lazy view at a time. Shared Zustand state stores the current tour segment, visitor hold, fullscreen state, provider preference and model catalog and quality preferences. Settings are stored locally. React Three Fiber owns WebGL lifecycles. The shared scene guard keeps control surfaces accessible if rendering fails. Drei provides orbit controls, texture loading and interaction-based pixel ratio adaptation. Projected labels use owned HTML buttons with explicit disposal to avoid independent React roots. Local maps are cached. Geometry with manual allocation is disposed on unmount.

The browser owns local datasets, experiment state and the current mission. This avoids per-frame network round trips and allows numerical and mission interactions during an API outage. No server mission store, database or user account is required.

## FastAPI boundary

| Endpoint | Use |
|---|---|
| GET /api/health | Configuration and selected model |
| POST /api/ai/explain | Science question plus a serialized local record or numerical snapshot |
| POST /api/ai/experiment-command | One candidate parameter and absolute value |
| POST /api/ai/plan | One movement destination or return decision |

POST requests accept bounded question and context strings plus a provider enum and optional installed model name. Pydantic rejects unknown fields. The backend holds the key, applies system instructions and requests structured output for actionable decisions. Only the experiment's current parameter list is accepted, with finite values, bounds, step quantization and explicit confirmation. Guide text is rendered as text and never executed. Service failures return 503. Schema failures return 422. The client checks configuration on load and every minute. The per-attempt default is 45 seconds with at most one retry for connection or service errors. The browser applies its own deadline.

## Simulations

Genesis uses an SI relative-coordinate integrator and analytic constant-gravity motion in physics.ts. SVG draws a rolling trajectory of up to 1,650 points. Time steps use requestAnimationFrame with a capped elapsed interval. See [scientific assumptions](scientific-sources.md). No numerical inference depends on Gemini or a Python connection.

Pathfinder uses 21 × 21 cells. Index i maps to (i modulo 21 − 10, floor(i / 21) − 10). Each four-neighbor move costs one metre, independent of rendered slope. The seed generates terrain heights and hard obstacles. Decorative pebbles are traversable. A* uses Manhattan distance and rejects row wrapping and blocked cells. Base is cell 388.

1. Read the current status, sample memory and obstacles. Scan target positions. Within ten Manhattan cells the hidden salt deposit becomes known and can cause replanning.
2. Filter out sampled, unreachable or unaffordable targets. Budget outward and return paths, three power units for a sample plus analysis, and a three-unit reserve. Dust raises travel cost from 1 to 1.6 units per metre.
3. Use a visitor-selected safe destination, a validated Gemini or Ollama tool choice, or a local score. The local heuristic awards 100 for objective relevance and four times the scientific value, then subtracts outbound cost and 30% of the return cost. The choice is validated again before movement.
4. Execute one cell per movement step. Recheck adjacency and obstructions. Resource accounting, sample collection, spectrometer readings and report generation belong to the simulator. The language model can request only move_to or return_to_base. Synthetic readings are fixed properties of the target. Each simulation step counts as ten simulated seconds, including planning.
5. Replan after observations, rockfalls, environmental changes or visitor priorities. Invalidate stale asynchronous responses with a version counter. Invalid or repeated planner choices trigger deterministic recovery in Automatic or pause the mission in single-provider mode. Stop at completion, infeasibility or 160 steps. Activity and replan logs retain at most 40 and 100 entries respectively.

Objectives require two water-related samples, three distinct samples, the crater sample, two high-value targets or one sample respectively. Completion requires return to base. Failure records the actual termination reason. Science scores are synthetic.

## Exhibition

The sequencer advances using one timeout per stage. Visitor interaction defers progression and schedules a fresh segment after inactivity. At the Mars stage, a route obstruction is added after travel begins. A completed report is shown for eight seconds. A 130-second watchdog clears a stalled mission without claiming success. Exoplanet, travel clocks and a habitat recovery follow. Scene transitions remove timers, projected labels, playback callbacks and rendering contexts. Fullscreen is requested only from a visitor action.

## Provider and command contracts

GET /api/providers returns Gemini configuration and available Ollama tags, defaults and timeout. Providers are separate async functions with the same input contract and a shared Pydantic decoding boundary. Local structured calls use [Ollama JSON schema generation](https://docs.ollama.com/capabilities/structured-outputs), a single inference lock, 4,096 context tokens, 256 generated tokens, five-minute keep-alive and no proxy or redirect following. The local adapter uses only an installed tag on a configured loopback origin. Explicit requests bypass the automatic cooldown for manual retesting. Automatic prefers Ollama on actions, parameters and destinations, and Gemini for explanations. A failed model cools for 60 seconds before automatic retry. Identical in-flight work is shared and cancelled after the last waiter disconnects. Only explanation text is cached, for up to five minutes and 32 entries. The local service may continue computing after its caller disconnects.

POST /api/ai/actions proposes one to four strings. The actual tool registry is frontend/src/actions.ts. Unknown, duplicate, excessive and mixed exhibition plans are rejected. Recognized requests narrow the permitted actions and require an exact ordered match. Otherwise review the proposed actions before applying. Cancel interrupts further execution and retains completed changes. Each view registers an apply method and a read-back predicate through useControl. Verification checks React state, not camera interpolation or physical display output. A plan may partially complete. The next action waits up to 120 polls at 65 ms intervals. Tool actions never contain scripts or endpoint URLs.

| View | Accepted operations |
|---|---|
| Global | Open a named module, start or stop exhibition |
| Observatory and Chronos | Focus a named body, compare Earth and Mars, select a named event |
| Genesis | Seven fixed initial states, run, pause, restore defaults, read current result. Arbitrary one-parameter changes use the separate preview form |
| Pathfinder | Start one objective, read status, block an active route or enable dust |
| Laboratory | Restore one named reference setup. Slider changes and challenges remain visitor controlled |
| Habitat | Read balances, disable research load, start costed recovery |

The deterministic fallback handles common phrases. The separate guide cannot operate tools. Single-provider mode reports a failure with no automatic model switch. The scheduled rover uses the local heuristic to bound runtime. Select Offline for no inference. The app still polls local service status. Notebook JSON stays in browser storage until exported or site data is cleared.
