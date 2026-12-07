# V0.2 — fidelity and realism pass (review candidate)

Base: `LuminaryLabs-Publish/The-Monadnock-Ridge` main `5a8a24d8686f6aeb154bdb0be1b48eaef7212d89`. Exact original prototype source blobs were compared against GitHub. The previous V0.1 Pages workflow completed successfully. Framework Master, Task Routes, Visual Quality Guide, and Sandbox Rendering & Validation Guide were consulted. No full Luminary kit checkout was recovered.

## Changes
- Preserve the 300 m finite practice route and actual existing NexusEngine composition. All additional terrain and environmental details are authored, not measured Monadnock data.
- Add coherent small-scale elevation variation; differentiate packed dirt, granite, and forest duff with friction and audio roughness. Generate original repeating albedo/bump maps, apply PBR roughness and terrain vertex colors.
- Replace uniform forest with seeded mixed spruce/birch silhouettes: 520 trees, 220 rock placements, 1,500 understory placements, and authored distant ridges. Larger rocks and trees within the playable shoulder use collision records from the very same population. Small debris and plants are decorative.
- Add moving shadow focus, filmic tone mapping, and revised sun/ambient balance. Add wheel hubs, disc rotors, crank/pedals, rear stays, chain representation, brake hardware, hoses, and simplified glove geometry. Animate fork lower assembly and crank cadence. Keep head motion independent of steering and do not force camera roll.
- Link tire noise to terrain roughness and add quiet synthesized pedaling feedback. Keep existing diegetic instrument, controls, collision/restart, persistence and finite finish.

## Verification
`npm test` passed 31/31 on Node 22.16.0 (27 existing and 4 new). New checks cover deterministic population/corridor clearance, normalized surface normals/material coefficients, scenery collision, and cadence/coasting. All prototype JS files passed `node --check`. Old production and runtime assets, deployment workflow, HTML entry, engine pin, and measured-world contract are not included in the patch. No new dependencies.

Browser launch attempt using recovered Three.js/NexusEngine source, served locally on loopback, returned `net::ERR_BLOCKED_BY_ADMINISTRATOR`. No actual frames, subjective visual comparison, GPU performance measurement, or interactive browser playthrough are claimed. The new materials, geometry and audio require target-browser review. Previous deployment is unchanged. Full geographic reconstruction and physical VR qualification remain outstanding. Simplified bicycle physics is not a qualified rigid-body solver.

## Handoff
Apply this source patch to the exact base above. Run `npm ci`, `npm test`, `npm run engine:probe`, then test the actual running scene with desktop controls and the same camera before/after; inspect shadows, materials, tree visibility, wheel contact, brake response, restart, and frame times. Revalidate fixes. Keep the one `deploy.yml` unchanged. Push only with explicit user authorization.
