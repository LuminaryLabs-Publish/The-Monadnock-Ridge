# V0.1 — First-person ridge practice course

This pass implements a finite, authored 300 m downhill course (not a measured reconstruction). It uses the actual NexusEngine scene lifecycle, existing fixed-step bicycle/race model, original Three.js presentation assets, and a shared portable input intent. The measured-world implementation is retained in `src/measured-main.js` and remains gated on real survey assets. No workflow or upstream repository changes.

Open the site, click to ride, W/pedal, A/D/steer, S/brake, Space/hard brake, Q/E/weight shift, mouse/look (drag if pointer lock unavailable), R/restart, Escape/pause; click to resume. A gamepad is supported by the intent adapter. Controls and state are indicated on physical signs and the bicycle instrument, not a HUD. The practice save namespace is separate from the production save; equipped upgrades persist across runs within that namespace. Workshop and upgrades acquisition are not part of this first playable route.

| Task | Evidence / status |
|---|---|
| P01 | Actual prior deployed engine bundle loaded practice scene, ticked and reloaded; CI engine probe extended. |
| P02 | Authored practice course, 300 m longitudinal distance, not surveyed. Real DEM reacquisition blocked. |
| P03 | Original assembled frame, fork, wheels, spokes, saddle, grips, brakes and instrument. Visual inspection pending. |
| P04 | Fixed-step product physics; route finish, steering, braking and weight input tests passed. Not a qualified external solver. |
| P05 | Independent head rig, mouse yaw/pitch, no forced head roll; visual proof pending. |
| P06 | Keyboard, pointer lock/drag and gamepad mapping implemented; input unit tests, physical interaction pending. |
| P07 | 18 deterministic obstacles with swept contact; collision tested. Scenic vegetation/rocks are decorative. |
| P08 | Impact, loss of grip, course exit and swept obstacle crash; unit tests. |
| P09 | Scene reload and persistent profile; deterministic state reset tested. |
| P10 | Synthesized wind, tire and impact audio; audible verification pending. |
| P11 | World-space bicycle instrument and signs; rendered review pending. |
| P12 | XR session intent adapter and head rig, no headset/session entry or VR qualification claim. |
| P13 | Automated route following and regression refinement; human ride feel pending. |
| P14 | Local Chromium returned ERR_BLOCKED_BY_ADMINISTRATOR at localhost; no browser playthrough claim. |
| P15 | Source patch prepared for main; deployment result tracked separately. |

Local test evidence: 27/27 tests passed; prior deployed bundled NexusEngine scene load/tick/reload passed. Source of baseline runtime: successful Pages run 47766209386, commit cd8cee7861c026c1d16948a901319bd893763db1. No actual raw survey payload recovered in this pass; no qualification flags changed. Original bicycle assets remain excluded pending rights verification. Canonical M01–M10 plan remains unchanged. 
