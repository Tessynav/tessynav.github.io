# V2 bridge engineering audit

Baseline `fc6cd04` on `experiment/v2-first-surface`. The census reconciles the available repository archives and a provincial geographic registry at the source-record level. It contains 2,190 distinct packed bridge ways from 1,088 packs and 6,812 active MTMD bridge or viaduct records within the current regional bounding box. The groups overlap. A physical bridge can have multiple deck, approach and span records, and a registry point can represent multiple ways. The current public index reports 52,046 production packs and exposes a count without an enumerable archive manifest. This census does not establish the number of distinct physical structures or complete OSM coverage. Standalone pedestrian and cycle bridges are also underrepresented in vehicle-oriented packs.

## Geometry ownership

| Code | Role |
| --- | --- |
| `v2/js/roads.js` | Worker cell generation, pavement strips, bridge rails and sidewalls, girders, piers, ramp piers, REM deck, Jacques-Cartier and Victoria special geometry, and the Champlain pylon. The physical geometry and versioned drivable surface are published per cell. Local coordinates use east-positive x and south-positive z. |
| `v2/js/scene.js` | Three.js layer, cell lifecycle, materials, disposal and unrelated city landmarks. Removed the disabled duplicate Champlain model body. |
| `v2/js/bridges.js` | Traffic bridge names and status. The list is unsuitable as a structural inventory. |
| `v2/js/landmarks.js`, `v2/js/buildings.js` | Independent standalone scenery and building-derived geometry. Building skybridges can represent an independent source near road structures; the present audit does not establish duplicate cases. |
| `v2/js/rem.js` | REM train and station overlays. Road-worker REM alignment and deck heights remain separate. |
| `v2/js/track.js` | Tracking and surface consumption. |
| `v2/js/app.js`, `v2/index.html` | Pack selection, regional fallback, entry point and independent JavaScript asset versions. |

## Samuel-De Champlain

The previous anchor was 87.27 m from the mapped pylon. Flat cable quads could collapse edge-on. The existing worker owner now anchors one connected assembly at the mapped node, orients it from both local road strips, and places prisms between the modeled tower and the two inner pavement rails. The pylon uses inclined lower legs, twin upper legs and a bow tie above the deck. The candidate adds modeled transverse crossbeams with published nominal spacing. Existing road triangles and station spans are byte-identical on all nine test cells. The pylon dimensions and local attachment elevations remain estimates.

The source evidence supports two roadway decks, a central REM deck, 60 stays and a north-side path. The path was traced independently. Comparing it with the current outer rail shows sections with only about 0.6–1.6 m to the asphalt edge, insufficient for a documented 3.5 m path beside that edge. The measured separation is a diagnostic of incompatible base geometry and is not proof of an as-built gap. A model following those rails would place path segments on or near the live roadway. The current road deck samples at the pylon are around 15 m in the V2 model. Published clearance of 38–38.5 m is above water and cannot serve as an absolute elevation without establishing the model datum. Both issues require a common vertical datum and verified pavement/shoulder boundaries before revising the drivable mesh.

Still open are surveyed cable anchorage stations and sections, individual pier/foundation placement, structural deck widths and approaches, verified REM track deck offset and catenary, multipurpose path/lookouts and connections, and Tesla hardware validation.

## Second pass from 13b19f7

The regional source census covers the published Southern Québec envelope using Geofabrik's 30 November 2026 Québec snapshot. It finds 19,718 tagged OSM ways, of which 12,835 match the expected road/rail pack classes. Dated OSM ways and government MTMD points are separate entries. Ways can cover parts of the same structure or appear in multiple packs. Bridge ways outside the vehicle pack classes include 2,472 footways and 774 cycleways. The first-pass compiled archive and MTMD inventory remain in the index. The regional rows use JSON Lines alongside that file.

The live publishing workflow skips the git archive above 400 MB and uses an ephemeral Pages artifact. Build 46498926989 succeeded and its artifact listing is now empty. The deployed index reports 52,046 files yet supplies zero individual keys. A known key is fetched from `https://app.mapkoon.com/tessynav-roads/p/{px}_{py}.json`. The generator uses `floor(floor(lon / 0.005) / 4)` and the corresponding latitude expression; negative longitudes must floor toward negative infinity. The 7,640 bridge-bearing candidate keys use the builder's rounded segment-cell coverage. They can include compiler-version differences, edge candidates, and details absent from the November production snapshot. The source census is regional. A deployed-pack reconciliation still needs the provider's key manifest or complete archived output, including nonbridge cells.

The lower crossbeam at the pylon is now 48 m transverse × 8.7 m longitudinal × 4 m high per the operator. Its top remains a modeled 1.6 m below the lower of the two roadway centers at the pylon. The mesh uses the original batched structural owner. The nine-cell check verifies the sourced dimensions and that the beam top lies below both road rails; drivable faces and spans are byte-identical.

### Vertical reference

V2's local origin sets the horizontal projection. It has no orthometric height. The road builder generates relative vertical clearances and sets ground-road height to zero in its model. A globally valid conversion cannot be fitted by adding a constant to every V2 ordinate.

