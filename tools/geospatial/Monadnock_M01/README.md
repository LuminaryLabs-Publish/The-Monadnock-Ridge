# The Monadnock Run — M01 geospatial dataset preparation

**State: PARTIAL / blocked on source acquisition.** This packet is private working material, not a public game payload. There are no downloaded DEM pixels, LiDAR points, official GIS features or playable terrain in this packet. The geographic grid is a calculated planning artifact, and the map traces are approximate reference-only data.

Start with `M01_REPORT.md`. The packet is movable: scripts locate their input plans relative to this folder.

| Folder | Contents |
|---|---|
| 01_sources | Provider metadata, source URLs, data types, rights and acquisition status |
| 02_geography | WGS84 extraction boundary, projected coordinate frame and 1,443 planned cells in JSON/GeoJSON |
| 03_reference | Park-map trail inventory, four official approach measurements, 12 manually traced reference paths (pixel-space only) |
| 04_acquisition | 150 planned raster export requests, two vector request specifications, download client |
| 05_processing | DEM to cell-local GLB/elevation grids, GIS line sampling, isolated synthetic regression test |
| 06_nexus | Proposed world import contract, relevant public domains and qualification gaps |
| 07_validation | Acquisition failures, fixture checks, explanatory planning images and packet integrity ledger |

## Resume on a network-enabled, approved host

Use Python 3.11+ with `requests`, `numpy`, `rasterio`, `pyproj`, `shapely`, `trimesh`. The version report records the sandbox environment, not a promise that all host versions will work.

```sh
# Dry run (no HTTP)
python 04_acquisition/acquire.py --datasets dem trails trailheads
# Explicitly authorize HTTP and test one DEM tile first
python 04_acquisition/acquire.py --datasets dem --limit 1 --execute
# After checking the first returned raster and state-data terms:
python 04_acquisition/acquire.py --datasets dem trails trailheads --execute
# Optional datasets, after rights and disk-space review:
python 04_acquisition/acquire.py --datasets dsm canopy rgb cir slope --execute
# Fixture proof only; creates no production terrain
python 05_processing/test_fixture.py
# After all real DEM tiles and vector features are acquired:
python 05_processing/process.py --dem-dir raw/dem --trails raw/trails/trails.geojson --out derived --step 2
```

The downloader tests response CRS, dimensions, bounds, basic format and vector ID closure, then records hashes. It has not successfully downloaded a live response in this sandbox. Export parameters are proposed until tested against the service. It does not download raw LAZ; use the NOAA/USGS collection portals in `01_sources` and record exact intersecting tiles and hashes. Native-resolution aerial imagery needs a separate higher-volume request plan; the prepared imagery jobs request 1 m derivatives. Raw survey acquisition and all rights checks remain required.

The processor rejects missing DEMs and uncovered cells, makes indexed GLB surface meshes and float elevation grids, and drapes clipped GIS line segments over the DEM. It does not weld junctions, generate a complete LOD hierarchy, model roots or prove a physics provider. Full-scale memory use and performance remain untested. Never import `03_reference/map-traces.pixel.json` as geospatial world data. Authoritative trail coordinates must come from acquired GIS and be reconciled with the park map.

Do not publish raw third-party assets without verifying terms. No repository or shared Drive changes were made.
