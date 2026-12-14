# AION verification audit

14 December 2026 · local Windows exhibit · 1360 × 768 Chrome viewport

## 2.0 supplement

The sections below record the pre-upgrade audit on 14 December. For the current build, read the [upgrade verification and limitations](upgrade.md) and [release telemetry](release.md). The initial recommendation to hold cloud demonstrations applies to the configured gemini-3.8-flash. A different model, gemini-3.1-flash-lite, completed live requests and the rover test. AI explanations require review.

## Original decision

**Conditionally ready for an offline demonstration. Hold the live Gemini demonstration.** Run a short rehearsal on the actual projector. The laptop test used Intel graphics with Chrome in headless mode. It did not test display output, power-management settings or a complete day of operation.

The baseline was the existing production bundle with entry index-DH3TeLDz.js. The soak used a dedicated Chrome instance and a monotonic timer. Its server remained unchanged while the fixes were built in a separate directory. Controls, data and trajectories were checked independently of the original smoke test. No historical pass result counts as a new observation.

## High-priority findings and repairs

| Finding | Evidence on the original build | Repair and retest |
|---|---|---|
| Offline first navigation could remove the entire UI | With Observatory loaded, Chrome lost transport before the first Genesis visit. Dynamic import failed. Page text was empty both during the outage and three seconds after reconnection. The initial speed control remained unavailable through a 30 s wait. | The other local sections now warm after initial load and network-related import failures retry with a shared pending promise. In the repeat test the initial-speed control appeared during the outage and still worked when the network returned. A separate test aborted the first module request before caching. Its second attempt succeeded with no page error. |
| Collision measurements could end inside the body | Head-on solar fall ended 2,873.20 km inside the contact radius and 5.044 s late. A 15 km/s radial approach crossed to 0.99469 Earth radii. | Shorter substeps and first-contact bisection on the Verlet drift. Retest at the contact surface, solar timing difference +0.0222 s. The three tested Earth contacts ended at 1.00000 Earth radii. |
| The energy display failed at the escape boundary | Exact analytical escape speed produced a reported relative error of 310,288,916 after one year. Net energy here is zero to round-off. | For near-parabolic motion use absolute energy drift divided by initial kinetic plus absolute potential energy, with a different label. The same run measured 3.845 × 10⁻⁹ on that scale. Bound versus unbound uses the invariant initial energy sign with round-off tolerance. |
| Encounter distance and display could be misleading | Closest approach was sampled at display cadence. The original 30-radius cutoff exceeded the viewport at 11.5 radii vertically. A fast flyby could disappear before the run ended. | Track minimum separation at integration substeps. Expand the viewport uniformly as the path grows, label the 5-radius reference and disclose the enlarged dot. The 500 s output-cadence regression checks a 1.54867-radius pass. |

Additional corrections align the outer-planet gravity convention, refine reference temperatures, and keep one lunar hemisphere oriented toward Earth. The command text field is locked during interpretation so a delayed answer cannot appear under a different instruction. Gravity interpretation now receives the selected body explicitly. These are corrections to existing behavior. No new exhibit section or visual redesign was added.

## Live AI and fault isolation

The default model is gemini-3.8-flash. Google's [model card](https://ai.google.dev/gemini-api/docs/models/gemini-3.8-flash) listed it as stable with structured outputs. AION's health check only detects configuration. It cannot establish account access, available quota or answer quality.

**Authenticated follow-up.** After local key setup, metadata for gemini-3.8-flash supported generateContent. Real generation returned 504 DEADLINE_EXCEEDED at 11.02, 29.47 and 64.45 s. An isolated gemini-3.1-flash-lite request correctly attributed Venus’s heat to greenhouse warming in 3.05 s. Its browser follow-up returned 503 under the original short deadline. No successful live mission, command or replan on this build. Keep local mode for the exhibit. See the upgrade supplement for later tests.

