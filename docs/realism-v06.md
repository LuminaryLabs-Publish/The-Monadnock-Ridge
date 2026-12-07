# V0.6 — Monadnock environmental realism

Base: e322495e653197465dd031662a6bb523fcb74328 (V0.5). Scope: visual environment only; no bicycle physics, route progress, collision placement, save, input, engine pin or deployment-workflow change.

## Plan and delivered implementation
1. Research the actual mountain's exposed schist/quartzite summit, stunted upper-elevation spruce, heath and wooded lower slopes. Use these as art direction, not a claim of surveyed geography.
2. Author red spruce, wind-shaped spruce, birch, heath scrub and fractured slab mesh families in Blender 5.3.0. Three explicit geometric LODs per family; original foliage atlas, vertex pigment and UVs. Retain editable .blend and portable GLBs in delivery. Runtime mesh records are derived from Blender geometry, not procedural primitive trees.
3. Replace prototype vegetation with shared indexed meshes and instanced PBR rendering. Terrain contact uses the same 0.5 m triangle interpolation as the playable mesh, with a small root embed. Preserve existing deterministic population and collider records. Select LOD by object size and player distance, apply hysteresis, cull distant small vegetation, maintain world scale and restrict shadow casting to near meshes.
4. Replace generic surface treatment with synthesized 512x512 mineral pigment, tangent-space normal and roughness maps; world-scale UVs and irregular fractures, mineral speckle and lichen. CPU texture synthesis plus GPU PBR lighting, not a WebGPU compute shader. Extend continuous authored surrounding hills to a 12 km radius in the coordinate grid; do not alter playable elevation.
5. Verify actual native assets, clean imports, scene data, mesh decoding, LOD transitions, terrain continuity and V0.5 regressions. Publish only the bounded visual source changes to the existing main branch.

## Research / source register
- Monadnock ecology and landscape: https://storymaps.arcgis.com/stories/ca954ceb09784f3ca4b6ca4db910dcf2
- USGS 3DEP elevation: https://www.usgs.gov/3d-elevation-program
- Existing project geospatial source catalog: `tools/geospatial/Monadnock_M01/01_sources/source-catalog.csv` (NH 2022 DEM, surface elevation, imagery and trail sources). No measured raster or trail payload was recovered in this sandbox; network DNS restrictions prevent acquisition. All relief, horizon, species distribution and trail geometry are illustrative, not geospatially validated. Do not use for real navigation.

## Verification
- Actual Blender 5.3.0 build 02f0899d78e3; shared-drive installer shard and archive checksum validation. Native project reopened. 15/15 GLBs clean reimported into Blender.
- 64/64 Node tests using the pinned Three.js 0.186.1 geometry/instancing implementation: 53 prior + 11 new. Peak sampled vegetation triangles 423,122 at five trail positions, at most 15 vegetation instance draw groups. This is a geometry count, not GPU frame-time measurement.
- 2,240 vegetation/scenery instances: 520 trees, 220 rocks, 1,500 ground plants. Near objects use native detailed meshes; 18 hazard rocks also use native slab mesh. Collision proxies remain V0.5's conservative authored shapes and do not exactly follow the visual silhouettes.
- Native Blender asset lineup and two environment-only previews rendered and reviewed. These are not a game framebuffer. Foliage still uses textured cards at reduced detail and the distant horizon is approximate.
- Browser execution blocked by managed URL policy (ERR_BLOCKED_BY_ADMINISTRATOR). Recovered scoped Mesa Lavapipe direct-render adapter passed its fixture, but targets Three.js 0.180.0 rather than game's pinned 0.186.1; actual game capture and frame-time/VR validation not established. Do not claim live visual acceptance.
- Runtime preserves the existing engine and package versions; V0.6 denotes this prototype milestone, not a changed engine version.

The next fidelity gate is measured DEM/trail ingestion, real horizon alignment and a browser/Quest playthrough with frame-time measurements. Native art and previews are available separately in the V0.6 delivery package.
