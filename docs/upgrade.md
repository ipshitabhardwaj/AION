# AION 2.0 exhibition handoff

14 December 2026 · Windows · local FastAPI and Chrome

**Recommended setup** — Use Balanced, Offline scientific mode and Exhibition for unsupervised visitors. For interactive sessions, start Ollama before AION and test the exact model with the sparkle button. Keep a human presenter for free-text science. The configured Gemini model missed deadlines. The successful cloud demo used a temporary Flash-Lite process override. The running production process also uses that override. On restart use the commands in [the release report](release.md).

[Windows startup and Ollama](../README.md) · [Operator guide](exhibition-guide.md) · [Technical audit](verification-audit.md) · [Contracts](architecture.md) · [Scientific assumptions](scientific-sources.md) · [Credits](asset-licenses.md)

## Delivered scope

| Area | Working implementation | Remaining scope |
|---|---|---|
| Providers | Automatic, Gemini, Ollama and Offline, latency probe, installed tag selection, single-flight calls, cooldown and deterministic recovery | Inference service must already exist. No bundled weights, no guaranteed latency or automatic download |
| AION Intelligence | Context, validated ordered actions, cancellation, recent summaries and read-back. Try “Show Saturn then open Mars”, “Double solar mass”, “Go to present day” or “Start rover mission” | Unknown phrases need plan review. General numeric parameter interpretation stays in Genesis. Status verifies app state, not camera settling. No undo across modules |
| Pathfinder | Instrument details, rotating wheel markers, mast, overhead and follow views, map from grid, route energy, sample labels, account totals and notebook | No free camera, articulated suspension, high-detail soil or arm animation beyond the collection cue. Physical results remain synthetic |
| Chronos | Camera approach, particle compression, impact and debris effects, limb tints, timeline markers, short explanations | No sourced paleomap or evolving climate model. Conceptual geography, illustrative timing |
| Genesis | Seven runnable presets, shared-scale reference traces and signed velocity differences using the existing numerical engine | No separate advanced view, time-series chart suite or complete vector overlays |
| Laboratory | Exoplanet screen, travel and stationary black-hole clocks. Start challenge resets inputs. Change sliders until the numerical condition displays Solved | No real catalogue, batch search, lensing calculation or challenge modules outside the lab |
| Observatory | Linear diameter comparison, second fact panel, selected feature notes, four-stop offline solar tour. AI can propose up to four stops | No geographic pin placement, photographic panorama gallery or new planet maps. Comparison is manual for arbitrary pairs |
| Habitat | Hourly four-person budget, six disturbances, research load switch, repair, pause, step and faster playback. Agent can inspect, prioritize and initiate recovery | No autonomous comparative trials, schedules, dynamic crew or validated life-support model |
| Notebook | Browser snapshots and JSON export from Genesis, Laboratory, Habitat and completed rover reports | No accounts, AI answer history or automatic deletion between visitors. Avoid personal information |
| Exhibition | Original modules plus exoplanet, travel clocks and habitat recovery. Visitor hold, idle return, fullscreen and exit | Fixed schedule. No AI narration, custom sequencing, audio, microphone, Hindi mode, deep-space gallery, OpenVINO or multimodal additions |

## Live evidence

These tests used synthetic prompts. The API key never entered the frontend. Server configuration and a successful inference are distinct.

