# Bridge implementation status

| Gate | Result |
| --- | --- |
| Full regional tile coverage | 1,088 available packs scanned against 52,046 manifest count. Complete archive and unique physical bridge count unresolved. |
| Engineering audit | One reference bridge examined in detail. Secondary structures have preliminary source classifications only. |
| Implementation | One provisional Champlain pylon/stay/crossbeam candidate. |
| Bounded automated validation | One candidate passed geometry validity, ownership, documented stay count and exact drivable-surface regression across nine cells. |
| Full automated and real-world visual acceptance | Zero bridges. Surveyed dimensions, deck/path agreement and device performance gates remain open. |
| Rendering | Matched desktop Chromium captures in `screenshots/`. Water and lighting are inspection fixtures. |
| Next batch | Held at the reference acceptance gate. |

Run `node audits/bridges/validate.cjs` with the archive location expected by the script, and use `inventory.cjs` with both archive roots and the source GeoJSON to regenerate the census. See the engineering audit for exact unresolved data. Baseline `fc6cd04` provides the rollback reference.

## Follow-up checkpoint

- Regional source census complete within its dated OSM-way scope. Exact deployed pack reconciliation and deduplication into physical structures remain open.
- Champlain lower crossbeam dimensions implemented and checked. Published clearance and construction-era LiDAR do not close the as-built deck, shoulder, path, pier or REM gates.
- All seven existing drivable tests passed. Archived synthetic replay results were identical by scenario and route, excluding runtime measurements. The clean no-plan scenario still records 754 unassociated frames, one unsupported center and 20 frames with unsupported axles. The noisy-delay scenario still records 216 wrong-road frames, two unsupported centers and five unsupported axle frames. This exercises the experimental directed adapter. Stock navigation, recording and Tesla device testing remain outside this replay.
- No other verified geometry correction reached the necessary geographic and dimensional gate. The source references update records independent research while the Champlain gate is open.
- Rebuild the source census with `regional-source.py EXTRACT ROAD_BUILDER_REPO PRODUCTION_INDEX OUTPUT_DIRECTORY`. The census uses pyosmium. To reproduce the nine-cell checkpoint comparison, set `BRIDGE_BASELINE=13b19f7` for `validate.cjs`.
