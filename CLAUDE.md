# CLAUDE.md

## Working on v2 (the live app at `v2/`)

### Always test locally
1. Serve the repo root on port 8080 (e.g. `npx --yes http-server . -p 8080 -c-1 -s` from the repo root, run in the background; `python` is not installed on this machine) and open **http://localhost:8080/v2/** — the app lives in `v2/`; `http://localhost:8080` is the repo root.
2. Open it in Playwright (or the browser tools) with a **1280x720** viewport.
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
- Before pushing, bump the `?v=N` query in `v2/index.html` **only** for the `.js` files you actually changed (N → N+1).
- Never bump files you did not modify.

### Pushing
- Push to `main` once the screenshots look right.
- Commit messages follow the existing style: `module vN: what changed` (e.g. `buildings v56, names v39: ...`).
