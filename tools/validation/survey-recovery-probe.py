#!/usr/bin/env python3
"""Bounded source acquisition proof. Keep raw survey bytes off public artifacts."""
import importlib.util
import json
import sys
from pathlib import Path

import requests

repo = Path(__file__).resolve().parents[2]
source = repo / "tools/geospatial/Monadnock_M01"
evidence = Path(sys.argv[1]).resolve()
scratch = Path(sys.argv[2]).resolve()
evidence.mkdir(parents=True, exist_ok=True)
scratch.mkdir(parents=True, exist_ok=True)
spec = importlib.util.spec_from_file_location("acquisition", source / "04_acquisition/acquire.py")
acquisition = importlib.util.module_from_spec(spec)
spec.loader.exec_module(acquisition)
rasters = json.loads((source / "04_acquisition/raster-requests.json").read_text())
vectors = json.loads((source / "04_acquisition/vector-requests.json").read_text())
jobs = [
    next(r for r in rasters if r["id"] == "dem-016-016" and r["dataset"] == "dem"),
    next(r for r in vectors if r["id"] == "trails"),
]
acquisition.ROOT = scratch
results = []
with requests.Session() as session:
    session.headers["User-Agent"] = "Monadnock-M01-survey-recovery/1.0"
    for job in jobs:
        try:
            data = acquisition.raster(session, job) if "dataset" in job else acquisition.vector(session, job)
            result = {"id": job["id"], "status": "ACQUIRED_SAMPLE", **data}
        except Exception as exc:
            result = {"id": job["id"], "status": "FAILED", "error": str(exc)}
        results.append(result)
        (evidence / "survey-probe.json").write_text(json.dumps({
            "scope": "one DEM request containing summit and AOI trail vector layer",
            "qualification": "sample acquisition only; coverage, topology, rights and runtime remain unqualified",
            "raw_data": "runner scratch only; excluded from uploaded evidence",
            "results": results
        }, indent=2, default=str) + "\n")
        print(json.dumps(result, default=str), flush=True)
if any(r["status"] != "ACQUIRED_SAMPLE" for r in results):
    raise SystemExit(1)
