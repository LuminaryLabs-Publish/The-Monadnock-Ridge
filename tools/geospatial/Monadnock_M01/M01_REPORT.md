# M01 — Geospatial Mountain Reconstruction | Execution report

**Product:** The Monadnock Run / DownHill  
**Destination:** https://github.com/LuminaryLabs-Publish/DownHill  
**State:** PARTIAL — acquisition blocked; planning data and processing tools delivered.  
**Scope:** Sandbox only; no GitHub, Google Drive or deployment writes.

## Executive result

Created a structured dataset-preparation packet for a finite 1:1 mountain, real trail network and a future single-HTML NexusEngine consumer. Verified source metadata, calculated a projected spatial partition grid, inspected the official trail map, extracted reference facts and approximate map-space paths, prepared exact proposed acquisition requests, implemented terrain/line conversion tools, and executed a synthetic regression fixture. No measured terrain or actual GIS trail lines have been acquired. Consequently there is no honest playable reconstruction yet.

## Results and counts

| Item | Actual result |
|---|---|
| Source registry | 11 source entries, metadata researched; no original payloads |
| Proposed source AOI | WGS84 west -72.16, south 42.82, east -72.045, north 42.90 |
| Projected grid | EPSG:26919; 39 × 37 cells of 256 m, 1,443 planned cells; 9,984 × 9,472 m; 94.568448 km² including padding |
| Vertical contract | NAVD88 meters (EPSG:5703); local right-handed Y-up, X east, Z south |
| Raster requests | 150 proposed jobs, 25 each for six layers; 25 DEM jobs |
| Vector requests | Two layers (trails, trailheads), ID-first batch retrieval |
| Park map inventory | 36 entries including 3 labels explicitly needing confirmation; not a complete or verified GIS count |
| Reference traces | 12 manually sampled approximate paths in map image pixel coordinates, no georeference |
| Official approach records | Four route lengths and endpoint elevation differences |
| Real downloads | 0; both DEM and trail requests failed at DNS resolution; PDF download also failed |
| Processing fixture | PASS, 8/8 checks; identical shared border (0.0 m), GLB reimport and elevated synthetic trail |
| Engine runtime | Not executed; no production scene, no physics validation |

## Acquisition and provenance

- NH GRANIT DEM metadata: https://nhgeodata.unh.edu/image/rest/services/ImageServices/LiDAR_Bare_Earth_DEM_NH_2022/ImageServer?f=pjson — 0.76200152 m, F32, NAD83 UTM 19N, NAVD88; service maximum height 4100 px and width 15000 px. Raster requests use 8×8 cell blocks plus 4 m edge buffer and remain within those limits. The requests resample to closely approximate native DEM resolution; they do not establish original pixel-grid alignment.
- NOAA point cloud catalog: https://www.fisheries.noaa.gov/inport/item/71770 — 2015–2016 Connecticut River watershed collection, 0.7 m nominal pulse spacing in the watershed; regional extent covers the proposed bounding box, but exact tile availability and footprint intersections are not verified. Custom download: https://coast.noaa.gov/dataviewer/#/lidar/search/where:ID=10025/details/10025 . USGS 3DEP data are public domain: https://www.usgs.gov/3d-elevation-program .
- NH Trails service: https://services8.arcgis.com/hg1B9Egwk1I5p300/ArcGIS/rest/services/NH_Recreational_Trails/FeatureServer/1 — polyline layer, no Z, variable positional accuracy, record cap 1000. Service description is August 2026; layer copyright text says October 2019. Do not assume all trail features have been updated or are complete. Source geometry is not a statement of real bicycle access.
- State park map: https://www.nhstateparks.org/getmedia/a87b83ad-2590-46a2-b1fb-5c9cfc07c3a8/Monadnock-State-Park_Hiking-Map.aspx — April 2015, pages 1 and 2 inspected online. Map facts include 3,165-ft summit and approach lengths. Original PDF bytes not retained. Manual traces are approximate annotations for private planning only, not geographic coordinates, not sufficient to locate trails in reality. Check current map and GIS before race design.
- Other state sources: DSM and canopy 2 m, slope 5 m, RGB/CIR 2021–2022 nominal six-inch source imagery. All source URLs and limitations are in the registry. State dataset redistribution terms are unverified.

## Validation and technical choices

Grid chosen to preserve the previous proposed geographic AOI with padded complete cells. The projection is derived from the verified DEM CRS rather than degree-based distance approximations. The raw source AOI and projected extraction bounding rectangle are distinct; UTM grid north and true north are not identical. The padded grid area exceeds the earlier approximate 84 km² AOI estimate. Data grid is not a mountain mesh.

Cell meshes use north-to-south sample rows, eastward columns, meters, local anchor at northwest corner, shared boundary samples. Candidate output resolution defaults to 2 m (129×129 samples per 256 m cell); high-resolution riding corridors and lower-resolution distant LODs are future production work. The synthetic test demonstrated two adjacent cells and a DEM-sampled line, not measured scene fidelity. Actual GIS clipping and sampling must be independently reviewed with real inputs; junction splitting/welding and route completeness are outstanding. There is no invented substitute geography or runtime-ready sample cell.

The engine source reference is the previously inspected main revision e964a4dc6921053acd465468f47fdce00b6110de (version 0.0.4). The world import contract is a project-specific planning schema, not a recognized `.nexus` scene. Runtime will require an actual terrain provider, compatible collision provider, asset loader, world partition streaming and visual/physical validation. Do not treat a GLB as an executable scene or collider qualification.

## Remaining work to close M01

1. Recover approved network access or transfer verified source files into `raw/`. Run one DEM request and trail query; inspect actual responses before batch acquisition. Record exact intersecting point-cloud collection/tiles and download only necessary raw scans.
2. Download all required DEM and vector data, verify hashes, CRS, coverage, nodata and redistribution terms; acquire imagery and canopy for fidelity. Keep original bytes immutable.
3. Generate actual terrain cells, validate seams, elevations, geometry and source-to-export scale; reconcile official GIS lines with all map labels, split shared junctions, validate connectivity and calculate profiles. No fictional replacements for missing geography.
4. Generate appropriate LODs, environmental placement masks and qualified runtime collision representations. Field scan fine roots/rocks only with applicable permissions; aerial LiDAR does not resolve all detail.
5. Compose real NexusEngine World/Terrain/Spatial/Asset/Navigation/Scene services at a compatible pinned revision. Integrate actual terrain and browser providers, create the single HTML entry and real game scene documents, test aerial and ground traversal, and retain source-bound captures. Do not modify engine or Actions without permission.

## Framework context

Framework Master https://docs.google.com/document/d/1lZLgr2A99EBzMwoLl4iEY7NiFVFG6LjU8snI2eP3ZWI/edit ; Master Guide Tracker https://docs.google.com/spreadsheets/d/1yVl_GLdVKzLednuAyj8rb8PC7O0kpYRk46dVkSwkXFo/edit ; GUIDE-090 environment authoring https://docs.google.com/document/d/1eODSzBvblglW-0suiKgjSf27NaPo0NG88hY-qOTQL6Q/edit ; Sandbox Rendering & Validation https://docs.google.com/document/d/1IFtHym0GLOMAqKBZUN-PNPsVBDuGz4H8Q1wFN0WJluQ/edit . Master and environment/rendering guides retrieved for this task; Tracker, Strategic Direction and engine source were inspected earlier in this conversation. Full Luminary kit checkout and native engine execution were not established; no claims of kit installation or full bootstrap completion. No tracker, repository, or Drive writes were performed.