The unauthenticated metadata request returned HTTP 403. Using an explicitly invalid audit credential, the installed Google SDK made real metadata and generation requests, both returning HTTP 400 INVALID_ARGUMENT. In a separate browser run with the invalid credential, the two contextual guide submissions, command preview and rover plan all returned 503 through FastAPI. The UI showed unavailability, left the stellar mass at 1 M☉ and logged local planner recovery. There was no generated explanation or pretend AI success. No credentials are in the audit logs.

The invalid-key mission blocked cell 342. The rover chose a revised path, visited 44 one-metre edges, collected two samples, reached base and had 50% remaining. Battery reconciles as 100 − 44 − 2 × 3. The visible badge read Local Heuristic. A second interrupted-transport run returned to base and health responded again after reconnection.

The planner only chooses a reachable target or a return to base. A* and the simulator own the path, position, samples, elapsed steps and power. Tests injected a valid action selecting target 3, unsupported tools, repeated samples, invalid types, extra state fields and a stale decision after a disturbance. This tests the decision boundary and recovery independently of Google. Synthetic test inputs do not constitute live Gemini behavior. The report itself is calculated. Geological readings and site values are fixed scenario data, with seed-dependent terrain and obstacles. There is no language model making low-level steering decisions.

## Numerical verification

All comparisons used the implemented SI constants, independent formulas for circular speed, period, opposite apsis, eccentricity, radial fall and hyperbolic periapsis, and the actual engine for propagation. The audit runner is [numerics.ts](../frontend/audit/numerics.ts). One AU is 149597870700 m. For a tangential start at radius r, v_c = √(μ/r), a = r/(2 − (v/v_c)²), e = |1 − (v/v_c)²|. The other apsis is 2a − r. Energy drift is max |E − E₀| / |E₀| sampled 1,000 times per orbit in this table.

| Start speed / v_c | Periods | Expected opposite apsis, AU | Measured, AU | Max drift before | Max drift after |
|---:|---:|---:|---:|---:|---:|
| 1 | 10 | 1 | 1.0000004793 | 3.650e−11 | 2.313e−13 |
| 0.76 | 1 | 0.406074241 | 0.406074346 | 5.647e−6 | 3.792e−7 |
| 1.2 | 1 | 2.571428571 | 2.571430217 | 6.232e−6 | 4.196e−7 |
| 0.25 | 1 | 0.032258065 | 0.032258060 | 1.591e−4 | 1.028e−5 |

The circular period was 365.25083 days. Position closure after ten periods improved from 0.0002530 to 0.0000201 AU. This is a phase error even when energy drift is small. The 0.76 case has analytical eccentricity 0.4224. Separate tests checked √2 v_c, values to either side, and 1.5 v_c. The solver is a teaching approximation. A near-radial fall has much larger numerical error than the circular case. With contact at 702,711 km from the stellar center, the analytical time was 5,577,897.5519 s and the corrected numerical time was 5,577,897.5741 s. Relative energy drift there was 3.13e−4.

### Constant gravity

Starting 40 m high with upward speed 8 m/s, the audit checked time and terminal speed from v² = v₀² + 2gh and peak height at v₀/g. A separate UI run used 100 m and 20 m/s across the same five bodies.

| Body | g, m/s² | Flight time, s | Peak, m | Contact vertical speed, m/s |
|---|---:|---:|---:|---:|
| Earth | 9.81 | 3.7853 | 43.262 | −29.134 |
| Moon | 1.62 | 13.5272 | 59.753 | −13.914 |
| Mars | 3.71 | 7.2762 | 48.625 | −18.995 |
| Venus | 8.87 | 4.0376 | 43.608 | −27.814 |
| Jupiter | 24.79 | 2.1479 | 41.291 | −45.246 |

These are constant-field, no-drag examples. The graph’s horizontal coordinate is normalized time. Jupiter has no solid reference surface.

### Earth encounters

