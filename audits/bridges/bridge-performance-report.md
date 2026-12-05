# Bounded bridge performance

Nine cells sampled in Node, with 36 timed builds per variant. Median work per cell was 1.74 ms stock and 2.33 ms candidate. P95s were 62.57 and 45.80 ms with cold/JIT outliers. The sample does not establish a P95 improvement. The pylon batch increased from 132 to 1,180 triangles. The 1,048 extra triangles stay in the existing worker road batch.

The desktop Chromium comparison drew 10 calls and used 11 geometries in either panel. Triangle counts were 26,768 stock and 27,816 candidate in the test view. Browser measurements in `browser-metrics.json` time CPU submission in an isolated scene. The reciprocal shown by the raw capture helper is not a display frame rate. No production FPS, GPU time, end-to-end loading, memory delta or steady-state rebuild rate has been verified. Existing cell caching and disposal were preserved. Tesla frame pacing, memory and culling costs remain outstanding.

## Lower crossbeam follow-up

Against checkpoint 13b19f7 the structural batch increased by four triangles. The matched inspection scene stayed at 10 calls and 11 geometries, with 27,816 and 27,820 visible triangles. Desktop SwiftShader Chromium, using 60 measured animation callbacks per panel after warm-up, gave 33.4 ms median and 66.7 ms P95 on both panels. The heap readings, about 21.5 and 22.0 MB, refer to the same sequential benchmark page and cannot isolate the beam. CPU cell timings are in the validation JSON. Neither this isolated scene nor the short sample establishes actual Tesla or full-app performance.

## Visual batch

Four matched nine-cell fixtures compare v81 to the v82 development candidate. Triangle counts are for complete built road batches in the nine cells. Counts of draw calls and frame intervals in the JSON come from an isolated, desktop software-rendered inspection scene.

| Site | Stock road triangles | Candidate road triangles |
| --- | ---: | ---: |
| Champlain | 26,176 | 29,026 |
| Concorde | 17,246 | 16,166 |
| Victoria | 38,630 | 26,084 |
| Jacques-Cartier | 39,946 | 35,592 |

Raw CPU, draw-call and frame timing data are available in `visual-batch-results.json` and `visual-batch-browser-metrics.json`. No Tesla performance classification follows from this benchmark.

## v83 targeted batch

Deck geometry measures compare v82 with v83 across nine cells per site. Road triangles changed from 29,026 to 29,298 at Champlain, 26,084 to 28,046 at Victoria, 35,592 to 36,108 at Jacques-Cartier, 28,134 to 28,238 at Estacade, and 14,564 to 14,270 at Louis-Bisson. The Île-des-Sœurs and Médéric-Martin triangle counts were equal with different girder geometry. Concorde is a control.

The v83 browser and CPU data are fixture measurements. Tesla and full-drive browser performance remain unverified.
