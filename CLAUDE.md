# CLAUDE.md

## Where changes go: `beta/` by default, `v2/` only on "promote to v2"
- `beta/` (https://app.mapkoon.com/beta/) is the testing app; `v2/` (https://app.mapkoon.com/v2/) is what the public drives. Both hold the same kind of files; code that must differ goes by the address (`TN.CHANNEL`, set in `js/release.js`; `sw.js` keeps separate saved copies for each).
- **Every edit and fix goes to `beta/`** (its files, its `index.html` `?v=` numbers), is tested at http://localhost:8080/beta/ and pushed to `main`. Never edit `v2/` by hand.
- **Stamp `beta/build.json` after every change to `beta/`:** once the change is committed, run `node tools/stamp-beta.js` and commit `beta/build.json` and `beta/index.html` (`beta build: <sha> <summary>`), then push both. It writes `{ "build": <N>, "commit": "<short-sha>", "timestamp": "<ISO-8601>", "displayDate": "<MMM D, YYYY · h:mm A EST>", "summary": "<first line of the commit message>" }` for the newest commit touching `beta/` (not `beta/build.json`, `beta/data/`, `promote:`/`data:`/`beta build:` commits), the time in Montreal time (`America/Toronto`). `build` is the integer promote build: the one in `v2/promote.json` while its `commit` is the one live v2 has, that + 1 once beta has a newer change; the promote gives `v2/build.json` and `v2/promote.json` that same N. The beta's ⚡ pill and Promote dialog compare it with `v2/build.json` (fetched `no-store` with `?b=<time>`): `Number(beta.build) > Number(v2.build)` = beta ahead, otherwise "✅ Live v2 is up to date (build N)" (the commit only for a stamp without a build); after a promote the beta waits for Pages to publish it, with no pill meanwhile. Equal builds keep the pill hidden, a different one shows `⚡ Beta update (Dec 30 · 11:35 AM): "<summary>" — Push to Live v2`. The `stamp-beta-build` workflow stamps it after a push if a session forgot, and the promote stamps it before copying.
- **Updates install by themselves (phone and Tesla).** The stamp also writes the same commit into `beta/index.html` as `<meta name="mapkoon-build" content="<sha>">` (commit `beta/index.html` with `beta/build.json`; the promote copies both to `v2/`). `app.js` compares that with `build.json` on the site (`no-store`) when the app opens, when the screen wakes up (`visibilitychange`/`focus`) and every 60 s while parked; when they differ and the page online already carries the new stamp, `sw.js` stages the whole new version (old saved files dropped) and the page reloads once, with a short "MapKoon updated" note. Only when parked (under 1 km/h) and not during a guided trip, a recording or a replay; while driving it waits for the next stop. At most two tries per build, so a slow server can't cause a reload loop.
- Only when the user explicitly says **"promote to v2"**: run the **Promote beta to v2** workflow (`.github/workflows/promote-beta-to-v2.yml`, Actions tab → Run workflow, or the 🚀 Promote Beta → Live v2 button in MK Admin or in the beta's Admin Mode). It runs `tools/promote.js`: `v2/` becomes `beta/`, the `?v=` of each changed file goes above the public one, `v2/build.json` becomes `beta/build.json` byte for byte, `v2/promote.json` records the promote (build number, when, who), commit `promote: beta → v2 (build N) …`. `node tools/promote.js --check` shows locally what would change.
- The promote stops if a `v2/` file was edited directly since the last promote and differs from `beta/`: copy that change into `beta/` instead of forcing.
- **Testing tools never show on `v2/` for drivers.** Anything for testing (the Settings sections ENVIRONMENT PREVIEW (TESTING) and DEVELOPER & TESTING, Simulate Snow Removal, simulator or demo tags on the map, `?debug=1`, and testing address switches like `?snowsim=1`, `?sunTime=`, `?weather=`, `?ground=`, `?snow=sim`, `?parkdemo`) is gated by the address, never by hand-editing `v2/`: `TN_LAB()` (defined in `index.html`: true only on `/beta/`), `TN.labOn()` / `TN.pubSettings()` / `TN.SETLAB` in `settings.js`, `TN.CHANNEL` in `release.js`. A new testing control goes behind `TN_LAB()` (or `S.dev` for Admin Mode only). **Admin Mode (the PIN) counts only on `/beta/` (`location.pathname.startsWith('/beta')`), with its own key `mk_admin_unlocked_beta` (`mk_admin_unlocked_v2` for v2, which is never honoured; the old shared `mk_admin` moves to the beta key):** `beta/` and `v2/` share one origin and so one `localStorage`, so `TN.isAdmin()`, the `mk-admin` class, `?admin=1` and the 5 taps on the build label do nothing on `v2/`; v2 also shows no module-version list in its update check. Never gate a tool on `localStorage` alone. `tools/promote.js` checks these gates in `beta/` (the "1b production guard") and stops with exit 4 if one is gone.
- **👁️ Preview as Live v2 (beta only).** Beside the BETA mark and in the Promote dialog; also `?preview=v2` (`?preview=off` ends it). It sets `localStorage.mk_preview_v2` and reloads: `TN_PV2` (index.html, only on `/beta/`) turns off `TN_LAB()`, Admin Mode (`TN.isAdmin`, the `mk-admin` class) and makes `TN.isPublic()` true, and `release.js` shows no BETA mark, ⚡ pill or ?debug=1, only a small Exit v2 Preview pill at the top centre. A new beta-only badge or tool must also stay hidden when `TN_PV2` is on. The promote guard checks it stays beta-only.
- **Launch traffic (v2 only).** `release.js` sends one ping per visit of `https://app.mapkoon.com/v2/` (never `/beta/`, localhost, `navigator.webdriver` or a browser with beta Admin Mode unlocked; once per tab via `sessionStorage.mk_visit`) to the worker's `/hit`: only the referrer's site as a bucket (reddit / x / tiktok / instagram / facebook / mapkoon / other / direct), the `?src=` tag and whether the user agent matches `Tesla|QtCarBrowser`. The worker keeps daily totals only (KV `hit:<day>:<shard>`; no IP, cookie or identifier); MK Admin's 📈 Live v2 Launch Traffic card reads them from `/admin/traffic`. Never add anything that identifies the visitor to it.
- The data bots (snow removal, Quebec POIs) write the same file to `v2/data/` and `beta/data/`.

## Working on the app (`beta/`)

### Always test locally
1. Serve the repo root on port 8080 (e.g. `npx --yes http-server . -p 8080 -c-1 -s` from the repo root, run in the background; `python` is not installed on this machine) and open **http://localhost:8080/beta/** — the app being worked on lives in `beta/` (the public one in `v2/`); `http://localhost:8080` is the repo root.
2. Open it in Playwright (or the browser tools) with a **1280x800** viewport (Tesla touchscreen).
   **Always headed:** every Playwright run (tests, visual checks, screenshots) launches Chromium with `headless: false`, so the window shows live on screen. Never run headless.
   - Node scripts: use `tools/pw.js` (`const {launch}=require('C:/Users/mwattar/tessynav.github.io/tools/pw.js'); const {browser,context,page}=await launch({viewport:{width:1280,height:800}})`). It forces `headless:false` on Chrome. If a script calls `chromium.launch` / `launchPersistentContext` directly, pass `headless:false`.
   - Playwright MCP (`mcp__playwright__*`): it is configured as `npx -y @playwright/mcp@latest` with no `--headless` flag, so it is headed. Don't add `--headless`.
3. Pan the map to both reference spots and screenshot each:
   - **Place du Commerce** — 45.4685, -73.5415
   - **Boul. René-Lévesque** — 45.4620, -73.5480
   Save screenshots under `.playwright-mcp/` (the only folder Playwright may write to; it is not committed).
   To pan: `TN.app.map.jumpTo({center:[lng,lat],zoom:17.5,pitch:60})`, or set `localStorage.lastPos=[lng,lat]` and reload to start there.
4. Look at the screenshots yourself and judge them visually. Don't rely only on console output or code reasoning. Check buildings, roofs, roads, signs and labels for artifacts.

### Cache-busting (`?v=`)
- Before pushing, bump the `?v=N` query in `beta/index.html` **only** for the `.js` files you actually changed (N → N+1).
- Never bump files you did not modify.

### Pushing
- Push to `main` once the screenshots look right.
- Commit messages follow the existing style: `module vN: what changed` (e.g. `buildings v56, names v39: ...`).

## Mandatory "Think-Ahead & Visual Self-Audit" Protocol
Follow this on every coding task, before committing and before saying it is done.

### 1. Anticipate real-world edge cases before coding
When changing 3D placement, roads, signs, cars or UI cards, never assume a simple 2-lane street. Check each of these explicitly:
- Multi-lane divided boulevards: Boul. Robert-Bourassa at Notre-Dame (45.4988, -73.5595), two carriageways about 60 m apart.
- Elevated and sunken highway splits: Turcot Interchange (around 45.4740, -73.5850).
- Acute curves and sharp forks.
- Night Mode (e.g. `?sunTime=22:00`).
- Winter Snow Mode (`?snowsim=1&weather=heavy_snow&ground=snow&sunTime=13:00`).
- The 1280×800 Tesla touchscreen layout: cards, buttons and labels must fit without clipping or overlap.

### 2. Mandatory visual screenshot inspection (`headless: false`)
- After every visual or 3D change, take headed Playwright screenshots at 1280×800, saved under `.playwright-mcp/`.
- Open each screenshot image and look at it yourself. Check for overlapping geometry, objects floating or misplaced on roads or roofs, clipped text, and sideways cars.
- Fix any defect you find, and screenshot again, before reporting completion.

### 3. Zero-error and cache-bust gate (every push to `main`)
- Zero `console.error` messages and zero `404` responses. An outside service failing (e.g. an Overpass 504) is not our error, but say so in the report.
- The `?v=` query in `beta/index.html` is bumped for every `.js` file the push changes, and only for those.

## Mandatory "Entire-Map Sibling Sweep & Visual Inspection" Protocol
Follow this on every task, together with the protocol above.

### 1. Sweep every sibling feature across the entire map
- Never fix one isolated spot. When a placement or visual problem is found on one map prop, audit the same rule on all related props and apply the fix to every one that shares it: traffic signals, speed-camera and plate-reader poles, bus stops, streetlamps, trees, road splits, bridges, and all 3D car models.
- Check each fix in the four kinds of places it must hold:
  - **Downtown:** Boul. Robert-Bourassa at Notre-Dame (45.4988, -73.5595).
  - **Highways:** Turcot Interchange (around 45.4740, -73.5850).
  - **Bridges:** Samuel-De Champlain Bridge (deck middle 45.46905, -73.51599, from `TN.BRIDGES`).
  - **Residential:** Île-des-Sœurs (Boul. René-Lévesque, 45.4620, -73.5480).

### 2. Inspect your own headed Playwright screenshots (1280×800, `headless: false`)
- Screenshot each of the four places above at 1280×800 under `.playwright-mcp/`, then open every image and look at it yourself.
- Look for any object standing on asphalt or inside a building footprint, clipped or overlapping text, and dropped or stuttering frames.
- Fix every sibling issue found, re-screenshot, and only then report completion.