Seven cases started at x = −10 Earth radii. Analytical periapsis uses angular momentum h and eccentricity e, r_p = h² / [μ(1+e)]. For impacts, the unimpeded conic would pass through Earth. The integrator must stop at the surface. All seven classifications agreed.

| Offset, Earth radii | Speed, km/s | Angle | Expected | Observed minimum, Earth radii |
|---:|---:|---:|---|---:|
| 0 | 5 | 0° | Contact | 1.000000 |
| 3 | 5 | 0° | Flyby at 1.548672 | 1.548673 |
| 5 | 3 | 0° | Bound at 1.858641 | 1.858642 |
| 7 | 8 | −20° | Flyby at 2.472913 | 2.472915 |
| 4 | 6 | −20° | Contact | 1.000000 |
| 0 | 15 | 0° | Contact | 1.000000 |
| 7 | 15 | 0° | Flyby at 6.879705 | 6.879712 |

No impact damage, real threat, additional gravitational bodies or atmospheric effects are inferred.

## Science and sources

All ten body profile destinations and the 12 timeline destinations resolved through the research browser. Profile buttons lead to institutional pages. These are broad references and do not document every value individually. See [scientific sources](scientific-sources.md) for the original links and modeling assumptions.

* Reviewed diameter, mass, gravity, temperature, heliocentric distance, rotation and revolution against the [NASA comparative table](https://nssdc.gsfc.nasa.gov/planetary/factsheet/), [Sun](https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html), [Moon](https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html) and [JPL physical parameters](https://ssd.jpl.nasa.gov/planets/phys_par.html). Checked G and AU against [JPL constants](https://ssd.jpl.nasa.gov/astro_par.html). Values are rounded. Moon distance is heliocentric and the displayed lunar period is geocentric. Planetary orbital periods are approximate sidereal periods. The NASA comparison table also uses tropical periods, so small differences are expected. The Sun's displayed diameter is approximate. The solar equator rotates faster than the poles.
* For the giant planets the previous table mixed Uranus's effective equatorial acceleration with gravitational GM/R² for the others. With equatorial radii at 1 bar, GM/R² gives 24.79, 10.44, 8.87 and 11.15 m/s² respectively. Effective acceleration can differ due to rotation and oblateness. Replaced Uranus's 8.69 and clarified the convention. One-bar temperatures now use [Jupiter](https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupiterfact.html) −108 °C, [Saturn](https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturnfact.html) −139 °C, [Uranus](https://nssdc.gsfc.nasa.gov/planetary/factsheet/uranusfact.html) −197 °C and [Neptune](https://nssdc.gsfc.nasa.gov/planetary/factsheet/neptunefact.html) −201 °C. Individual moon examples are selective, not exhaustive counts.
* Reviewed early expansion at about 13.8 billion years, the protoplanetary disk at 4.6 billion, Earth near 4.54 billion and the hypothesized lunar impact near 4.5 billion against [NASA](https://science.nasa.gov/universe/overview/), [solar system formation](https://science.nasa.gov/solar-system/solar-system-facts/), [USGS dating](https://www.usgs.gov/observatories/yvo/news/when-earths-history-did-yellowstones-volcanism-begin-lets-look-calendar-find) and [lunar formation](https://science.nasa.gov/moon/formation/). The particle illustration is schematic. It does not establish an expansion center.
* The microbial record at least 3.5 billion years ago is evidence of ancient life, not its origin date. The Great Oxidation Event near 2.4 billion years ago is a transition. Snowball Earth around 720 million years ago is a rounded onset of extensive glaciation. The end-Permian extinction near 252 million years ago precedes the Pangaea snapshot around 250 million years ago. That snapshot is not the date when Pangaea first formed. The [Chicxulub event](https://www.nhm.ac.uk/discover/dinosaur-extinction.html) near 66 million years and present day are followed by the Sun's [approximate red giant timescale](https://science.nasa.gov/universe/stars/types/) of five billion years. No major chronological reversal was found.
* Ten past views carry Reconstruction, the present carries Modern illustration and the future carries Scientific projection. All were checked through the UI. The coastlines, ancient surfaces, collision sequences and red-giant growth are artistic. The time axis uses equal event spacing. Observatory distances and sizes are explicitly compressed. Displayed rotation rates, phase angles, illumination and orbits are illustrative, not sky positions for a real date. Pathfinder labels its terrain Simulated geology and includes a synthetic-data caveat in the report.

## Functional coverage

The [control driver](../frontend/audit/controls.mjs) used actual Chrome clicks, drags, wheel input and form changes against the original production app. Its [event log](audit/controls.jsonl) records tested states. Tests exercised each class of visible control in the desktop views. Coverage is not an exhaustive cross-product of all parameter values, body choices and viewport sizes.

| Area | Observed behavior |
|---|---|
| Navigation and settings | Selected each top-level view and started Exhibition from each. Tested Exit, Escape, manual resume, idle resume and fullscreen buttons. Changed all three quality values and all four inactivity values, then checked saved preferences after reload. Measured canvas widths of 680, 1360 and 1360 pixels at Low, High and Balanced in the tested configuration. High and Balanced can coincide on a 1× display. |
| Observatory | With motion paused, Earth label coordinates changed from (481, 415) to (470, 439) on drag, (459, 439) on zoom and (509, 454) on pan. Reset returned to (481, 415). The orbit toggle reduced measured draw calls from 166 to 150. Verified label removal and restoration, pause, acceleration, slower, resume, ten menu choices, direct Sun hit, Earth label click, Next body, reset, close, nine data rows per record and destination URLs. |
| Chronos | Previous and Next, all 12 slider indices, direct menu choice, speed cycle, play, pause, Present, synchronized labels and fullscreen. |
| Genesis | All three experiments, all nine numeric sliders, five gravity choices, four playback speeds, pause, play, restart, completed-run replay, fullscreen, flyby and impact. Each orbit parameter changed computed energy. AI success controls require a valid credential. |
| Pathfinder | Five objectives, marker priority, start, pause and resume, 1×/2×/4× speed, map and follow view, obstacle and dust, fullscreen, sample and route disclosure controls and New terrain. The paused telemetry remained identical across 2.2 seconds. The combined-disturbance run ended at base with 42 m, two samples, 26.8% battery and 520 simulated seconds. The visited list contained 43 cells including the start. |
| Exhibition | Verified scripted module progression and automatic return via separate instrumented and interaction runs. Report text comes from mission state. A fixed seed, selected destinations, timing, obstacle trigger and prescribed 29.78 → 23 km/s change are demonstration inputs. Numerical outputs and routes are recomputed. |

No inert placeholder was identified among the exercised controls. The guide is absent when unconfigured. Source links require an external network connection. Their destinations were reviewed via web access, not by testing every new-tab interaction. Fullscreen results are from headless Chrome's Fullscreen API, not a physical projector.

### Independent mission accounting and resets

Five objectives × 100 seeds produced 500 completions, a maximum of 56 steps, minimum 47% final battery and zero discrepancies in distance, battery, visited sequence or observation mapping. Independent breadth-first search agreed with all 600 base-to-target route lengths. On 100 separate seeds the first traversable route was obstructed, replanned without the blocked tile and then exposed to dust. All 100 returned to base. These are deterministic scenario results and do not measure Gemini success.

The browser reset the terrain 40 times, including eight resets of active missions. No previous distance, sample or elapsed state remained. At 0, 10, 20, 30 and 40 resets, forced-collection JS heaps were 12,536,112, 12,426,120, 12,508,000, 12,543,008 and 12,574,824 bytes. DOM counts stayed at 232 nodes and 220 listeners. One live context remained. The net heap difference was +38,712 bytes, about 0.31%. This is a bounded observation and cannot exclude slower leaks.

## Exhibition performance

**30 minutes 14.32 seconds continuously in fullscreen exhibition** from 11:14:32 to 11:44:46 IST on 14 December. Chrome 158.0.8127.108 ran at 1360 × 768 with Balanced settings on the Core i7-12650H (16 logical processors). The WebGL renderer identified Intel UHD via ANGLE Direct3D 11. The system also has an RTX 3050. Its presence does not establish that Chrome rendered on that GPU.

The original production build completed 15 Pathfinder-to-Observatory returns. There were 338 measurement intervals, 31 successful health responses, no reported page exceptions, failed requests, HTTP errors, fallback screens, fullscreen gaps or tour exits. The automation waited without clicking or injecting input inside this session. Separate test sessions and build jobs ran on the same laptop during parts of the run, so this is an in-use measurement. It is not a controlled hardware benchmark.

| Metric | Observed |
|---|---|
| Chrome CPU | 8.92% time-weighted mean, 13.25% p95, 16.10% maximum interval average, normalized to total logical CPU capacity |
| Chrome working set | 113 samples, 715 MiB median, 1,158 MiB peak. First and last five-minute medians were 790 and 689 MiB. |
| JS heap | 17.40 MiB median, 43.12 MiB maximum sampled. First and last five-minute medians were 13.27 and 17.98 MiB. |
| Rendering cadence | 218,783 animation callbacks. 0.41% of callback gaps exceeded 50 ms. Longest gap 2.138 s. Seventeen intervals contained a gap over one second and 38 contained one over 500 ms. |
| Lifecycle | 49 WebGL contexts created and 48 loss events before browser close, with one in use at the end. No sample exceeded one live context or canvas, two outstanding animation callbacks, two intervals or two timeouts. Peak active resource counts included 351 buffers and 15 textures. |

| View | Same-view intervals | p05 / median WebGL clears per second | Median CPU |
|---|---:|---:|---:|
| Observatory | 76 | 65.05 / 121.80 | 10.02% |
| Chronos | 104 | 110.68 / 141.31 | 8.96% |
| Genesis | 56 | SVG, 139.73 median browser callbacks/s | 5.08% |
| Pathfinder | 38 | 41.33 / 91.88 | 12.04% |

The [sampler](../frontend/audit/soak.mjs) measured animation callbacks, WebGL clears, object creations and deletions, context loss and outstanding timer handles. WebGL clears measure render submissions, not delivered display frames. Genesis separately gates SVG updates to intervals over 32 ms. The callback count does not imply that many simulation steps. The table excludes windows where the active view or context changed between samples. Sampling targeted five seconds and the longest interval was 14.00 s. CPU came from Chrome process-time deltas, which can miss short-lived processes. Working set sums Windows process working sets and may count shared pages multiple times. JS heap is sampled without forcing collection during the soak. Neither heap snapshots nor context counts measure physical GPU memory.

### Resource diagnosis and fixes

The soak's stable context count hid a separate retention issue. Forced collection after ten rapid module cycles showed **215 → 275 DOM nodes, 212 → 230 listeners**. Disposing cached textures lowered the ending counts to 248 and 221. Weak references then showed four prior Observatory canvases still reachable after four visits. Three.js shares the solar sprite geometry across renderers. Disposing that geometry on exit as well as the texture reduced the result to one most-recent canvas, which disappeared when the next module was tested. No prior Observatory canvases remained after the Chronos test.

After both fixes, nodes and listeners held at **218 and 211** at cycles 2, 4, 6, 8 and 10. The post-collection heap increased from 11.23 MB at cycle 2 to 12.33 MB at cycle 10. These measurements support the specific canvas correction, not a blanket claim of zero memory growth. The long baseline preceded these changes. The corrected build received focused regression tests and a separate exhibition replay.

### Transition latency

The longest original gaps clustered around the return from Mars to the planet view. In seven [direct transitions](audit/transitions.json) after the memory fixes, every maximum frame gap exceeded one second. The median of those maxima was 1,770.6 ms and the largest was 2,083.1 ms. These are visibly disruptive stalls.

The revised Observatory asynchronously decodes the same local source maps at 512, 1,024 or 2,048 pixels wide according to rendering quality, caching the resulting pixels. It releases renderer-specific textures on exit. No source files were replaced. With Balanced settings and [seven repeat transitions](audit/optimized.json), the median maximum gap fell to **583.4 ms**, a reduction of approximately 67%. The largest was 694.3 ms. Median time from the start of the click procedure until a planet label was visible fell from 2,038.7 to 890.9 ms. The overview and Earth close-up were inspected. The pause remains perceptible and Balanced shows less surface detail than High. Other local workloads varied, so the measured change is specific to these runs.

After the decode change, the [additional switching run](audit/optimized-retest.jsonl) held at 207 nodes and 211 listeners from cycle two to ten, with post-collection heap moving from 11.22 to 12.33 MB. All [three quality settings](audit/quality.json) displayed all nine overview labels, with measured canvas widths of 1,020, 1,360 and 1,360 px at Low, High and Balanced. Adaptive rendering can reduce the instantaneous width. Returning to Observatory offline worked. See the [overview](audit/optimized-overview.jpg), [Earth detail](audit/optimized-earth.jpg) and [outbound flyby](audit/flyby-fixed.jpg).

The 30-minute evidence is for the baseline. Shorter corrected-build checks cannot certify a full day or establish the exact frame rates of the final build. The 30 Earth-radius cutoff is evaluated per display update. In the final fast-flyby UI test, the last reading was 30.31 Earth radii, with the dot visible. The cutoff is a display boundary, distinct from first-contact detection.

Evidence includes the [raw timing log](audit/baseline.jsonl), [interval summary](audit/baseline-summary.json), [original numerical results](audit/before.json), [revised results](audit/after.json), [original cold failure](audit/cold-before.jsonl), [recovery check](audit/local.jsonl), [invalid-key run](audit/invalid.jsonl), [initial switching test](audit/before-cleanup.jsonl), [isolated canvas check](audit/retention.jsonl), [repeated isolated check](audit/final-retention.jsonl) and [final regression run](audit/retest.jsonl).

## Reproduction and limits

The audit uses the installed Chrome channel and the project test dependencies. Run from the repository root on the Windows setup described in [README](../README.md). The baseline server must be available on port 8000. Use a key-free configuration for deterministic checks.

```powershell
.\.venv\Scripts\python.exe -m pytest backend -q
Set-Location frontend
npm.cmd run lint
npm.cmd test
npm.cmd run build
.\node_modules\.bin\tsx.cmd audit/numerics.ts after
node audit/controls.mjs controls
node audit/soak.mjs baseline 1810
node audit/summarize.mjs baseline
npm.cmd run build -- --outDir ../.check/audit/production
node audit/ai.mjs local
node audit/ai.mjs invalid
node audit/retest.mjs
node audit/retention.mjs final-retention
node audit/compare.mjs transitions optimized
node audit/compare.mjs quality
```

The local and invalid-key tests isolate the backend on separate loopback ports. The invalid-key test contacts Google using a deliberately rejected test credential. To repeat with a real key, configure the project root .env locally, run the SDK probe from the repository root with `.\.venv\Scripts\python.exe -m backend.tests.probe_gemini`, then run `node audit/ai.mjs live` from frontend. These calls can incur charges. Review the actual replies and selected tools in the resulting local log before approving an AI demonstration. Do not publish keys, user data or private prompts.

Audit build index-Cu9dnVTB.js passed 18 TypeScript tests, 6 Python tests, lint and production build. Two dependency deprecations and a 1.27 MB JavaScript chunk warning remain. The full 30-minute run applies only to the original build.


