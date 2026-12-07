# V0.3 — Summit-first reference-based terrain candidate

Base: `LuminaryLabs-Publish/The-Monadnock-Ridge` main `5a8a24d8686f6aeb154bdb0be1b48eaef7212d89`. This cumulative candidate recovers V0.2 realism source and revises it to begin at a reference-height summit rather than a generic wooded training corridor. It is NOT a geographically surveyed reconstruction or a permitted real-world biking route.

## Changes
- Set reference summit elevation to 3,165 ft (964.692 m). Start on broad exposed schist and quartzite with procedurally generated foliation, a lightly worn riding line, sloping shoulders and distant layered hills. Use an authored 300 m descent, with low scrub and progressively denser woodland, rather than a forest at spawn. Preserve scene identity and persistent profile namespace.
- Keep V0.2 hardware, materials, rider gloves, suspension, wheel and pedal animation, scenery collision, traction and audio coupling. Use consistent material classes in surface simulation and rendered terrain. Build a nonuniform shared-boundary apron beyond the playable strip and a distant authored panorama.
- Update physical course signage to distinguish the fictional descent. No external photos or unlicensed texture files are redistributed. Original engine pin, measured-world eligibility contract, entry page, workflow and dependencies remain unchanged.

## Validation
- Node v22.16.0: 34/34 regression tests passed (27 baseline, four recovered realism tests with revised surface taxonomy, three summit tests). Original test and unchanged logic source blobs checked against exact main revision. All changed JS files pass syntax check. Deterministic automated finish, braking, collisions, persistence, material normals, spawn height, shoulder profile and ecology transition verified in logic.
- Exact prior Pages artifact was downloaded (workflow run 47770295658, artifact 16036764077). Both the original deployed artifact and the cumulative review candidate were served on loopback; Chromium navigation returned `net::ERR_BLOCKED_BY_ADMINISTRATOR`. No rendered-frame or interactive-browser acceptance, device GPU timing, physical headset qualification or exact geographic reconstruction is claimed. The candidate has source/simulation validation only. Its M01 acquisition packet has no measured elevation or trail payload; actual DEM and trail survey acquisition remain required.
- References: NH State Parks (https://www.nhstateparks.org/find-parks-trails/monadnock-state-park); Monadnock Ecological Research and Education Project (https://storymaps.arcgis.com/stories/ca954ceb09784f3ca4b6ca4db910dcf2); NH State Parks biking restrictions (https://www.nhstateparks.org/things-to-do/biking). The real park is not a mountain-bike course; this is a fictional virtual descent. Visual references informed design only.

## Next gate
Inspect the rendered candidate at summit, exposed rock transition and lower woods. Recover actual public-domain elevation and qualified trail geometry, align summit and horizon in the existing measured-world pipeline, and validate terrain cells and route topology before geographic claims. Recheck wheel contact, frame time and headset behavior on the target device.
