#!/usr/bin/env node
/* MapKoon: Montreal snow loading (Planif-Neige API v1.1) -> v2/data/montreal-snow.json
   Run by .github/workflows/update-mtl-snow.yml every 15 minutes. Node 20, no packages.

   - The city's REST API (Street-Snow-Removal-API 1.1.0):
       production  https://api.montreal.ca/api/public-works/operations/snow-removal/v1/street-planning
       acceptance  https://api.accept.montreal.ca/api/public-works/operations/snow-removal/v1/street-planning
     GET ?fromDate=YYYY-MM-DDTHH:MM:SSZ&limit=&offset=&apikey=<key>; at most one query every 5 minutes per key,
     40 calls (pages of up to 2,500) per 5 minutes. Items: {streetSideId, state, stateName, startsAt, endsAt, updatedAt}.
     state: 0 snow covered, 1 plowed (done), 2 scheduled, 3 to be rescheduled (new dates), 4 rescheduled (date to come),
     5 loading now, 9 awaiting information, 10 none.
   - The key comes only from the repository's secrets (MTL_SNOW_TOKEN, and MTL_SNOW_CONSUMER_ID), never from the app.
   - Production first. With no street side scheduled or being loaded there (no storm), the acceptance (simulation)
     endpoint, so the data's shape can be checked; that file is marked "src":"sim" and the app does not show it to drivers.
   - Each street side (streetSideId = COTE_RUE_ID) gets its curb line from the season's static "Géobase double"
     (the city says to use the static copy for the season, not the live one), kept in .cache/ between runs.
   - Writes the file only when the data changed (not for the fetch time alone).

   Local test without a key:  node scripts/fetch-mtl-snow.mjs --sample=-73.5622,45.5017[;-73.5612,45.4947] [--geobase=path/to/gbdouble.json]
   writes a realistic sample ("src":"sample") around that point from the real street sides. */
import fs from 'node:fs';
import path from 'node:path';

const OUT = 'v2/data/montreal-snow.json';
const CACHE = '.cache';
const API = {
  prod: 'https://api.montreal.ca/api/public-works/operations/snow-removal/v1/street-planning',
  sim: 'https://api.accept.montreal.ca/api/public-works/operations/snow-removal/v1/street-planning',
};
const GEOBASE_PKG = 'https://donnees.montreal.ca/api/3/action/package_show?id=geobase-double-statique';
const KEEP = new Set([0, 1, 2, 3, 4, 5]);
const ACTIVE = new Set([2, 3, 4, 5]);
const MAX_IDLE = 15000;   /* inactive sides kept (the newest): the file stays a few MB after a storm */
const arg = n => { const a = process.argv.find(s => s.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };
const log = (...a) => console.log('[mtl-snow]', ...a);

/* ---------- the season's street sides ---------- */
async function getRedirected(url) {
  /* donnees.montreal.ca answers downloads with a redirect to a signed storage link; follow it by hand
     (some clients carry headers across that the storage refuses) */
  let r = await fetch(url, { redirect: 'manual' });
  for (let i = 0; i < 4 && r.status >= 300 && r.status < 400; i++) r = await fetch(r.headers.get('location'), { redirect: 'manual' });
  if (!r.ok) throw new Error('download HTTP ' + r.status + ' ' + url);
  return r;
}
async function geobaseResource() {
  const r = await fetch(GEOBASE_PKG);
  if (!r.ok) throw new Error('package_show HTTP ' + r.status);
  const res = (await r.json()).result.resources.filter(x => /geojson/i.test(x.format));
  /* the newest season: "Géobase double - 2026-2027" */
  res.sort((a, b) => (b.name.match(/(\d{4})-\d{4}/) || [0, 0])[1] - (a.name.match(/(\d{4})-\d{4}/) || [0, 0])[1]);
  if (!res.length) throw new Error('no GeoJSON resource');
  return { id: res[0].id, name: res[0].name, url: res[0].url };
}
/* compact index: id -> [side (1 right / -1 left), street, compass side, flat lng,lat (5 decimals)] */
function indexGeobase(gj) {
  const idx = {};
  for (const f of gj.features || []) {
    const p = f.properties || {}, g = f.geometry; if (!g || p.COTE_RUE_ID == null) continue;
    const lines = g.type === 'MultiLineString' ? g.coordinates : g.type === 'LineString' ? [g.coordinates] : [];
    const L = lines.reduce((a, b) => (b.length > a.length ? b : a), []);   /* (a few have 2 to 5 parts: the longest) */
    if (L.length < 2) continue;
    const flat = []; for (const c of L) { const x = +c[0].toFixed(5), y = +c[1].toFixed(5); if (flat.length && flat[flat.length - 2] === x && flat[flat.length - 1] === y) continue; flat.push(x, y); }
    if (flat.length < 4) continue;
    idx[p.COTE_RUE_ID] = [/^d/i.test(p.COTE || '') ? 1 : -1, [p.TYPE_F, p.NOM_VOIE].filter(Boolean).join(' ').trim(), compassSide(L)];
    idx[p.COTE_RUE_ID].push(flat);
  }
  return idx;
}
/* each side's line is drawn with its curb on the left (checked: 95% of 20,000 pairs), so the curb faces the left normal */
function compassSide(L) {
  const a = L[0], b = L[L.length - 1], k = Math.cos(a[1] * Math.PI / 180);
  const dx = (b[0] - a[0]) * k, dy = b[1] - a[1];
  if (!dx && !dy) return '';
  const nb = (Math.atan2(-dy, dx) * 180 / Math.PI + 360) % 360;   /* bearing of the left normal (-dy, dx), clockwise from north */
  return ['N', 'E', 'S', 'W'][Math.round(nb / 90) % 4];
}
async function loadGeobase() {
  const local = arg('geobase');
  if (local) { log('geobase from', local); return indexGeobase(JSON.parse(fs.readFileSync(local, 'utf8'))); }
  fs.mkdirSync(CACHE, { recursive: true });
  const file = path.join(CACHE, 'gbdouble-index.json');
  let res = null;
  try { res = await geobaseResource(); } catch (e) { log('geobase lookup failed:', e.message); }
  if (fs.existsSync(file)) {
    const c = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!res || c.res === res.id) { log('geobase from cache:', c.name); return c.idx; }
  }
  if (!res) throw new Error('no geobase');
  log('downloading', res.name);
  const gj = await (await getRedirected(res.url)).json();
  const idx = indexGeobase(gj);
  fs.writeFileSync(file, JSON.stringify({ res: res.id, name: res.name, idx }));
  log('geobase:', Object.keys(idx).length, 'street sides');
  return idx;
}