A provincial airborne LiDAR tile from 24 September 2018 provides independent CGVD28 observations at the pylon. Across the mapped V2 roadway centers, six windows from station −110 to −35 m yielded medians of 56.53–56.62 m, while V2 yielded 15.061 m. At +110 m the returns centered on 55.85–55.94 m while V2 still yielded 15.061 m. This supports a local candidate difference around 41.5 m near the pylon and shows the current profile omits part of the real grade. At +150 and +190 m there is no clean deck cluster in the sampled windows. The survey predates opening and captures construction conditions. Unclassified returns by the pylon include additional surfaces; one +0 m window was contaminated. No deck heights were updated using these points. A surveyed profile or well-classified post-opening point cloud and bridge drawings are needed for the full span, path edge, approaches and REM deck.

A fixed-seed sample of 24 derived bridge-pack keys all returned HTTP 200 and contained at least one bridge record. The response counts are recorded in `deployed-pack-sample.json`.

## Visual pass after 842e344

The north roadway carries a 3.5 m usable path in the new visual layer. The operator and designer establish the side and width. The path is placed outward from the unchanged V2 asphalt edge, using eight mapped north-deck road ways. It has a curb, cantilever fascia and outer rail. This avoids the earlier overlap produced by directly buffering the OSM path centerline. Lateral mounting, rail dimensions, fascia, colour and the connections beyond the roadway are approximations. The seven shared way endpoints use a canonical outer section. The candidate includes no standalone pathway approach or lookout reconstruction.

In Champlain's documented 240 m cable-supported navigation span, fixed-interval road and REM pier generation had placed columns in the channel. The new rule suppresses those columns on aligned ways inside the supported span and retains the road, railway, structural deck and suspension geometry. It removed 26 generic positions in the nine-cell fixture. It preserves the existing pylon and end zones, and does not attempt to locate each documented approach pier.

Concorde gained a single owner for a steel box soffit spanning the adjacent main road strips; one structure replaces two sets of nominal open beams. The verified structural type comes from Montréal's heritage study and the maintenance contractor. The depth, lower chord and colour are visual estimates. Neighbouring approach portions retain their existing generic geometry.

Victoria and Jacques-Cartier had duplicate geometry because their special emitters ran through whole ways for every cell touching those ways. Each longitudinal panel now belongs to one cell. Bounded fixtures went from 3,874 and 1,918 deduplicated triangle positions repeated across cells, respectively, to zero. Artificially repartitioning six Victoria and nine Jacques-Cartier ways emitted exactly the same face multiset as emitting each entire way once. This checks continuity of the algorithm without altering the existing structure design.

The regional grouping merges only unambiguous named endpoint continuations at the same source layer and mode. It labels shared named assemblies separately from their deck groups. Same-name, nearby MTMD observations and OSM classifications seed structure classes. Generic classes remain unknown where source evidence fails; the renderer category is an inspection priority, not an automatic visual quality grade.

## v83 priority visual batch

**Jacques-Cartier.** The v82 renderer used a sinusoidal five-span outline and assigned both principal peaks at 24 and 76 percent of the length. Its nominal vertical member strips were degenerate when both endpoints had the same horizontal coordinates. The new silhouette places the peaks and suspended section using the operator's 128 m anchors, 108 m cantilever arms and 115 m suspended span. The crest heights and overall georeference remain the existing model estimates. The same version emits finite-width vertical steel sections. Road geometry and the existing single-cell panel ownership were preserved.

**Victoria.** Source and historic photographs show a Pratt through truss, contrasted with the former alternating diagonal pattern. The revised pattern slopes toward the centre of each nominal panel group. Vertical portal members are now finite-width. Portal/group stations, individual span lengths, and the diversion's lift machinery remain outside this approximation.

**Estacade.** The renderer formerly used standard columns under the mapped road. It uses the operator's 3.7 m by 16 m standard transverse ice pier footprint on the principal mapped way. Cadence is a visual estimate based on the operator's overall 2,280 m and 72-pier count. The end positions, four larger pier stations, caisson depth and V2 deck elevation are not surveyed. The visual correction is scoped to the principal bridge way; its OSM length does not represent the operator's entire length definition.

**Champlain.** Four mapped overlook points control tapered widenings at the outer edge of the 3.5 m path. Dimensions of each platform interval and projection are estimates. The outer railing and cantilever follow the widening, with nominal path lamps. This pass does not add fabricated piecemeal approach supports or extend the path onto unverified connection elevations.

**Île-des-Sœurs, Médéric-Martin and Louis-Bisson.** The first two now use a reusable steel I-girder silhouette. Louis-Bisson uses the closed box section. These are class-based visual templates. Member counts, flange widths, depths and finishes are estimates. Approaches, bridge surfaces, lane widths and tracking are untouched.

**Later priority structures.** Honoré-Mercier remains on the generic renderer pending separating the two structures and their channel sections. Olivier-Charbonneau and Papineau-Leblanc need mapped pylon and anchor positions for their distinct cable-stayed designs. Pont des Îles needs roadway-way identification separate from Concorde and du Casino; its surviving concrete pylons should not be connected with the removed original stays. Pie-IX needs the post-rehabilitation current sections paired to the available carriageway records. Lachapelle's two photographed steel structures differ in form, so its renderer should distinguish the upstream and downstream decks before applying a truss template.
