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
