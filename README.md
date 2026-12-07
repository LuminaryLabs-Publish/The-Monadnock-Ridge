# The Monadnock Ridge — Implementation candidate (not a release)

Finite downhill bicycle game, targeting one HTML entry point and NexusEngine public APIs. Actual geographic and engine prerequisites are absent; startup refuses to claim a playable mountain. This archive advances the existing project rather than creating a second repository.

## Run local logic tests
Node 22.16.0: `npm test` (no installed dependencies needed for the logic suite). Python geospatial fixture: `python tools/geospatial/Monadnock_M01/05_processing/test_fixture.py` (requires numpy/rasterio/trimesh/pyproj/shapely). `npm run engine:probe` requires the real engine package; it currently fails. `npm run release:check` must fail until all qualification records and actual assets are present. Do not flip flags to make it pass.

## Continue from blocked prerequisites
1. Acquire the M01 source data using the retained source manifests and acquisition tool; inspect the actual files, source rights and CRS/vertical units. Preserve raw files privately. Use the processing tool to produce measured terrain cells and their GLB and little-endian float32 `elevation.bin` payloads. The tool generates candidate outputs, not acceptance receipts. Build a qualified route file `assets/world/trails/routes.json` with real connected route vertices and stable IDs; trace all named trails and validate junctions. No fixture data belongs in runtime assets.
2. Recover exact source pins in `docs/source-pins.json`, obtain the cleared engine distribution, qualify the compatible provider, create and verify the dependency lockfile, and run real engine tests. Package dependencies are proposed pins, not an installed lock. The Three.js view and simplified ride model are product development code, not proof of canonical `n:render`/`n:physics` qualification.
3. Replace provisional scene documents with reviewed compatible exports and validate the three scene hosts, real terrain streaming, environmental assets, mounted camera, physical workshop interactions, collision, saved upgrades, full race loop and VR. No actual browser render was possible here. Scene lifecycle code uses inspected public exports, but has not executed.
4. Re-run all acceptance checks; approve the exact NexusEngine `web-static` plan only after the source and qualification records are finalized. Set `NEXUS_APPROVED_PLAN_ID` outside the fingerprinted source tree (e.g. repository variable after approval). The drafted `.github/workflows/deploy.yml` is intentionally gated; verify the exact CLI plan result schema, artifact path, dependency credentials if needed, Actions permissions and Pages settings before activating. Never publish this incomplete candidate. The user authorized main push and deployment after implementation and validation; those conditions are not yet met.

`docs/task-crosswalk.csv` is a local progress/evidence crosswalk to the existing canonical tracker, not a replacement. `REPORT.md` lists actual results and blockers. No remote changes were made.

## Main branch handoff

This development candidate was authorized for source publication. The release gate remains active: this is not yet a playable release. Historical evidence/checksums describe the original review archive, not this public subset. Two map-derived reference files remain in the private delivery archive pending redistribution clearance. The workflow is expected to fail closed until genuine qualification evidence and approved build prerequisites are supplied.

## V0.1 first-person practice prototype

The browser entry now launches a clearly labeled, authored finite practice course using NexusEngine scene lifecycle. See [prototype controls and validation](docs/prototype-v01.md). The measured-world path remains unavailable until real terrain and trails are qualified. This is not a geographical or VR release.
