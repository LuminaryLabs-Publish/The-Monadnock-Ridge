# The Monadnock Ridge — V0.5 steering and physics audit

**Base:** LuminaryLabs-Publish/The-Monadnock-Ridge main `cb89447ce5064dbd31adf33f0253378836985da7`. Product source reconstructed from prior delivery and the V0.1 Pages source maps; baseline motion, provider, course, rendering, host, route and race source hashes matched GitHub. No remote writes in this pass. NexusEngine pin `e964a4dc6921053acd465468f47fdce00b6110de`; complete installed engine/kit checkout not recovered. Framework Master v0.0.3, Strategic Direction, Master Guide Tracker, GUIDE-010/059/079/095 consulted.

## Root cause and decisions

| Finding in V0.4 | V0.5 disposition |
|---|---|
| Invisible 24 m trail-centre limit in `practiceCollision` ends race even while on rendered terrain | Removed; full rendered shoulder is usable. Colliders now cover the entire populated mesh. |
| Missing wheel sample becomes a terminal course-boundary crash | Finite mesh boundary holds the last legal pose within a 0.75 m margin and permits rider-controlled low-speed pivot. No new terrain invented. |
| No yaw at zero speed, so rider cannot turn around after stopping | Assisted foot-pivot at walking speed. Braking and steering can turn the rider in place. |
| Pedal drive could be inadequate on uphill shoulders | Low-speed geared drive assistance within traction budget. |
| Any swept obstacle contact over 1.3 m/s was fatal | Contact classification uses estimated normal closing speed, not total speed. Low-energy contacts deflect or stop locally; high closing speed (>=4.25 m/s) and genuine vertical impacts remain fatal. |
| Race and collision logic could evaluate the same provider result twice | One shared motion-resolution path; race consumes resolved provider state. No second position integration. |
| Provider existed but browser ride loop bypassed it | Candidate ride loop submits intent to the product-owned assisted provider and advances it once per Nexus scene clock tick. Full n:simulation:physics registration is a separate unqualified composition candidate. |
| Portable frames represented yaw only, repeated contact starts, and no contact end | Provider quaternion includes pitch/roll; contact started/ended state and duplicate-step behavior are explicit. Contact impulse is an estimate, not a measured rigid-body impulse. |
| Progress could accrue at rest due to constant +0.05 per step | Require physical travel and actual projection; practice route uses 6 m progress radius, cumulative distance budget. No progress from stationary pivot. |

## Matched simulation replay

V0.4 receives 140 ticks full pedal, then sustained right steering. It terminates at tick 340 / **5.6667 s**, reason `off-course`, x=27.57 m. V0.5 receives identical initial inputs, then braking and countersteering, then scripted route following. V0.5 completes at tick 3447 / **57.45 s**, 303.86 m race progress, 371.40 m actual horizontal travel; maximum centreline excursion 34.73 m. The complete run approaches the mesh edge; separate tests exercise actual edge hold and pivot on all four sides. V0.5 replay uses the real game JS provider and race state, not a simulated stand-in for the model. Its video is an overhead diagnostic rendering of the recorded positions and controls, **not browser gameplay footage**. It has no audio. 1280x720, H.264, 30 fps, 1,724 frames; full ffmpeg decode passed, representative frames inspected.

## Test evidence

Node 22.16.0: `npm test` 53/53 passed (44 existing, 9 additional). The prior regression explicitly expecting death beyond 24 m was revised to expect recovery; provider tests use the shared resolver. New tests cover both shoulders, four terrain edges, stationary pivot and progress, low-speed contact recovery, glancing contact, full scenery coverage, provider lifecycle and completion after prolonged oversteer. All changed JS passed syntax checks. Prior source hashes restored for the five prototype tests and foundation tests. Real high-speed rock impacts, repeatable finishes, persistence and brake regressions retained.

## Nexus Physics / Cannon-es audit and qualification boundary

Pinned Core exposes `createSimulationPhysicsContractKit` and `createSimulationKit` through the public simulation exports. `setProvider`, `syncBodies`, `syncColliders`, `submitMotionRequests`, `step(tick)`, `getFrame`, `reset`, and `dispose` own the backend-neutral boundary. The real Core normalizes frames and de-duplicates repeated tick IDs. Its `step` requires an active TickContext; simulation observation registration is the demonstrated orchestration route. The live V0.4 game only instantiated the scene/world/spatial kits. The product provider was therefore not an active `n:simulation:physics` domain. The V0.5 default candidate invokes the assisted provider exactly once per Nexus scene tick; it does not claim a full installed Physics Domain execution. `02-nexus-domain-candidate/` wires the same provider to the actual inspected public contract, including recoverable versus fatal contact outcomes, but needs the full pinned engine dependency and real qualification. Do not merge that overlay by default.

The previous Cannon-es 0.20.0 candidate has real raycast-wheel and rigid-body architecture but remains unqualified. Its collision callback marks >1.3 m/s impacts as fatal, the post-step policy converts any hit into `state.crash`, it lacks a low-speed pivot, and a missing heightfield sample becomes terminal. These would reproduce the problem even if Cannon were installed. Other qualification targets include wheel raycast contact timing, steering sign, actual suspension forces, roll torque, heightfield and render mesh agreement, shape coverage, angular balance at zero speed, and edge recovery that updates the actual solver body (not merely the game snapshot). Correct the Cannon-specific implementation with actual solver tests; do not simply reuse the assisted position resolver as a second rigid-body integrator. Cannon-es cannot be installed here: npm registry DNS resolution failed; the complete distribution could not be transferred using the available routes. No fake or substitute Cannon runtime used. No upstream kit or engine edits. The Cannon solver and full Nexus composition have not been validated or activated.

## Browser and release

Fresh sandbox Chromium/Playwright navigation of the recovered Pages artifact at loopback failed `net::ERR_BLOCKED_BY_ADMINISTRATOR`. No actual first-person frame or gameplay capture claimed; no bypass used. No verified direct Three.js headless runtime binding available. Video is diagnostic only. The browser host wiring and visual feedback source are implemented but require actual browser review. The V0.5 tested source patch is staged, not published; existing GitHub main and Actions untouched. Actual surveyed mountain data and physical VR validation remain outside this pass.

## Apply and validate

Overlay `01-tested-recovery/` on exact base, run `npm ci`, `npm test`, `npm run engine:probe`, then `node tools/validation/recovery-replay.mjs recovery-trace.json`. Test the real page: hold A/D, brake to a halt, pivot, pedal back from all edges; low-speed bump and recover; confirm a high-speed crash still works and R reloads. Capture actual first-person footage, inspect frame time and state, then qualify the domain overlay with `node tests/nexus-physics-qualification.mjs` separately. Keep `.github/workflows/deploy.yml` untouched.
