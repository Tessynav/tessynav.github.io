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

## V46 and original V3 hybrid adapter

V46 remains the default. Add `?hybrid` to try the V2 adapter with the bundled
original V3 matcher. Run its offline regression suite with
`node --test v2/tests/track-hybrid.test.cjs`.

The adapter imports V2 road vertices, endpoint heights and varying widths in
travel order for reverse one-way roads. On a V2 network or height revision it
keeps the same V3 tracker and display blend. Unchanged layouts retain station,
lane evidence, and compatible candidate scores. Compatible changed layouts
reproject station and lateral position, then reset evidence tied to the old
geometry. Evicted or incompatible roads release their lock before rendering
another frame. The legacy matcher is still available as the default.

The fixture covers a through intersection, one-sided lane reduction, noisy
straight-road fixes, reverse one-way geometry, active replacement, height-only
updates and both active and unrelated eviction. It is synthetic and does not
validate live GPS or Tesla hardware. The archived rolling-matcher suite above
is a separate regression, rather than a recording replay of this hybrid.

### Worker profiling and local journey diagnostics

```sh
PROFILE_HYBRID=1 node --expose-gc --test --test-name-pattern='worker rebuild' v2/tests/track-hybrid.test.cjs
```

The harness builds the same V3 road graph used by the browser worker. It
reports the cost of synchronous construction and its spatial neighbor
queries, then runs worker-backed tile replacements with 381, 750 and 1,500
roads. The heap figures represent the Node test process after collection,
including fixtures. They exclude the separate worker heap and Tesla browser
memory. The frame timing includes matching and the test's V46 pose stub.

If the private artifact is unavailable, open the saved journey in MapKoon,
choose **Export diagnostics**, decrypt it locally, and download the resulting
JSON. Keep it outside the checkout. Use a local V2 road-pack directory that
covers the journey and contains files named `<east>_<north>.json`.

```sh
node v2/tests/replay-local-diagnostics.cjs /private/path/trip-diagnostics.json /local/path/to/v2/p
```

The importer reads GPS samples from the file, compares V46 with the hybrid,
and reports aggregate figures and missing pack count. It runs locally with
no network requests. It excludes route decisions and worker timing. A
diagnostic export contains private GPS locations, so keep both the export and
the trip password private. No password or token is needed by the importer.

Append `--events` to the local diagnostics command for exact trip-relative
timestamps and road IDs for road changes, lock losses, large lateral or
heading steps, and the hybrid's same-road lane-index changes. Lane indices
are tracker decisions rather than ground truth. This output contains
route-sensitive information, so keep it local. V46 has no comparable lane
index in this importer.

### Controlled Tesla replay

Open the development V2 app with `?hybrid&replayTelemetry`, select the
saved journey, and replay it at 1× without seeking. The replay bar's **Test**
button exports the existing tracking measurements and includes the opt-in
telemetry section. It records per-second frame gaps, tracking duration, road
and lane transitions, hybrid worker state, and the preceding application
frame time for slow frames. Telemetry collection is bounded, and seeking
starts a fresh trace. The export stays local and includes private
route-derived information. Record a V46 comparison with `?replayTelemetry`
on the same browser if needed. The telemetry lane index identifies the
displayed road's lane, including predicted junction transitions. It does not
claim the driver's true lane.

Hybrid v10's optional replay telemetry adds 5 Hz pose samples. Headings
are compass degrees. `direction` is relative to the stored V2 way and
`rightOffsetM` is positive to the right in the direction of travel.
Hybrid lane indices run from zero at the rightmost lane toward the left.
Headlight heading is null when the beam is off. Road, lane, and offset
describe the map match and rendered position rather than surveyed lane truth.