* The adapter probes used real providers and no model downloads. [Phi-4 Mini](audit/live-local.txt) took 38.91 s for the initial Venus answer, 7.86 s for stellar mass, 6.47 s for Saturn and 7.78 s for a two-choice water target. Its explanation described the strong CO₂ greenhouse effect but loosely described solar radiation. [Flash-Lite](audit/live-upgrade.txt) took 6.36, 6.95, 1.09 and 1.47 s respectively. Both returned mass 2, Saturn and target 2 in these isolated cases. This alone does not prove autonomous control.
* [Flash-Lite browser decisions](audit/flash-lite-mission.jsonl) on Bzpuk9g3 selected target IDs 3, 3, 3 and 1 in 9.641, 19.281, 15.750 and 6.344 s from changing observations. The rockfall added cell 348 to the walls. The next destination remained Clay ridge. A* recomputed the grid path and the recorded route avoided 348. A salt scan triggered another decision. The rover then reached Delta beds and returned to 388, 44 m, two samples, 50% battery and 540 simulated seconds. This differs from the offline run which selected Delta beds first. A model supplied the destination and the local engine controlled movement, safety and analysis. A transport interruption recovered locally and the restored health request passed.
* [Final browser guides](audit/flash-lite-guides.jsonl) show a Venus answer in 9.703 s and Snowball Earth in 6.062 s. The latter addressed low-latitude deposits and uncertainty about open water. An earlier browser attempt timed out on the second guide, so the retest submitted with Enter. A stellar-mass preview left the slider unchanged until Apply, then produced 2 M☉ and an elliptical orbit. A 30% speed reduction returned 20.846 km/s, quantized to 20.85. The orbital answer quoted 0.978 AU, 31.08 km/s and eccentricity 0.5002 correctly. It wrongly described gravitational potential energy as increasing and suggested possible decay in a conservative model. Backend instructions now address the sign and the absence of dissipation. In the [same snapshot retest](audit/revised-guide.txt), gemini-3.8-flash timed out once more. Flash-Lite returned the correct sign and explained the snapshot limitation in 6.969 s. Free text can still be wrong.
* [First local browser attempt](audit/local-render.txt) showed a genuine failure. For “Take me to Saturn” the local model returned valid actions ending at the Sun. The old validator accepted them. The new parser constrains recognized requests and rejects any different action list. Unrecognized requests need explicit review. [Repeat](audit/local-repeat.txt) selected Saturn on B5XYPA7f with a 9.281 s model request. During the repeat Chrome recorded 382 rAF callbacks over 9.954 s (38.4/s), worst gap 243.4 ms. The first attempt recorded 1,698 over 33.976 s (50.0/s), worst gap 277.9 ms. These are short, uncontrolled samples with the Observatory open. The second request already had its candidate actions narrowed. No inference-only CPU, accelerator or memory attribution is claimed.

## Regression evidence

Before changes the 18 TypeScript and six Python tests passed again. The 80-file ZIP at .check/pre-upgrade.zip passed CRC checks and excludes .env and generated directories. Restore in a separate directory and follow the installation steps. Preserve the local environment separately.

The upgraded test suite includes 23 TypeScript and 12 Python tests. Python provider routing tests use doubles for quota, timeout, fallback and malformed results. No deliberate live quota exhaustion. The [Chrome regression log](audit/upgrade.jsonl) covers commands, visits, scenario controls and actual exports. [Reference traces](audit/comparison.jpg), [mast](audit/mast.jpg), [map](audit/rover.jpg), [flux](audit/lab0.jpg), [clocks](audit/lab2.jpg) and [habitat](audit/habitat.jpg) are local browser captures.

The offline mission reached base after 42 m with two samples and 52% left. Each of three lab challenges was solved through the UI. The downloaded JSON recorded 60 + 8 − 24 = 44 kWh after an eight-hour storm recovery, with 8 kg oxygen, 19.04 L water and 22.88 kg food. The simulation tests checked energy balance at each step across all six disturbances. These cases do not validate an actual habitat.

## Additional controls and fault tests

[Full original-control replay](audit/upgraded-controls.jsonl) passed camera, Chronos, Genesis, 40 mission resets and exhibition interactions. New landmark links and the notebook broke two test selectors. After targeting the specific NASA Science link and route details, [the repeat](audit/upgraded-repeat.jsonl) passed all ten body selections and a mission including dust and rockfall. That mission covered 42 m with two samples and 26.8% left. With the corrected selectors the quality check still failed after camera use. The canvas stayed at width 1,360 on all three settings, although an isolated check with a fresh canvas worked. Recreating the GL surface on explicit quality changes refreshes the reference pixel ratio and antialiasing. This resets the 3D camera, not simulation parameters. The [release check](audit/candidate-controls.jsonl) measured 1,020 / 1,360 / 1,360 for Low / High / Balanced on a 1× display after camera use. The high texture setting still differs from Balanced.

The reset series used forced garbage collection and measured 10,314,284 bytes before the first reset and 11,763,300 after 40. Growth between 30 and 40 was 45,084 bytes. Nodes went from 289 to 286 and listeners from 210 to 208. No stale travel, samples or elapsed time were seen. This is not evidence of zero retained memory.

The [intercepted browser suite](audit/mocked-browser.jsonl) used HTTP test doubles. It cancelled a delayed command, blocked a wrong planet, discarded and approved a review, paused a failed explicit planner at zero metres, switched a pending plan to Offline and ignored a stale destination, and then used a mocked cloud destination. This verifies state handling only. The same suite exercised both bounds on all 12 laboratory sliders and recovered all six habitat faults with timed playback. No live quota was deliberately exhausted. No physical projector, microphone, other local model or exhaustive combination of controls was tested.

See [release timing and resource use](release.md) for the two long runs and comparison.

## Poster copy

**AION — Explore the universe. Travel through time. Experiment with science.**

Change the Sun’s mass, compare clocks near a black hole and watch a rover reroute across simulated Mars. AION combines local physics, interactive 3D worlds and optional AI planning. Visitors can see the measurements behind each experiment and take home their results.
