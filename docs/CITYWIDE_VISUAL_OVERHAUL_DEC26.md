# City-wide 3D map overhaul, December 26, 2026

Files changed: roads v121, scene v125, shadows v9, buildings v72, ground v10, app v236 (build 154). Follow-up the same day: roads v122, mapdata v1 (new), buildings v73, nav v187, names v43, incidents v44, rem v16, app v237 (build 155).

A reference map was looked at on screen only, as a visual design study. All code and geometry here is our own, drawn from OpenStreetMap and Overture data. In every picture, **before is on the left and after on the right**.

## What changed

| Area | Before | After |
|---|---|---|
| Ramps and decks | Roads meeting at one point could be at different heights, up to 14 m apart | Roads meeting at a shared point have the same height in the seven zones checked; slopes are at most 15% |
| Deck and trench heights | 6.5 m per level, trenches 3.8 m deep | 5 m per level, trenches 4 m deep |
| Décarie trench | Every ramp had its own pair of full-height walls, which hid the roads | Roads side by side share one trench, with low median barriers between them |
| Railways | Not drawn | Track bed, ties and rails |
| Roofs in snow | Sloped roofs stayed dark; stripes on flat roofs | Snow on every roof, following the real snow cover; no stripes |
| Plateau, Rosemont, Saint-Henri and similar districts | Guessed sloped roofs | Flat roofs; a roof shape recorded in the data still wins |
| Shadows | Long and slate grey; whole streets were dark at noon | At most 1.25 times the building height, light blue on snow |
| Distance | Hard edge at the horizon | Soft haze that thickens with distance, and more in fog or rain |

![Décarie ramps](visual-overhaul-dec26/decarie-ramps.jpg)
![Décarie trench](visual-overhaul-dec26/trench.jpg)
![Horizon](visual-overhaul-dec26/horizon.jpg)
![Turcot](visual-overhaul-dec26/turcot.jpg)
![Plateau](visual-overhaul-dec26/plateau.jpg)

Already in place from roads v115 to v120, and kept: one pylon set per twin-deck bridge, cables on the outer deck edges, plain viaducts with low barriers and round piers, continuous lane dashes, yellow and white edge lines, lamp positions, no trees over water, 22 m camera beams, and no snow-removal stripes on highways.

## Zones

"Reference seen" means a similar view was looked at on the reference map. Angles were matched by eye, not exactly.

| # | Zone | Reference seen | Height steps over 0.15 m, before → after |
|---|---|---|---|
| 1, 2, 3, 4 | Turcot, Turcot West, Décarie, NDG tunnel | Turcot and Turcot West only | 12 → 0 |
| 5 | Ville-Marie portal | No | 29 → 0 |
| 6 | Lachine Canal | Yes | 19 → 0 |
| 7 | Champlain Bridge | Yes | 8 → 0 |
| 8 | Jacques-Cartier Bridge | From far away | 12 → 0 |
| 9 | Métropolitaine | No | 13 → 0 |
| 10 | Place du Commerce | Yes | not measured |
| 11, 13 | René-Lévesque, Sainte-Catherine | Downtown in general | not measured |
| 12 | Old Montreal | No close view | not measured |
| 14 | Plateau | Yes | not measured |
| 15 | Navigation | No | driven in our app: Turcot ramp, night drive, 90° turn |

## Checks

- **Frame rate** (simulated drives, 1280×800, one browser at a time, on the development PC): 56 fps after, 55 before on the Turcot ramp. The longest frame there was 53 ms after, 423 ms before. This is just under 60 fps, and it was not measured in a car.
- **Page errors:** no script errors on any drive.
- **Console, all 15 zones, build 155:** no script errors. One failed download is left: a Mapbox traffic tile over the river near the Champlain Bridge (404), which the browser logs by itself. This run used the new files under the live address, with two things replaced in the test: the anonymous sign-in was blocked, and the public OpenStreetMap query servers were faked, because they had temporarily blocked the test computer. When those servers refuse a real driver, the browser can still log it.
- **Repo tests:** drivable 6 pass, 1 fail; track-hybrid 2 pass, 18 fail. These failures were there before this work.

## Follow-up fixes (build 155)

- **Turcot:** the two pairs of ramps that were 0.8 m and 0.9 m apart in height now have 3.7 m and 4.2 m between them, still at most 15% steep and with no height steps in the zones measured.
- **Bike paths and parking lots** appear at once. They used to wait for an outside server, up to 14 seconds.
- **Outside map servers:** all questions to OpenStreetMap's public servers go through `mapdata.js`: one background question at a time, a second server when the first is down, long rests after a refusal, and bus lanes and parking lots saved for 7 days.
- **Missing tiles:** the app no longer asks for road, building and place tiles known not to exist (open river).

## Styling and materials (build 156)

Left: build 155. Right: build 156. Our own app only.

![Turcot](visual-overhaul-dec26/b156-turcot.jpg)
![Pont Saint-Jacques](visual-overhaul-dec26/b156-saint-jacques.jpg)
![Décarie](visual-overhaul-dec26/b156-decarie.jpg)
![René-Lévesque](visual-overhaul-dec26/b156-rene-levesque.jpg)

- **Bridges:** 0.38 m decks and 0.68 m bevelled parapets. Levels are 5.5 m apart (-4, 0, 5.5, 11, 16.5 m) with smooth ramps. A pier that would stand on a road below moves aside, spans it, or is left out. Pont Saint-Jacques now passes above the Turcot ramps; some ramps used to pass above it.
- **Roads:** charcoal asphalt, smoother edges on markings. Past the detailed areas (about 1 km), plain charcoal roads carry on into the haze.
- **Buildings:** warm sunny sides, cool shaded sides; flat roofs follow the live snow and are dark slate when dry.
- **Haze:** from about 900 m, in nine soft rings, coloured like the horizon by day, at sunset and at night.
- **Smoother edges (anti-aliasing):** on by default. If the app stays under 30 fps for 20 seconds while following, it is off from the next start. `?aa=0` and `?aa=1` force it.
- **Checks:** 56 fps on the simulated Turcot drive, with and without anti-aliasing (development PC, 1280×800); 139 to 149 road areas built during each drive. No script errors. Turcot: no height steps, highest deck 16.5 m, no pier on a road.
- **Compared by eye with the reference** at Turcot and downtown only. There was no reference view of Décarie.
- **Left over:** four piers elsewhere may still touch a road: one on the Métropolitaine, two near Ville-Marie, one at the Jacques-Cartier Bridge.

## Known leftovers

- Short tunnels that the map data draws with only two points (Rue Saint-Rémi, Chemin de Kingston, a few service roads) stay at street level, so they look like ordinary crossings.
- Some yard roads under Turcot end in the snow, because the map data ends there.
- A faint shadow pattern can still show on a large plain wall that the sun only skims.
