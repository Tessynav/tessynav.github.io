# Bounded V2 integration validation

Run the worker, cell lifecycle, paint ownership, and directed-surface tests:

```sh
node --test v2/tests/drivable.test.cjs
```

The surface payload uses schema 1 and the matching road-cell revision. Each
record points to six indices of the rendered asphalt. It records source way,
direction, layer, bridge marker and longitudinal interval. Its coordinates
come from the same buffers supplied to Three.js. The payload follows the
cell through installation and disposal.

The experimental network binds V4 Net and axle queries to an installed V2
surface snapshot. It splits interior junctions and exposes distinct directed
halves for two-way roads. It accepts a caller-supplied turn restriction
decision. The existing application has no verified restriction feed wired to
that interface. The tunnel drawing path has no asphalt payload in this
preview. The full application still uses its original navigation and
vehicle placement.

With the previously archived regression fixtures and rolling matcher
checkout available, run:

```sh
node v2/tests/archived-replay.cjs ARCHIVE_DIRECTORY RESULTS_JSON
```

The archive contains V2 road packs under `v2/`, recovered route profiles
under `recovered/`, the regression case list and tags under
`junction-proof/`, and the preserved matching code under
`recovery/experiments/strip-recovery/`. The harness replays the same clean
and delayed/noisy inputs through the experimental adapter. Legacy transition
curves use rail-based support as a proposal. Final center and axle support
checks use exact V2 triangles. Road records expected by the test are only
used to generate synthetic GPS and score outcomes; they are never furnished
to the tracker.

The clean replay still has unresolved and unsupported poses, and the
delayed/noisy run is worse. Live pose ownership and navigation route
projection therefore remain unchanged. The adapter's route projection is
available for a directed match, but is not enabled in the application.

## Prepare an isolated full application

From the application repository run
`scripts/stage-v2-development.sh NEW_OUTPUT_DIRECTORY` on the experimental
branch. It exports the complete V2 app and pinned versions of its existing
MapLibre and Three.js libraries. The entry point is `/v2/` on the isolated
origin. Serve the staged directory as the origin root. Keep previous staged
snapshots for rollback. The version menu checks the same development origin
and the service worker uses development-specific caches. Production V2
services and the stock tracker are still used by the app.

The road-clearance helpers share V2's asphalt cross-section and height
calculation. The new rule covers vegetation, procedural lamps, bridge and
ramp supports, and REM pillars. Geometry for mapped buildings and signs still
needs a dedicated source-aware policy. REM endpoint blending uses the same
connection target at both ends of short spans. Together with a common
ground-to-deck surface at the rendering threshold, this removes a known
geometric discontinuity. Tesla flicker on playback remains unverified.

The synthetic replay harness includes clean, delayed and noisy, matching
navigation, and misleading navigation cases. No expected road list is passed
to the observation-only or noisy runs. Private trip analysis is separate;
the encrypted repository and its authorized decryption artifact stay private.
