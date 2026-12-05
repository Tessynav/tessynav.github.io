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
