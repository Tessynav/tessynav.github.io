# Bounded bridge performance

Nine cells sampled in Node, with 36 timed builds per variant. Median work per cell was 1.74 ms stock and 2.33 ms candidate. P95s were 62.57 and 45.80 ms with cold/JIT outliers. The sample does not establish a P95 improvement. The pylon batch increased from 132 to 1,180 triangles. The 1,048 extra triangles stay in the existing worker road batch.

The desktop Chromium comparison drew 10 calls and used 11 geometries in either panel. Triangle counts were 26,768 stock and 27,816 candidate in the test view. Browser measurements in `browser-metrics.json` time CPU submission in an isolated scene. The reciprocal shown by the raw capture helper is not a display frame rate. No production FPS, GPU time, end-to-end loading, memory delta or steady-state rebuild rate has been verified. Existing cell caching and disposal were preserved. Tesla frame pacing, memory and culling costs remain outstanding.
