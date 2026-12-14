# Running the exhibit

1. Plug the laptop into power and check display scaling. Use Chrome or Edge with WebGL 2 enabled. Check that the exhibition screen is the active browser window.
2. For a live cloud demonstration use [the Flash-Lite launch commands](release.md). For offline operation, from the AION folder run `.\.venv\Scripts\python.exe backend\app\main.py` if the local server is stopped. Open [the exhibit](http://127.0.0.1:8000).
3. Check **Settings**. Select Offline scientific mode for unattended use. The sparkle icon opens AION Intelligence. Use Test connection before a supervised live session. Balanced is the default. Use Low if interaction feels sluggish. Quality caps the pixel ratio. Select the visitor inactivity interval, from 10 to 120 seconds.
4. Select **Exhibition**. If fullscreen is unavailable, maximize the window. The exhibit cycles from the wide view through Earth, Mars and Saturn, five Chronos events, two initial velocities and a new Mars mission. Watch for a route change after a rockfall, then the report, flux screen, travel clocks and 72-hour habitat recovery. The same terrain seed supports comparison between loops.
5. A click, wheel input or keypress pauses tour progression. Visitors can explore the modules. **Resume exhibition** or inactivity restarts the current segment. Escape or **Exit exhibition** returns to manual operation. Refresh for a clean reset.

## Three-minute presenter sequence

| Time | Action | Point to make |
|---|---|---|
| 0–40 s | Drag the Observatory, select Earth and then use Close and Select body to see Saturn. | Sizes and paths are compressed. Earth’s moon and Saturn’s rings illustrate very different orbiting material. |
| 40–70 s | Open Chronos. Choose Snowball Earth, then Present. | Glacial deposits provide evidence. The extent of ancient open water remains uncertain. |
| 70–110 s | In Genesis, show the initial orbit and change initial speed to about 23 km/s. | Watch the path and eccentricity change. The total energy and its numerical drift are calculated. |
| 110–165 s | Open Pathfinder, start Trace ancient water, add an obstacle once a cyan route appears and increase speed to 4×. Toggle Map view. | Name the actual planner mode. Point out the changed route, battery cost, simulated samples and return. Show the report if the mission has ended. |
| 165–180 s | Select Exhibition and leave the controls alone. | The tour can run unattended. |

For a predictable timed presentation use local mode. If Gemini is enabled, verify responses ahead of time, allow extra latency and avoid entering private information. A configured key does not guarantee service. The rover falls back to local planning on errors. If WebGL cannot initialize, check browser graphics settings, close other heavy tabs and relaunch. The numerical lab and local text controls remain independent of WebGL.

## Five-minute technical walkthrough

| Time | Demonstration |
|---|---|
| 0–45 s | Show Settings and the catalog. Explain that a catalog entry does not verify inference. Use Offline for a reliable timed demo, or test Ollama before the session. In the sparkle console enter “Show Saturn then open Mars”. The log follows confirmed visitor actions. Close the console. |
| 45–90 s | Select a comparison body on Mars. Show the linear circles and independent facts. In Chronos, choose A Moon is born. Separate the impact hypothesis from the artwork. |
| 90–140 s | Genesis → Double solar mass → Compare with reference. Read the velocity and energy error. For the same initial distance and speed, explain why increasing the central mass makes potential energy more negative. Save a snapshot in Notebook. |
| 140–205 s | In Pathfinder use 4× and Trace ancient water. Add an obstacle while cyan route segments remain. Show the minimap and read the actual report. Targets may be selected by a model, but A* and the battery check are local. |
| 205–255 s | Laboratory → Relativistic travel → Start challenge. Adjust cruise speed to 0.8 c. Ten years on Earth correspond to six proper years in this model. Switch to Exoplanet and change albedo. Ask why a flux band alone cannot identify life. |
| 255–300 s | Habitat → Dust storm → Essential power → Start recovery → 5× → Run habitat. Check reserves. Pause, save and export the JSON. End by clicking Exhibition. |

## Operator recovery

* Use the same computer for browser, backend and Ollama. Keep the tab visible and laptop powered. The exhibit needs local file serving even with internet disconnected. Launch instructions are in [README](../README.md).
* If a manual AI planner stops, select Offline in Settings and resume. For quota or timeout, try Ollama only. No server restart is required for these browser choices. Wait for an existing command or cancel it before changing scenes. Starting another module resets unsaved simulation state.
* If controls respond slowly, close other heavy workloads and choose Low. Quality changes can take several seconds as textures reload. Test on the actual projector. If WebGL is unavailable, check browser hardware acceleration and restart the browser.
* Do not save visitor names. Notebook records persist on the shared browser. Export wanted records before clearing the exhibit site's browser storage. This also removes quality, idle and model preferences.
* Free-text output requires review. Use the numerical panel for measurements. Explain that the rover observations and habitat costs are synthetic and the planet candidate bands are educational choices.
