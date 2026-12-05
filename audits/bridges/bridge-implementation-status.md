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

## Visual acceptance after 842e344

| Implementation | Geographic and visual | Engineering dimensions | Tesla |
| --- | --- | --- | --- |
| Champlain north path and channel opening | Bounded browser views and road clearance passed; seven join sections matched across the complete eight-way chain | Side, usable width and main-span length sourced; path attachment and appearance estimated | Pending |
| Concorde steel soffit | Bounded browser views passed; paired-way ownership and drivable faces checked | Structural type sourced; section and finish estimated | Pending |
| Victoria and Jacques-Cartier ownership | Bounded browser views checked; no duplicate dedicated faces across checked cells and no partition-induced loss | Existing estimated designs preserved | Pending |
| Regional bridge renderer coverage | Grouping and fallback eligibility classified wherever source evidence permits; insufficient evidence remains explicit | Pending by structure | Pending |

All seven drivable tests pass. Both the four-site mesh comparison and nine-cell Champlain comparison preserved positions and identities for every checked drivable triangle. Changes in decorative triangle counts can change index offsets; the new offsets still point to the same asphalt faces. Existing archived replay diagnostics stayed identical. Live tracking and recording code are unaffected.

The deployed-pack job uses a serial limiter and commits validated responses and 404 observations to SQLite per key. It stops and logs a retry delay on HTTP 429 or 503. Resume with:

```sh
python audits/bridges/fetch-bridge-packs.py audits/bridges/regional-bridge-pack-keys.csv /workspace/scratch/bridge-regional/deployed.sqlite --interval .65 --pause 10
python audits/bridges/group-structures.py audits/bridges /workspace/scratch/bridge-regional/deployed.sqlite /workspace/scratch/bridge-regional/groups
```

`structure-group-summary.json` records a snapshot while the mirror runs. The SQLite checkpoint remains outside the repository. Geographically plausible groups should retain their way records and uncertain associations even after all candidate packs have been queried.

## v83

Seven structures received a bounded visual update. Eight bridge fixtures, including Concorde as a control, retained the same drivable geometry across 72 cells. All four Champlain lookout placements and seven path seams passed the geometry checks. The seven existing drivable tests and archived replay comparison passed. Forty matched browser images cover side, overhead, driver, support and night views across the fixtures. These are map geometry views with a common water and lighting fixture, not actual drives. Refer to the engineering audit for estimates and unimplemented bridges. No Tesla acceptance is claimed. v82 remains the rollback asset.