/* ---------- the planning ---------- */
const iso = d => d.toISOString().replace(/\.\d+Z$/, 'Z');
async function fetchPlanning(env, keys) {
  const from = iso(new Date(Date.now() - 5 * 86400000));   /* changes over the last 5 days: a storm's whole operation */
  for (const key of keys) {
    const items = []; let offset = 0, status = 0;
    for (let page = 0; page < 30; page++) {
      const u = API[env] + '?fromDate=' + encodeURIComponent(from) + '&limit=2500&offset=' + offset + '&apikey=' + encodeURIComponent(key);
      const h = { accept: 'application/json' };
      if (process.env.MTL_SNOW_CONSUMER_ID) h['x-consumer-id'] = process.env.MTL_SNOW_CONSUMER_ID;
      let r;
      try { r = await fetch(u, { headers: h, signal: AbortSignal.timeout(60000) }); } catch (e) { log(env, 'network:', e.message); status = -1; break; }
      status = r.status;
      if (r.status === 204) break;
      if (!r.ok) { log(env, 'HTTP', r.status, (await r.text()).slice(0, 200).replace(/apikey=[^&\s"]+/gi, 'apikey=***')); break; }
      const j = await r.json(), got = j.items || [];
      items.push(...got);
      const total = j.paging && j.paging.totalCount;
      offset += got.length;
      if (!got.length || (total != null && offset >= total) || got.length < 2500) break;
    }
    if (status === 200 || status === 204) return { ok: true, items };
    if (status !== 401 && status !== 403) return { ok: false, items: [] };
    /* (refused: the other secret may be the key) */
  }
  return { ok: false, items: [] };
}
const active = items => items.some(i => ACTIVE.has(i.state));

/* ---------- the file ---------- */
function build(src, items, idx) {
  const now = Date.now(), rows = [], miss = [];
  /* the newest update per side */
  const last = new Map();
  for (const it of items) {
    const o = last.get(it.streetSideId);
    if (!o || (it.updatedAt || '') >= (o.updatedAt || '')) last.set(it.streetSideId, it);
  }
  /* (Dec 23) inactive sides too (0 snow covered, 1 done; changed in the last 5 days), drawn slate in the app so the curbs show the
     city's status between storms as well (before, they were left out and a quiet night gave an empty file); at most MAX_IDLE, the newest */
  const idle = [...last.values()].filter(i => i.state === 0 || i.state === 1).sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  const drop = new Set(idle.slice(MAX_IDLE).map(i => i.streetSideId));
  for (const it of last.values()) {
    if (!KEEP.has(it.state) || drop.has(it.streetSideId)) continue;
    const end = it.endsAt ? Date.parse(it.endsAt) : null;
    if ((it.state === 2 || it.state === 3) && end && now - end > 6 * 3600000) continue;   /* window long over */
    const g = idx[it.streetSideId]; if (!g) { miss.push(it.streetSideId); continue; }
    rows.push([it.streetSideId, it.state, it.startsAt || null, it.endsAt || null, g[0], g[1], g[2], g[3]]);
  }
  if (miss.length) log(miss.length, 'sides not in the geobase, e.g.', miss.slice(0, 5).join(', '));
  rows.sort((a, b) => a[0] - b[0]);
  const upd = items.reduce((m, i) => (i.updatedAt && i.updatedAt > m ? i.updatedAt : m), '');
  return {
    v: 1, src,
    about: 'Ville de Montreal Planif-Neige (API 1.1) and Geobase double. Rows: [COTE_RUE_ID, state (0 snow covered, 1 plowed, 2 scheduled, 3 to be rescheduled, 4 rescheduled, 5 loading), startsAt, endsAt, COTE (1 right, -1 left), street, compass side of the curb, [lng,lat,...]]. Posted street signs always prevail.',
    updated: upd || null, fetched: iso(new Date()), n: rows.length, s: rows,
  };
}
function write(out) {
  const old = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : null;
  const same = old && JSON.stringify({ ...old, fetched: 0 }) === JSON.stringify({ ...out, fetched: 0 });
  if (same) { log('no change'); return false; }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(out) + '\n');
  log('wrote', OUT, out.src, out.n, 'street sides', (fs.statSync(OUT).size / 1024).toFixed(0) + ' kB');
  return true;
}

/* a realistic sample around a point: tonight's loading scheduled 19:00-07:00 (Montreal) on most sides within 450 m,
   some being loaded now and some done, from the real street sides */
function sample(idx, at) {
  /* one or more points: --sample=lng,lat[;lng,lat...] */
  const pts = at.split(';').map(p => p.split(',').map(Number)), k = Math.cos(pts[0][1] * Math.PI / 180), items = [];
  /* Montreal time in winter is UTC-5: 19:00 there is 00:00 UTC the next day */
  const now = new Date(), y = now.getUTCFullYear(), m = now.getUTCMonth(), dd = now.getUTCDate() - (now.getUTCHours() < 5 ? 1 : 0);
  const start = new Date(Date.UTC(y, m, dd, 19 + 5)), end = new Date(Date.UTC(y, m, dd + 1, 7 + 5));
  const ls = new Date(Math.floor(Date.now() / 3600000) * 3600000 - 2 * 3600000), le = new Date(ls.getTime() + 12 * 3600000);
  let n = 0;
  for (const id in idx) {
    const f = idx[id][3]; let near = false;
    for (let i = 0; i < f.length && !near; i += 2) for (const [lng, lat] of pts) if (Math.hypot((f[i] - lng) * k * 111320, (f[i + 1] - lat) * 111320) < 450) { near = true; break; }
    if (!near) continue;
    const h = (+id * 2654435761) % 100;   /* a fixed pseudo-random mix */
    const state = h < 45 ? 2 : h < 60 ? 5 : h < 72 ? 1 : h < 80 ? 4 : h < 88 ? 3 : 0;
    const s = state === 5 || state === 1 ? ls : start, e = state === 5 || state === 1 ? le : end, none = state === 4 || state === 0;
    items.push({ streetSideId: +id, state, startsAt: none ? null : iso(s), endsAt: none ? null : iso(e), updatedAt: iso(new Date(Date.now() - (n++ % 90) * 60000)) });
  }
  return items;
}

async function main() {
  const at = arg('sample');
  if (at) { const idx = await loadGeobase(); write(build('sample', sample(idx, at), idx)); return; }
  const keys = [process.env.MTL_SNOW_TOKEN, process.env.MTL_SNOW_CONSUMER_ID].filter(Boolean);
  if (!keys.length) { log('no MTL_SNOW_TOKEN / MTL_SNOW_CONSUMER_ID secret: nothing to do'); return; }
  const prod = await fetchPlanning('prod', keys);
  log('production:', prod.ok ? prod.items.length + ' changes' : 'failed');
  let src = 'prod', items = prod.items;
  if (!prod.ok || !active(prod.items)) {
    const sim = await fetchPlanning('sim', keys);
    log('simulation:', sim.ok ? sim.items.length + ' changes' : 'failed');
    if (sim.ok && active(sim.items)) { src = 'sim'; items = sim.items; }
    else if (!prod.ok) { log('no data from either: file left as it is'); console.log('::warning::Planif-Neige: no answer from production or simulation (key refused or API down)'); return; }
  }
  write(build(src, items, await loadGeobase()));
}
main().catch(e => { console.error('[mtl-snow]', e); process.exitCode = 1; });
