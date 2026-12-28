// Shared Playwright launcher for local test scripts: always a visible (headed) Chrome window,
// so the browser can be watched live while a test runs. See CLAUDE.md, "Always test locally".
//
//   const {launch} = require('C:/Users/mwattar/tessynav.github.io/tools/pw.js');
//   const {browser, context, page} = await launch({viewport:{width:1280,height:800}});
//
// Options are passed on to browser.newContext(); `launch` options (other than headless) go in opts.launch.
const fs = require('fs'), path = require('path');

function findPlaywright() {
  try { return require('playwright'); } catch (e) {}
  // Not installed in the repo: use the copy npx keeps for @playwright/mcp.
  const root = path.join(process.env.LOCALAPPDATA || '', 'npm-cache', '_npx');
  const dirs = fs.existsSync(root) ? fs.readdirSync(root) : [];
  for (const d of dirs) {
    const p = path.join(root, d, 'node_modules', 'playwright');
    if (fs.existsSync(p)) return require(p);
  }
  throw new Error('playwright not found: run `npx -y @playwright/mcp@latest --help` once, or `npm i -g playwright`');
}

const { chromium } = findPlaywright();

async function launch(opts = {}) {
  const { launch: lo = {}, ...ctxOpts } = opts;
  const browser = await chromium.launch({ channel: 'chrome', slowMo: 0, ...lo, headless: false });
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, ...ctxOpts });
  const page = await context.newPage();
  return { browser, context, page, chromium };
}

module.exports = { launch, chromium };
