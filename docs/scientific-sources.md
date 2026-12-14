# Scientific notes

## Observatory

The [NASA metric fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) provides comparative equatorial diameters, masses, orbital properties and approximate temperatures. See [NASA’s planet profiles](https://science.nasa.gov/solar-system/planets/), [Sun](https://science.nasa.gov/sun/facts/) and [Moon](https://science.nasa.gov/moon/facts/) for context and individual profile links in the exhibit. Moon lists give examples for the outer planets. Gravity uses rounded nominal values, approximately GM/R² for the giants at a reference pressure radius, excluding rotational corrections. These values can differ from effective equatorial gravity in comparative tables. The Moon's period refers to Earth. Solar rotation varies by latitude.

Positions are staged for visibility. Orbital animation uses circular paths and approximate period ratios. Rotation is illustrative. Lighting, system orientation, companion scale, and body separations are artistic. The transport multiplies animation speed and does not specify a physical epoch.

## Chronos

Each event includes a direct source in [history.ts](../frontend/src/history.ts). Spacing is ordinal. No image is a quantitative reconstruction. In particular Pangaea is a diagram of joined land, not a paleo-coastline map. Impact illustrations do not resolve ejecta or subsequent evolution.

- [NASA on cosmic expansion](https://science.nasa.gov/universe/overview/), [solar system formation](https://science.nasa.gov/solar-system/solar-system-facts/) and [stellar evolution](https://science.nasa.gov/universe/stars/types/)
- [USGS on Earth’s age](https://www.usgs.gov/observatories/yvo/news/when-earths-history-did-yellowstones-volcanism-begin-lets-look-calendar-find), [NASA on lunar origin](https://science.nasa.gov/moon/formation/) and [modern Earth](https://science.nasa.gov/earth/facts/)
- [UNSW on early life](https://www.unsw.edu.au/newsroom/news/2019/09/earliest-signs-of-life--scientists-find-microbial-remains-in-anc), [NASA on atmospheric oxygen](https://science.nasa.gov/blogs/science-news/2026/12/02/signs-of-earths-oxygen-history-in-proteins/), [USGS on glaciation](https://www.usgs.gov/publications/geologic-evidence-icehouse-earth-sturtian-global-glaciation)
- [Natural History Museum on mass extinctions](https://www.nhm.ac.uk/discover/what-is-mass-extinction-and-are-we-facing-a-sixth-one.html), [USGS on Pangaea](https://www.usgs.gov/faqs/what-was-pangea)

## Genesis

All integration uses metres, kilograms and seconds. G = 6.6743 × 10⁻¹¹ m³ kg⁻¹ s⁻². An AU is 149597870700 m. Relative acceleration is −G(M+m)r/|r|³. The integrator applies a half velocity kick, position drift, then the second kick with updated acceleration. The substep is limited by local dynamical and crossing times. Variable stepping trades exact symplecticity for close-approach resolution.

Relative energy uses reduced mass for kinetic energy and −GMm/r for potential. The usual drift is |E−E₀| / |E₀|. If |E₀| is less than 10⁻⁵ of the initial kinetic plus absolute potential energy, the display uses that sum as its denominator and labels the change. Bound eccentricity below 0.01 is treated as nearly circular. Escape is classified from the conserved initial energy with a relative round-off tolerance of 10⁻¹². An unbound approaching trajectory may still hit. Collision takes precedence at the first integrated contact. The star and planet radii use heuristic powers of solar and Earth mass (0.8 and 0.3 respectively). Asteroids use a test mass of 10⁹ kg and negligible radius. The model omits additional bodies, radiation, drag and relativistic effects. The reference circle is a distance guide. The view expands to retain a departing object. Display cutoffs are checked at frame boundaries and can be crossed slightly before playback stops.

The constant-gravity trajectory uses h + vt − gt²/2 with positive upward speed. Only the vertical component is simulated. Reference heights for Jupiter are hypothetical. Physics tests impose relative energy error below 10⁻⁸ for a near-circular five-year run and 10⁻⁴ for the tested eccentric case. These are regression checks on specific inputs.

## Pathfinder

All targets, mineral readings, battery usage and positions are synthetic. The exhibit makes no discovery claims and does not predict the performance of a real rover.

## AION 2.0 experiments

The exoplanet model in frontend/src/labs.ts uses SI gravity, mass, mean Earth radius and AU from physics.ts, [IAU nominal solar luminosity](https://arxiv.org/abs/1510.07674) of 3.828 × 10²⁶ W and [NIST Stefan–Boltzmann constant](https://physics.nist.gov/cgi-bin/cuu/Value?sigma) of 5.670374419 × 10⁻⁸ W m⁻² K⁻⁴. Divide luminosity by 4πa² for incident irradiance and multiply by (1 − albedo)/4 for absorbed flux averaged over the sphere. Divide by σ and take the fourth root for equilibrium K. Add the chosen warming offset separately. Density uses spherical volume, gravity uses GM/R² and orbital period uses both masses in Kepler’s third law. Flux relative to Earth is L/a² in solar and AU units. Teal shows only the 0.7–1.4 flux range. The optional classroom target also requires 273–310 K with offset and 5–20 m/s². These teaching bands have no statistical interpretation. No cloud, atmospheric escape, chemistry, stellar evolution or biology is modeled.

At constant velocity, proper time equals Earth time multiplied by √(1 − β²), where β = v/c. The Lorentz factor is the reciprocal. The nonrotating black hole uses rₛ = 2GM/c², c = 299792458 m/s. Multiply distant time by √(1 − rₛ/r) only for a stationary observer at r > rₛ. See [Schwarzschild geometry](https://jila.colorado.edu/~ajsh/courses/bh/schwp.html) and [MIT relativity lectures](https://web.mit.edu/sahughes/www/8.962/SP2020/lecture_guide.pdf). No acceleration phase, free fall or lensing calculation. Clock divisions represent years on a compressed replay. Diagrams are illustrative.

Genesis gold uses default initial conditions for the selected orbit or encounter. For gravity it uses the same launch on Earth. Both simulations receive the same time increments until the modified run ends. A stopped reference holds its last state. The displayed speed difference uses rounded readouts. Planet comparison circles use linear tabulated diameter. Feature notes are qualitative and refer to NASA body pages, including [Mars](https://science.nasa.gov/mars/facts/) and [the Moon](https://science.nasa.gov/moon/facts/). The Chronos impact flash and supercontinent are artistic.

Habitat constants are invented classroom assumptions. A one-hour step uses 6 kW average generation, 1 during dust, 2 essential load, 3 research, 3 surge or 4 rescue, 1 during recovery. Storage starts at 60 kWh with 80 capacity, damaged capacity 30. Excess enters the spill counter. Repairs last four hours, storm mitigation eight. For four crew each consumes 0.04 kg oxygen, 0.15 L water before 80% recovery and 0.035 kg food hourly. Powered production adds 0.16 kg oxygen per hour unless broken. Water recycling requires power and a functioning recycler. Power shortfall or depleted supplies ends the trial, otherwise it ends at hour 72. This simplified single-disturbance model omits physical couplings and cannot size actual life support.
