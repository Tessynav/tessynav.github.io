#!/usr/bin/env node
/* make-promo-videos.mjs: films MapKoon's showcase videos and the campaign stills straight from the live beta, then edits the videos to post.

     node scripts/make-promo-videos.mjs                      everything: film, edit, stills, and a copy of the vertical videos in MK Admin
     node scripts/make-promo-videos.mjs --only=02            one scene (01, 02, 03, curbs: the snow-curb picture; 04: the feature tour, edit only)
     node scripts/make-promo-videos.mjs --size=tall          tall (1080x1920), wide (1280x800) or still (2560x1600 JPEGs)
     node scripts/make-promo-videos.mjs --edit-only          only the edit, from the masters already filmed (new text, new timings)
     node scripts/make-promo-videos.mjs --no-edit            only the filming
     node scripts/make-promo-videos.mjs --size=still --at=2,8    drafts at these seconds, to look at a scene quickly
     node scripts/make-promo-videos.mjs --url=http://localhost:8080/beta/   --site=../tessynav-site

   Written to promo-videos/: NN-name.mp4 (vertical, to post), NN-name-wide.mp4, 04-feature-tour-60fps.mp4, stills/*.jpg; the masters in
   promo-videos/raw/ (not committed). The 4 vertical videos are copied to tessynav-site/admin/media/ (MK Admin → Campaign, Saturday cards).

   - The page runs on a clock of our own. While filming it only moves one picture's time (1/60 s on a vertical film) however long the picture
     takes to draw, so the film is perfectly smooth on any computer (allow about 2 minutes a film).
   - Chrome's own H.264 encoder makes the masters; the MP4 file around them is written here (mp4()).
   - The edit (edit()): the opening hook, captions and the ending card mapkoon.com are drawn by Chrome and burned in by ffmpeg, 15 s, H.264 High,
     MapKoon's song (assets/mapkoon-custom-music.mp3, AAC 128 kb/s; a silent track without it), under 15 MB, for TikTok, Reels, Shorts, X, iPhone and Android. ffmpeg is found on the PATH, in FFMPEG, or fetched
     once (ffmpeg-static) into ~/.cache/mapkoon-ffmpeg.
   - The car is driven by made-up GPS positions along a real route. The app's own servers are never called (no trip, report or statistic is
     saved from a filming run); the map, the traffic and the route are the live ones. Scene 01 shows the app's example snow statuses (snowsim)
     and says so in its credit line.
   - Late in the evening the roads are clear and the trip bar is all green. Scene 02 then paints a typical rush hour on the bar and says so
     in the console; film it on a weekday around 17:00 to have the real thing. */
import {createRequire} from 'node:module';
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const {chromium} = require(path.join(ROOT, 'tools', 'pw.js'));
const ARG = Object.fromEntries(process.argv.slice(2).map(a => { const m = /^--([\w-]+)(?:=(.*))?$/.exec(a); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const BASE = String(ARG.url || 'https://app.mapkoon.com/beta/'), OUT = path.resolve(String(ARG.out || path.join(ROOT, 'promo-videos')));
const SECS = +(ARG.secs || 15), RAW = path.join(OUT, 'raw'), SITE = path.resolve(String(ARG.site || path.join(ROOT, '..', 'tessynav-site')));
let FPS = 30;   /* set for each film by its size: the vertical masters are filmed at 60 (the feature tour is 60 fps, the others are cut to 30) */
const CREDIT = 'mapkoon.com  ·  © OpenStreetMap contributors, OpenMapTiles, Mapbox, TomTom, Ville de Montréal';

/* css size x scale = the film's size. The films are masters (promo-videos/raw/, not committed) at a high bitrate: edit() makes the files to post */
const SIZES = {
  tall: {w: 720, h: 1280, k: 1.5, rate: 30e6, fps: 60, suffix: ''},
  wide: {w: 1280, h: 800, k: 1, rate: 14e6, fps: 30, suffix: '-wide'},
  still: {w: 1280, h: 800, k: 2, fps: 30}
};

/* ---------- the 3 scenes ----------
   cam: [second, lng, lat, zoom, pitch, bearing]: the camera glides through these. drive: the car follows a route, the app's own camera behind it. */
const SCENES = [
  {id: '01', name: '01-montreal-3d-winter', query: 'sunTime=14:30&weather=heavy_snow&ground=snow&snowsim=1', at: [-73.55745, 45.49615], snowSim: true, credit: 'Example snow statuses  ·  ' + CREDIT,
    cam: {
      wide: [[0, -73.5668, 45.5021, 15.6, 60, 122], [5, -73.5630, 45.4996, 16.0, 60, 138], [10, -73.5592, 45.4968, 16.9, 60, 130], [15, -73.5589, 45.4962, 17.9, 64, 112]],
      tall: [[0, -73.5668, 45.5021, 15.6, 58, 122], [5, -73.5630, 45.4996, 16.0, 58, 138], [10, -73.5592, 45.4968, 16.9, 58, 130], [15, -73.5589, 45.4962, 17.7, 61, 112]]
    },
    show: ['.tn-rem'], train: {at: [-73.5600, 45.4967], t: 12.5},   /* a train of the REM's own timetable passes there at that second */
    stills: {'montreal-winter': 9.6, 'rem-griffintown': 14.8}},
  {id: '02', name: '02-night-drive-taillights', query: 'sunTime=21:30&weather=clear&ground=snow', at: [-73.5594, 45.4925], show: ['#tn-bar'],
    drive: {from: [-73.5594, 45.4925], to: [-73.5601, 45.5008], name: 'Square Victoria', turn: 'Notre-Dame', before: 105, kmh: 46}, rushHour: true, chase: {wide: [1.15, 4], tall: [1.75, 5, 0.34]},
    stills: {'night-drive': 6.6}},
  {id: '03', name: '03-rocco-costco-arrival', query: 'sunTime=12:30&weather=sunny', at: [-73.5561, 45.4899], show: ['#tn-bar', '#tn-rarr'],
    chase: {tall: [0, 0, 0.16]},
    drive: {from: [-73.5561, 45.4899], to: [-73.55341, 45.48594], name: 'Costco Wholesale', sub: '300 Rue Bridge, Montréal', types: ['warehouse_store'], end: 95, kmh: 42},
    stills: {'rocco-costco': 13}},
  /* a picture only: the snow-loading status on the curbs. The statuses are the app's own simulation (in summer, or on a quiet night, there is
     nothing to see), in the colours used for the City's real data, and the picture says it is an example. */
  {id: 'curbs', name: 'snow-curbs', query: 'sunTime=13:00&weather=heavy_snow&ground=snow&snowsim=1', at: [-73.5745, 45.5195], stillOnly: true, credit: 'Example statuses  ·  ' + CREDIT, snowSim: true,
    cam: {wide: [[0, -73.57462, 45.5194, 19.5, 66, 305], [1, -73.57462, 45.5194, 19.5, 66, 305]]}, stills: {'snow-curbs': 1}}
];

/* ---------- in the page, before anything else: a clock we can hold ---------- */
function clockInit() {
  const N = {now: performance.now.bind(performance), raf: window.requestAnimationFrame.bind(window), D: Date};
  let T = N.now(), held = false, last = T, id = 1, F = [];
  let base = N.D.now() - T; timers = new Map();
  performance.now = () => held ? T : Math.max(T, N.now() + skew);
  let skew = 0;
  class D2 extends N.D { constructor(...a) { if (a.length) super(...a); else super(base + performance.now()); } static now() { return Math.floor(base + performance.now()); } }
  window.Date = D2;
  window.requestAnimationFrame = f => { F.push([++id, f]); return id; };
  window.cancelAnimationFrame = i => { F = F.filter(x => x[0] !== i); };
  const add = (f, ms, a, every) => { timers.set(++id, {f, a, at: performance.now() + Math.max(0, +ms || 0), every: every ? Math.max(4, +ms || 0) : 0}); return id; };
  window.setTimeout = (f, ms, ...a) => add(f, ms, a, false);
  window.setInterval = (f, ms, ...a) => add(f, ms, a, true);
  window.clearTimeout = window.clearInterval = i => { timers.delete(i); };
  const call = (f, a) => { try { typeof f === 'function' ? f(...a) : (0, eval)(f); } catch (e) { console.error(e); } };
  const tick = () => {
    for (const [i, t] of [...timers].filter(x => x[1].at <= T).sort((a, b) => a[1].at - b[1].at)) {
      if (!timers.has(i)) continue;
      if (t.every) t.at = Math.max(t.at + t.every, T - t.every); else timers.delete(i);
      call(t.f, t.a);
    }
    const q = F; F = []; for (const [, f] of q) call(f, [T]);
  };
  const loop = () => { if (!held) { T = Math.max(T, N.now() + skew); tick(); } N.raf(loop); };
  N.raf(loop);
  window.__clock = {
    hold() { held = true; },
    shift(ms) { base += ms; },
    /* one picture further: timers, the app's frame, then the CSS animations */
    step(ms) {
      T += ms; tick();
      for (const a of document.getAnimations()) { try { if (a.playState === 'running') a.pause(); if (a.__k || a.playState === 'paused') { a.__k = 1; a.currentTime = (a.currentTime || 0) + ms; const e = a.effect && a.effect.getComputedTiming().endTime; if (isFinite(e) && a.currentTime >= e) a.finish(); } } catch (e) {} }
    },
    painted: () => new Promise(r => N.raf(() => N.raf(r)))
  };
}

/* ---------- in the page: the director ---------- */
function director() {
  const D2R = Math.PI / 180, P = window.__promo = {};
  { const u = TN.Rem.prototype.update; TN.Rem.prototype.update = function (...a) { P.rem = this; return u.apply(this, a); }; }
  P.idle = () => { const S = TN.app.scene, n = TN.app.net; return !n.job && !n.inAdd && !S.job && !S.fin && TN.app.map.areTilesLoaded(); };
  /* a smooth curve through the camera's points (cubic Hermite, so the speed never jumps), eased in and out */
  P.cam = (K, t) => {
    const end = K[K.length - 1][0];
    t = Math.max(0, Math.min(end, t));
    let i = 0; while (i < K.length - 2 && K[i + 1][0] <= t) i++;
    const a = K[i], b = K[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, m = (j, k) => j <= 0 || j >= K.length - 1 ? (j <= 0 ? (K[1][k] - K[0][k]) / (K[1][0] - K[0][0]) : 0) : (K[j + 1][k] - K[j - 1][k]) / (K[j + 1][0] - K[j - 1][0]);
    const v = k => (2 * u ** 3 - 3 * u * u + 1) * a[k] + (u ** 3 - 2 * u * u + u) * h * m(i, k) + (-2 * u ** 3 + 3 * u * u) * b[k] + (u ** 3 - u * u) * h * m(i + 1, k);
    TN.app.map.jumpTo({center: [v(1), v(2)], zoom: v(3), pitch: v(4), bearing: v(5), padding: {top: 0, bottom: 0, left: 0, right: 0}}); TN._draw = true;
  };
  /* the page's clock is moved so that, "t" seconds into the film, a train of the real timetable (between 16:30 and 18:30) is at that point */
  P.train = async ({at, t}, lead) => {
    for (let i = 0; i < 60 && !(P.rem && P.rem.sch); i++) await new Promise(r => setTimeout(r, 250));
    const R = P.rem; if (!R || !R.sch) return null; const q = TN.toLocal(at[0], at[1]); let best = null;
    for (const tr of R.sch.trips) for (let ts = 59400; ts < 66600; ts += 2) { const p = R.schedAt(tr, ts); if (!p || p.v < 4) continue; const w = TN.Rem.pathAt(tr.sh, p.d), d = Math.hypot(w.x - q[0], w.z - q[1]); if (!best || d < best.d) best = {d, ts}; }
    if (!best || best.d > 80) return null;
    const d = new Date(), now = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000; __clock.shift((best.ts - t - lead - now) * 1000); R.scanT = 0; R.nearTrips = null;
    return Math.floor(best.ts / 3600) + ':' + String(Math.floor(best.ts / 60) % 60).padStart(2, '0');
  };
  P.route = async d => {
    const N = TN.nav; N.goNext = true; await N.pick({name: d.name, sub: d.sub, types: d.types, lng: d.to[0], lat: d.to[1]});
    for (let i = 0; i < 80 && !(N.active && N.route); i++) await new Promise(r => setTimeout(r, 250));
    const R = N.route; if (!N.active || !R) return null;
    const T = R.steps.filter(s => s.type !== 'depart' && s.type !== 'arrive' && /left|right/.test(s.mod || '')), turns = T.map(s => s.at);
    const t0 = (T.find(s => d.turn && (s.name || '').includes(d.turn)) || T.find(s => s.at > 60) || {}).at;
    P.s0 = d.end ? Math.max(0, R.L - d.end) : Math.max(0, (t0 || 200) - d.before);
    P.turns = turns; P.d = d; return {km: R.L / 1000, from: P.s0, steps: R.steps.map(s => [s.type, s.mod, Math.round(s.at), s.name || ''])};
  };
  const at = s => {
    const R = TN.nav.route || P.R; P.R = R; s = Math.max(0, Math.min(R.L - 0.5, s)); let k = 0; while (k < R.cum.length - 2 && R.cum[k + 1] < s) k++;
    const u = (s - R.cum[k]) / ((R.cum[k + 1] - R.cum[k]) || 1), a = R.pts[k], b = R.pts[k + 1], m = (R.sm && R.sm[k]) || [0, 0, 0], q = TN.fromLocal(a[0] + (b[0] - a[0]) * u + m[1], a[1] + (b[1] - a[1]) * u + m[2]);
    return [q[0], q[1], (Math.atan2(b[0] - a[0], -(b[1] - a[1])) / D2R + 360) % 360];
  };
  /* the chase camera: the app's own, closer to the car and lower (the tail lights fill more of the picture);
     up: where the car stands on a vertical film (0.3: 65 % of the way down), above the phone apps' captions and Rocco's card */
  P.chase = ([dz, dp, up]) => { const m = TN.app.map, j = m.jumpTo.bind(m); m.jumpTo = v => j({...v, zoom: v.zoom + dz, pitch: Math.min(80, v.pitch + dp), padding: up == null ? v.padding : {top: Math.round(m.transform.height * up), bottom: 0, left: 0, right: 0}}); };
  /* from the air: the app paints the live traffic flat over the picture, so it showed through the towers. The same lines are laid on the roads
     as strips of the 3D scene instead, and the buildings hide them */
  P.traffic = done => {
    const map = TN.app.map, net = TN.app.net, seen = P.tf = P.tf || new Map();
    for (const f of map.querySourceFeatures('tn-traffic', {sourceLayer: 'traffic', filter: ['in', ['get', 'congestion'], ['literal', ['moderate', 'heavy', 'severe']]]})) {
      const g = f.geometry, L = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [];
      for (const l of L) seen.set(l[0].concat(l[l.length - 1]).map(v => v.toFixed(5)).join() + l.length, [f.properties.congestion, l]);
    }
    if (!done) return;
    const G = TN.geo();
    for (const [c, l] of seen.values()) {
      const col = new THREE.Color(TN.TRAFFIC_COL[c]), q = [], pts = l.map(p => TN.toLocal(p[0], p[1]));
      for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let k = i ? 1 : 0; k <= n; k++) q.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
      if (q.length < 2) continue;
      const N = TN.normals(q), y = q.map((p, i) => { let h = 0, bd = 1e9; net.near(p[0], p[1], 12, (w, j) => { if (w.tun) return; const r = TN.seg(w, j, p[0], p[1]); if (r.d > 9 || Math.abs(r.tx * N[i][1] - r.tz * N[i][0]) < 0.9 || r.d >= bd) return; bd = r.d; h = w.hs ? w.hs[j] + (w.hs[j + 1] - w.hs[j]) * r.u : (w.br && w.H) || 0; }); return bd < 1e9 ? h + 0.35 : null; });   /* (null: a street underground, nothing to paint) */
      const at = (i, o) => [q[i][0] + N[i][0] * o, y[i], q[i][1] + N[i][1] * o];
      for (let i = 0; i < q.length - 1; i++) if (y[i] != null && y[i + 1] != null) TN.quad(G, at(i, -1.8), at(i + 1, -1.8), at(i + 1, 1.8), at(i, 1.8), [col.r, col.g, col.b]);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(G.c, 3)); g.setIndex(G.i);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8})); m.frustumCulled = false;
    TN.sceneInst.three.scene.add(m); map.setLayoutProperty('tn-traffic', 'visibility', 'none'); return seen.size;
  };
  /* at night: a lamp or a traffic light passing right in front of the lens would flare over half the picture; its glow fades out there */
  P.lens = () => {
    const S = TN.sceneInst, g = S.mats && S.mats.glow; if (!g) return; const U = {value: 1}, old = g.onBeforeCompile, key = g.customProgramCacheKey ? g.customProgramCacheKey() : '';
    g.onBeforeCompile = function (sh, r) { if (old) old.call(this, sh, r); sh.uniforms.pW = U;
      sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying float pD;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\npD = gl_Position.w;');
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float pW;\nvarying float pD;\nvoid main() {').replace(/}\s*$/, 'gl_FragColor *= smoothstep(0.75, 1.25, pD / pW);\n}'); };
    g.customProgramCacheKey = () => key + 'lens'; g.needsUpdate = true;
    const v = new THREE.Vector4(); P.focus = () => { const c = S.car3d; if (c) { v.set(c.position.x, c.position.y, c.position.z, 1).applyMatrix4(S.three.camera.projectionMatrix); if (v.w > 0) U.value = v.w; } };
  };
  /* the driver: slows down for turns (brake lights), then for the destination */
  P.v = 0;
  const target = s => {
    let v = P.d.kmh / 3.6; for (const t of P.turns) { const d = t - s; if (d > -9 && d < 60) v = Math.min(v, Math.sqrt(5.6 ** 2 + 2 * 1.9 * Math.max(0, d - 4))); }
    if (P.d.end) v = Math.min(v, Math.sqrt(2 * 1.5 * Math.max(0, P.R.L - 4 - s))); return v;
  };
  P.park = () => { P.s = P.s0; P.v = 0; const q = at(P.s), N = TN.nav; let k = 0; while (N.route.cum[k + 1] < P.s) k++; N.idx = k; N.ps = null; N.pi = k; const f = () => window.__fix(q[0], q[1], 0, q[2]); f(); P.hold = setInterval(f, 1000); };
  P.go = moving => { clearInterval(P.hold); if (moving) P.v = target(P.s); P.acc = 1000; };
  P.drive = ms => {
    if (P.focus) P.focus();
    const dt = ms / 1000, w = target(P.s); P.v += Math.max(-3 * dt, Math.min(2.2 * dt, w - P.v)); P.s = Math.min(P.R.L - 1, P.s + P.v * dt); P.acc += ms;
    if (P.acc >= 1000) { P.acc -= 1000; const q = at(P.s); window.__fix(q[0], q[1], P.v, q[2]); }
  };
  /* a clear evening: a typical rush hour on the trip bar */
  P.rush = () => {
    const R = TN.nav.route, seen = new Set((R.cong || []).map(c => /moderate|heavy|severe/.test(c) ? c : 'low')); if (seen.size > 1) return false;
    const L = R.L, s = P.s0; R.cong = R.pts.map((p, i) => { const f = (R.cum[i] - s) / (L - s); return f > .3 && f < .48 ? 'moderate' : f >= .48 && f < .66 ? 'heavy' : f >= .66 && f < .8 ? 'moderate' : 'low'; });
    TN.nav.pbRoute = null; return true;
  };
}

/* ---------- MP4: one H.264 track, the index before the pictures so it plays while it loads ---------- */
function mp4({w, h, fps, avcC, frames}) {
  const u8 = (...a) => Buffer.from(a), u16 = n => { const b = Buffer.alloc(2); b.writeUInt16BE(n); return b; }, u32 = n => { const b = Buffer.alloc(4); b.writeUInt32BE(n >>> 0); return b; };
  const box = (t, ...p) => { const d = Buffer.concat(p); return Buffer.concat([u32(d.length + 8), Buffer.from(t, 'latin1'), d]); }, full = (t, v, f, ...p) => box(t, u32((v << 24) | f), ...p);
  const n = frames.length, TS = fps * 1000, dur = n * 1000, ms = Math.round(n * 1000 / fps), M = Buffer.concat([0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].map(u32)), z = k => Buffer.alloc(k);
  const ftyp = box('ftyp', Buffer.from('isom'), u32(512), Buffer.from('isomiso2avc1mp41'));
  const moov = off => {
    const avc1 = box('avc1', z(6), u16(1), z(16), u16(w), u16(h), u32(0x480000), u32(0x480000), z(4), u16(1), z(32), u16(24), u16(0xffff), box('avcC', avcC), box('colr', Buffer.from('nclx'), u16(1), u16(1), u16(1), u8(0)));
    const keys = frames.map((f, i) => f.key ? i + 1 : 0).filter(Boolean);
    const stbl = box('stbl', full('stsd', 0, 0, u32(1), avc1), full('stts', 0, 0, u32(1), u32(n), u32(1000)), full('stss', 0, 0, u32(keys.length), ...keys.map(u32)), full('stsc', 0, 0, u32(1), u32(1), u32(n), u32(1)), full('stsz', 0, 0, u32(0), u32(n), ...frames.map(f => u32(f.data.length))), full('stco', 0, 0, u32(1), u32(off)));
    const minf = box('minf', full('vmhd', 0, 1, z(8)), box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))), stbl);
    const mdia = box('mdia', full('mdhd', 0, 0, z(8), u32(TS), u32(dur), u16(0x55c4), u16(0)), full('hdlr', 0, 0, z(4), Buffer.from('vide'), z(12), Buffer.from('MapKoon\0')), minf);
    return box('moov', full('mvhd', 0, 0, z(8), u32(1000), u32(ms), u32(0x10000), u16(0x100), z(10), M, z(24), u32(2)), box('trak', full('tkhd', 0, 3, z(8), u32(1), z(4), u32(ms), z(8), z(8), M, u32(w << 16), u32(h << 16)), mdia));
  };
  const data = Buffer.concat(frames.map(f => f.data)), size = moov(0).length;
  return Buffer.concat([ftyp, moov(ftyp.length + size + 8), box('mdat', data)]);
}

/* the encoder lives in a small blank page of its own */
async function encoder(browser, W, H, rate) {
  const ctx = await browser.newContext({viewport: {width: 420, height: 160}}), page = await ctx.newPage();
  await page.route('https://promo.local/', r => r.fulfill({contentType: 'text/html', body: '<title>MapKoon promo encoder</title><p style="font:16px sans-serif">Encoding…'}));
  await page.goto('https://promo.local/');
  await page.evaluate(async ([W, H, rate, fps]) => {
    const E = window.E = {out: [], cfg: null, err: null, n: 0};
    const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
    let cfg = null; for (const hw of ['prefer-hardware', 'no-preference']) for (const codec of ['avc1.640032', 'avc1.4d0032', 'avc1.42e032']) {
      const c = {codec, width: W, height: H, bitrate: rate, framerate: fps, hardwareAcceleration: hw, latencyMode: 'quality', bitrateMode: 'variable', avc: {format: 'avc'}};
      if (!cfg && (await VideoEncoder.isConfigSupported(c).catch(() => ({}))).supported) cfg = c;
    }
    if (!cfg) throw new Error('this Chrome has no H.264 encoder');
    E.enc = new VideoEncoder({output: (c, m) => { const u = new Uint8Array(c.byteLength); c.copyTo(u); const d = m && m.decoderConfig && m.decoderConfig.description; if (d) E.cfg = b64(new Uint8Array(d.buffer || d, d.byteOffset || 0, d.byteLength)); E.out.push([c.type === 'key', b64(u), c.timestamp]); }, error: e => { E.err = e.message; }});
    E.enc.configure(cfg);
    E.add = async s => {
      if (E.err) throw new Error(E.err);
      const b = await createImageBitmap(await (await fetch('data:image/jpeg;base64,' + s)).blob()), f = new VideoFrame(b, {timestamp: Math.round(E.n * 1e6 / fps), duration: Math.round(1e6 / fps)});
      E.enc.encode(f, {keyFrame: E.n % (fps * 2) === 0}); E.n++; f.close(); b.close(); while (E.enc.encodeQueueSize > 4) await new Promise(r => setTimeout(r, 5));
    };
    E.take = () => { const o = E.out; E.out = []; return o; };   /* (handed to Node as it goes: a 60 fps vertical film does not fit in the page) */
    E.end = async () => { await E.enc.flush(); if (E.err) throw new Error(E.err); return {cfg: E.cfg, out: E.out}; };
  }, [W, H, rate, FPS]);
  return {add: s => page.evaluate(s => E.add(s), s), take: () => page.evaluate(() => E.take()), end: async () => { const r = await page.evaluate(() => E.end()); await ctx.close(); return r; }};
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function waitFor(page, fn, ms, what) { const t = Date.now(); for (;;) { if (await page.evaluate(fn).catch(() => false)) return true; if (Date.now() - t > ms) { if (what) throw new Error(what + ' took too long'); return false; } await sleep(200); } }

async function record(browser, sc, kind) {
  const Z = SIZES[kind], t0 = Date.now(), tag = sc.name + ' ' + kind; FPS = Z.fps;
  const ctx = await browser.newContext({viewport: {width: Z.w, height: Z.h}, deviceScaleFactor: Z.k, serviceWorkers: 'block', locale: 'en-CA', timezoneId: 'America/Toronto'});
  try {
    const page = await ctx.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message)); 
    await page.addInitScript(clockInit);
    await page.addInitScript(([at]) => {
      const set = (k, v) => localStorage.setItem(k, v);
      set('mapkoon_unlocked', 'true'); set('tn2_gpsok', '1'); set('tn2_welcomed', '1'); set('lastPos', JSON.stringify(at));
      set('tn2_settings', JSON.stringify({holiday: 'off', cameras: false, incidents: false, intro: false, record: false, lang: 'en', voice: false}));
      const cbs = []; window.__fix = (lng, lat, speed, heading) => { const p = {timestamp: Date.now(), coords: {longitude: lng, latitude: lat, accuracy: 4, altitude: 20, altitudeAccuracy: 5, speed, heading}}; window.__last = p; for (const f of cbs) f && f(p); };
      Object.defineProperty(navigator, 'geolocation', {configurable: true, value: {watchPosition: f => { cbs.push(f); if (window.__last) setTimeout(() => f(window.__last), 0); return cbs.length; }, clearWatch: i => { cbs[i - 1] = null; }, getCurrentPosition: f => window.__last && f(window.__last)}});
    }, [sc.at]);
    /* a filming run leaves no trace: the app's own servers are answered here */
    const empty = b => r => r.fulfill({status: 200, contentType: 'application/json', headers: {'access-control-allow-origin': '*', 'access-control-allow-headers': '*'}, body: b});
    await page.route(/workers\.dev/, empty('{}')); await page.route(/overpass/, empty('{"elements":[]}'));
    await page.route(/firestore\.googleapis/, empty('{}')); await page.route(/identitytoolkit|securetoken/, empty('{"idToken":"t","refreshToken":"r","localId":"film","expiresIn":"3600"}'));

    await page.goto(BASE + '?intro=0&' + sc.query);
    await waitFor(page, () => !!(window.TN && TN.app && TN.app.map && TN.nav && TN.sceneInst && TN.sceneInst.body3d), 60000, 'the app');
    await page.evaluate(director);
    if (sc.snowSim) await page.evaluate(() => { TN.SNOW_SIMHEX = {...TN.SNOW_HEX}; });
    await page.evaluate(() => { TN.Trees.prototype.xmasSetup = null; });   /* (no gift boxes under the trees in December: the films are for the whole winter) */
    await page.addStyleTag({content:
      'body>*:not(#map):not(#promo-credit)' + (sc.show || []).map(s => ':not(' + s + ')').join('') + '{display:none!important}.maplibregl-control-container,.maplibregl-marker{display:none!important}' +
      '#promo-credit{position:fixed;left:0;right:0;bottom:9px;z-index:99;text-align:center;font:500 11px system-ui,"Segoe UI",sans-serif;color:rgba(255,255,255,.86);text-shadow:0 1px 3px rgba(0,0,0,.85);white-space:nowrap}' +
      /* a vertical film: clear of the phone apps' own bars, at the top and at the bottom */
      (kind === 'tall' ? '#tn-bar{translate:0 92px;width:calc(100vw - 24px)!important;max-width:none!important}#tn-bar .etabox{display:none!important}#tn-rarr{bottom:236px!important}' : '')});
    await page.evaluate(([c, k, at]) => {
      const e = document.createElement('div'); e.id = 'promo-credit'; e.textContent = c; document.body.appendChild(e); TN.app.map.setPixelRatio(k); if (TN.voice) TN.voice.say = () => {};
      window.__h = setInterval(() => __fix(at[0], at[1], 0, 300), 1000); __fix(at[0], at[1], 0, 300); const b = document.getElementById('btn'); b && b.click();
    }, [sc.credit || CREDIT, Z.k, sc.drive ? sc.drive.from : sc.at]);
    await sleep(3500);

    const K = sc.cam && (sc.cam[kind] || sc.cam.wide);
    if (K) {
      /* fly the way once to load the city, then back to the start */
      await page.evaluate(() => { TN.nav.api.setFollow(false); if (TN.sceneInst.car3d) TN.sceneInst.car3d.visible = false; });
      for (const p of [...K, K[0]]) { await page.evaluate(([K, t]) => __promo.cam(K, t), [K, p[0]]); await sleep(900); await waitFor(page, () => __promo.idle(), 12000); await page.evaluate(() => __promo.traffic()); }
      console.log('  ' + tag + ': ' + await page.evaluate(() => __promo.traffic(true)) + ' live slowdowns on the roads');
      await sleep(1500);
    } else {
      const r = await page.evaluate(d => { clearInterval(window.__h); return __promo.route(d); }, sc.drive);
      if (!r) throw new Error('no route (is the address allowed by the route service?)');
      console.log('  ' + tag + ': route ' + r.km.toFixed(1) + ' km, starting at ' + Math.round(r.from) + ' m ' + (ARG.debug ? JSON.stringify(r.steps) : ''));
      const ch = sc.chase && (sc.chase[kind] || (kind === 'still' && sc.chase.wide)); if (ch) await page.evaluate(c => __promo.chase(c), ch);
      if (sc.rushHour) await page.evaluate(() => __promo.lens());
      await page.evaluate(() => __promo.park()); await sleep(5000); await waitFor(page, () => __promo.idle(), 15000); await sleep(1500);
      if (sc.rushHour && await page.evaluate(() => __promo.rush())) console.log('  ' + tag + ': the roads are clear right now, so the trip bar shows a typical rush hour');
    }

    if (sc.train) { const at = await page.evaluate(([a, l]) => __promo.train(a, l), [sc.train, 2.5]); console.log('  ' + tag + (at ? ': the ' + at + ' REM train crosses the picture' : ': no REM train found in today\'s timetable')); }
    const step = async t => {
      await page.evaluate(([K, t, ms]) => { if (K) __promo.cam(K, t); else __promo.drive(ms); __clock.step(ms); return __clock.painted(); }, [K || null, t, 1000 / FPS]);
    };
    await page.evaluate(() => { __clock.hold(); if (window.__promo.d) __promo.go(true); });
    /* 2.5 s of driving before the first picture, so the car is already rolling */
    for (let i = 0; i < FPS * 2.5; i++) await step(0);
    const cdp = await ctx.newCDPSession(page), shot = async q => (await cdp.send('Page.captureScreenshot', {format: 'jpeg', quality: q})).data;

    if (kind === 'still') {
      const want = (ARG.at ? String(ARG.at).split(',').map(t => ['draft-' + sc.id + '-' + t, +t]) : Object.entries(sc.stills)).map(([n, t]) => [n, Math.round(t * FPS)]), end = Math.max(...want.map(w => w[1]));
      fs.mkdirSync(path.join(OUT, 'stills'), {recursive: true});
      for (let i = 0; i <= end; i++) { await step(i / FPS); for (const [n, f] of want) if (f === i) { fs.writeFileSync(path.join(OUT, 'stills', n + '.jpg'), Buffer.from(await shot(88), 'base64')); console.log('✓ stills/' + n + '.jpg'); } }
    } else {
      const W = Z.w * Z.k, H = Z.h * Z.k, n = Math.round(SECS * FPS), enc = await encoder(browser, W, H, Z.rate);
      let wait = Promise.resolve(); const got = [];
      for (let i = 0; i < n; i++) { await step(i / FPS); const s = await shot(95); await wait; if (i % 20 === 0) got.push(...await enc.take()); wait = enc.add(s); wait.catch(() => {}); if (i && i % (FPS * 3) === 0) console.log('  ' + tag + ': ' + Math.round(i / FPS) + ' s of ' + SECS); }
      await wait;
      const r = await enc.end(); r.out = got.concat(r.out); const file = path.join(RAW, sc.name + Z.suffix + '.mp4');
      if (r.out.length !== n || !r.cfg) throw new Error('the encoder returned ' + r.out.length + ' of ' + n + ' pictures');
      if (r.out.some((o, i) => i && o[2] <= r.out[i - 1][2])) throw new Error('the encoder reordered the pictures');
      fs.mkdirSync(RAW, {recursive: true});
      fs.writeFileSync(file, mp4({w: W, h: H, fps: FPS, avcC: Buffer.from(r.cfg, 'base64'), frames: r.out.map(o => ({key: o[0], data: Buffer.from(o[1], 'base64')}))}));
      console.log('✓ raw/' + path.basename(file) + '  ' + W + '×' + H + ', ' + SECS + ' s at ' + FPS + ' fps, ' + (fs.statSync(file).size / 1e6).toFixed(1) + ' MB (filmed in ' + Math.round((Date.now() - t0) / 1000) + ' s)');
    }
    if (errors.length) console.log('  page errors: ' + [...new Set(errors)].slice(0, 5).join(' | '));
  } finally { await ctx.close(); }
}

/* ---------- the edit: the opening hook, captions and the ending card, burned in with ffmpeg ----------
   Each film: [from, to] seconds of each card. The cards are drawn by Chrome (sharp text, the brand's colours) as see-through pictures the size of
   the film, then ffmpeg lays them over the master with a fade and a short slide, and makes an H.264 MP4 of 15 s that plays everywhere: High
   profile, yuv420p, the index first (faststart), a silent AAC track (some apps refuse a video without sound), two passes to a bitrate that keeps
   the file under 15 MB. On a vertical film the text stays inside the area the phone apps leave free (their bars, buttons and captions). */
const HOOK = [0.15, 3.1], CTA = [12.2, 15];
const EDITS = [
  {name: '01-montreal-3d-winter', src: '01', fps: 30, hook: 'I replaced Tesla’s flat 2D map with a <em>live 3D cockpit</em>',
    chips: [[3.7, 7.9, '❄️ Planif-Neige snow alerts, curb by curb'], [8.5, 11.9, '🚆 REM stations in 3D, live timetable']],
    cta: {sub: 'Free in your Tesla browser'}},
  {name: '02-night-drive-taillights', src: '02', fps: 30, hook: '3D Tesla cockpit with <em>live traffic</em> &amp; glowing night lights',
    chips: [[3.7, 7.9, '🔴 Brake lights &amp; turn signals, like your car'], [8.5, 11.9, '🚦 Live traffic, all along your route']],
    cta: {sub: 'Try it free in your Tesla browser'}},
  {name: '03-rocco-costco-arrival', src: '03', fps: 30, hook: 'Watch what pops up on my Tesla screen when I arrive at <em>Costco</em>…',
    chips: [[3.4, 5.9, '🛒 Pulling into Costco…']], cta: {sub: 'Try it free in your Tesla browser', top: true}},   /* (Rocco's card pops at 6.2 s; the end card stays clear of it) */
  /* a fast cut of the 3 vertical masters, at 60 fps: [scene, from second, length]; 0.25 s cross-fades between the cuts */
  {name: '04-feature-tour-60fps', fps: 60, tallOnly: true, hook: '<em>3 features</em> I built into my Tesla browser nav app',
    cuts: [['01', 0.4, 3.5], ['01', 10.2, 2.4], ['02', 2.6, 2.6], ['02', 8.4, 2.2], ['03', 5.6, 5.3]], fade: 0.25,   /* (features change at 5.4 and 9.7 s) */
    chips: [[3.2, 5.35, '1 · Live 3D Montréal, REM &amp; snow alerts'], [5.6, 9.6, '2 · Night drive with live traffic'], [9.8, 12.1, '3 · Rocco greets you when you arrive']],
    cta: {kick: 'Try beta free →', sub: 'In your Tesla browser, nothing to install', top: true}}
];
const BITRATE = {tall30: 7.0e6, tall60: 7.3e6, wide30: 4.2e6};

function ffmpegPath() {
  const cands = [process.env.FFMPEG, 'ffmpeg'];
  const home = path.join(process.env.USERPROFILE || process.env.HOME || '.', '.cache', 'mapkoon-ffmpeg');
  const local = () => { try { return createRequire(path.join(home, 'x.js'))('ffmpeg-static'); } catch (e) { return null; } };
  cands.push(local());
  for (const c of cands) if (c && spawnSync(c, ['-hide_banner', '-version'], {stdio: 'ignore'}).status === 0) return c;
  /* not on this computer: a self-contained copy (ffmpeg-static), once, in ~/.cache/mapkoon-ffmpeg */
  console.log('  ffmpeg not found: fetching a copy into ' + home);
  fs.mkdirSync(home, {recursive: true});
  if (!fs.existsSync(path.join(home, 'package.json'))) fs.writeFileSync(path.join(home, 'package.json'), '{"name":"mapkoon-ffmpeg","private":true}');
  spawnSync('npm', ['install', '--prefix', home, 'ffmpeg-static@5'], {stdio: 'inherit', shell: true});
  const p = local(); if (p && fs.existsSync(p)) return p;
  throw new Error('no ffmpeg: install it (winget install Gyan.FFmpeg) or set FFMPEG to its path');
}
function ff(bin, args) { const r = spawnSync(bin, ['-hide_banner', '-loglevel', 'error', '-y', ...args], {encoding: 'utf8', maxBuffer: 64e6}); if (r.status !== 0) throw new Error('ffmpeg: ' + (r.stderr || '').trim().split('\n').slice(-4).join(' | ')); return r; }

/* the cards, as see-through PNGs the size of the film */
async function cards(browser, e, kind, dir) {
  const Z = SIZES[kind], s = kind === 'tall' ? 1 : 0.82, logo = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(ROOT, 'beta', 'assets', 'rocco.png')).toString('base64');  /* the 3D Rocco, 1024 px (a JPEG despite its name), his round portrait 920 px across in the middle */
  const ctx = await browser.newContext({viewport: {width: Z.w, height: Z.h}, deviceScaleFactor: Z.k}), page = await ctx.newPage();
  const css = `*{box-sizing:border-box;margin:0;padding:0}html,body{width:100%;height:100%;background:transparent;overflow:hidden}
    body{--rocco:url(${logo});--s:${s};--hy:${kind === 'tall' ? '196px' : '92px'};--cy:${kind === 'tall' ? '43%' : '50%'};font-family:"Segoe UI Variable Display","Segoe UI",system-ui,sans-serif;color:#fff;-webkit-font-smoothing:antialiased}
    .o{position:absolute;display:none}.on{display:block}
    .hook{left:50%;top:var(--hy);transform:translateX(-50%);width:min(88vw,calc(640px*var(--s)));padding:calc(20px*var(--s)) calc(26px*var(--s)) calc(24px*var(--s));border-radius:calc(28px*var(--s));
      background:linear-gradient(160deg,rgba(15,22,36,.93),rgba(6,9,16,.88));border:1.5px solid rgba(103,232,249,.38);box-shadow:0 20px 60px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.1)}
    .brand{display:flex;align-items:center;gap:calc(9px*var(--s));font-weight:700;font-size:calc(15px*var(--s));letter-spacing:.14em;text-transform:uppercase;color:#a5f3fc;margin-bottom:calc(10px*var(--s))}
    .face{display:block;border-radius:50%;background:#0b1730 var(--rocco) center/111.3% no-repeat}
    .brand .face{width:calc(30px*var(--s));height:calc(30px*var(--s));box-shadow:0 0 0 1.5px rgba(103,232,249,.55)}
    .hook p{font-weight:800;font-size:calc(39px*var(--s));line-height:1.13;letter-spacing:-.018em;text-wrap:balance;text-shadow:0 2px 10px rgba(0,0,0,.35)}
    em{font-style:normal;background:linear-gradient(90deg,#22d3ee,#a5f3fc 48%,#f5c451);-webkit-background-clip:text;background-clip:text;color:transparent}
    .chip{left:50%;top:var(--hy);transform:translateX(-50%);white-space:nowrap;padding:calc(13px*var(--s)) calc(22px*var(--s));border-radius:999px;background:rgba(8,12,21,.88);
      border:1.5px solid rgba(255,255,255,.16);font-weight:700;font-size:calc(23px*var(--s));letter-spacing:-.005em;box-shadow:0 12px 34px rgba(0,0,0,.45)}
    .dim{inset:0;background:radial-gradient(ellipse 95% 62% at 50% var(--cy),rgba(3,6,12,.30),rgba(3,6,12,.70))}.dim.top{background:linear-gradient(180deg,rgba(3,6,12,.62),rgba(3,6,12,.25) 45%,rgba(3,6,12,0) 62%)}
    .cta.top{top:var(--hy);transform:translateX(-50%)}
    .cta{left:50%;top:var(--cy);transform:translate(-50%,-50%);text-align:center;width:min(90vw,calc(600px*var(--s)));padding:calc(28px*var(--s)) calc(24px*var(--s)) calc(30px*var(--s));border-radius:calc(32px*var(--s));
      background:linear-gradient(165deg,rgba(15,22,36,.985),rgba(6,9,16,.975));border:1.5px solid rgba(103,232,249,.45);box-shadow:0 24px 70px rgba(0,0,0,.55),0 0 0 6px rgba(34,211,238,.07)}
    .medal{width:calc(160px*var(--s));height:calc(160px*var(--s));margin:0 auto calc(14px*var(--s));padding:calc(5px*var(--s));border-radius:50%;background:linear-gradient(135deg,#22d3ee,#a5f3fc 45%,#f5c451);
      box-shadow:0 0 calc(22px*var(--s)) rgba(34,211,238,.45),0 0 calc(34px*var(--s)) rgba(245,196,81,.22),0 10px 30px rgba(0,0,0,.5)}
    .medal .face{width:100%;height:100%;box-shadow:inset 0 0 0 1px rgba(0,0,0,.35)}
    .cta .kick{font-weight:700;font-size:calc(22px*var(--s));color:#e2e8f0;margin-bottom:calc(2px*var(--s))}
    .cta .url{font-weight:800;font-size:calc(62px*var(--s));letter-spacing:-.025em;line-height:1.08}
    .cta .sub{font-weight:600;font-size:calc(21px*var(--s));color:#cbd5e1;margin-top:calc(8px*var(--s))}
    .cta .pill{display:inline-block;margin-top:calc(18px*var(--s));padding:calc(11px*var(--s)) calc(24px*var(--s));border-radius:999px;background:linear-gradient(180deg,#4a90ff,#3e6ae1);font-weight:800;font-size:calc(19px*var(--s));box-shadow:0 8px 22px rgba(62,106,225,.45)}`;
  const img = '<i class="face"></i>', medal = '<div class="medal"><i class="face"></i></div>';
  const items = [
    {id: 'hook', at: HOOK, slide: 26, html: `<div class="o hook"><div class="brand">${img}MapKoon</div><p>${e.hook}</p></div>`},
    ...(e.chips || []).map((c, i) => ({id: 'chip' + i, at: [c[0], c[1]], slide: 18, html: `<div class="o chip">${c[2]}</div>`})),
    {id: 'cta', at: CTA, slide: 0, html: `<div class="o dim${e.cta.top ? ' top' : ''}"></div><div class="o cta${e.cta.top ? ' top' : ''}">${medal}${e.cta.kick ? `<div class="kick">${e.cta.kick}</div>` : ''}<div class="url"><em>mapkoon.com</em></div><div class="sub">${e.cta.sub}</div><div class="pill">Open it in your car’s browser</div></div>`}
  ];
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>${css}</style><body>${items.map(x => `<section id="${x.id}">${x.html}</section>`).join('')}</body>`);
  await page.evaluate(() => document.fonts.ready);
  const out = [];
  for (const x of items) {
    await page.evaluate(id => { for (const o of document.querySelectorAll('.o')) o.classList.toggle('on', !!o.closest('#' + id)); }, x.id);
    const f = path.join(dir, e.name + '-' + kind + '-' + x.id + '.png'); await page.screenshot({path: f, omitBackground: true}); out.push({...x, f});
  }
  await ctx.close(); return out;
}

async function edit(browser, e, kind) {
  const bin = ffmpegPath(), Z = SIZES[kind], fps = kind === 'tall' ? e.fps : 30, W = Z.w * Z.k, H = Z.h * Z.k, t0 = Date.now();
  const dir = path.join(RAW, 'cards'); fs.mkdirSync(dir, {recursive: true});
  const raw = id => { const f = path.join(RAW, SCENES.find(s => s.id === id).name + Z.suffix + '.mp4'); if (!fs.existsSync(f)) throw new Error('no master ' + path.relative(ROOT, f) + ': film it first'); return f; };
  const C = await cards(browser, e, kind, dir), args = [], G = [];
  /* the picture: one master, or the cuts of the tour */
  if (e.cuts) {
    e.cuts.forEach(([id, a, d]) => args.push('-ss', String(a), '-t', String(d), '-i', raw(id)));
    e.cuts.forEach((c, i) => G.push(`[${i}:v]fps=${fps},settb=AVTB,setpts=PTS-STARTPTS,format=yuv420p[c${i}]`));
    let last = 'c0', off = 0;
    for (let i = 1; i < e.cuts.length; i++) { off += e.cuts[i - 1][2] - e.fade; G.push(`[${last}][c${i}]xfade=transition=fade:duration=${e.fade}:offset=${off.toFixed(3)}[x${i}]`); last = 'x' + i; }
    G.push(`[${last}]trim=duration=${SECS},setpts=PTS-STARTPTS[v0]`);
  } else { args.push('-i', raw(e.src)); G.push(`[0:v]fps=${fps},trim=duration=${SECS},setpts=PTS-STARTPTS[v0]`); }
  const n0 = e.cuts ? e.cuts.length : 1;
  C.forEach(c => args.push('-loop', '1', '-framerate', String(fps), '-t', String(SECS), '-i', c.f));
  /* the sound: MapKoon's song (assets/mapkoon-custom-music.mp3, cut by add-promo-music.mjs), or silence without it */
  const MUSIC = path.join(ROOT, 'assets', 'mapkoon-custom-music.mp3');
  if (fs.existsSync(MUSIC)) args.push('-t', String(SECS), '-i', MUSIC); else args.push('-f', 'lavfi', '-t', String(SECS), '-i', 'anullsrc=r=48000:cl=stereo');
  let v = 'v0';
  C.forEach((c, i) => {
    const [a, b] = c.at, k = n0 + i, sl = Math.round(c.slide * Z.k), fin = 0.38, fout = 0.3;
    G.push(`[${k}:v]format=rgba,fade=t=in:st=${a}:d=${fin}:alpha=1${b < SECS ? `,fade=t=out:st=${(b - fout).toFixed(2)}:d=${fout}:alpha=1` : ''}[p${i}]`);
    G.push(`[${v}][p${i}]overlay=x=0:y='${sl}*pow(1-min(1,max(0,(t-${a})/0.5)),3)':eval=frame:enable='between(t,${a},${b})'[o${i}]`); v = 'o' + i;
  });
  G.push(`[${v}]format=yuv420p,setsar=1[vout]`);
  const graph = path.join(dir, e.name + '-' + kind + '.txt'); fs.writeFileSync(graph, G.join(';\n'));
  const file = path.join(OUT, e.name + Z.suffix + '.mp4'), log = path.join(dir, e.name + '-' + kind + '-2pass'), rate = BITRATE[kind + fps];
  const enc = ['-filter_complex_script', graph, '-map', '[vout]', '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-level:v', fps > 30 ? '4.2' : '4.0', '-pix_fmt', 'yuv420p',
    '-b:v', String(rate), '-maxrate', String(Math.round(rate * 1.45)), '-bufsize', String(Math.round(rate * 2)), '-g', String(fps * 2), '-keyint_min', String(fps), '-r', String(fps),
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-passlogfile', log];
  ff(bin, [...args, ...enc, '-pass', '1', '-an', '-f', 'mp4', process.platform === 'win32' ? 'NUL' : '/dev/null']);
  ff(bin, [...args, ...enc, '-pass', '2', '-map', `${n0 + C.length}:a`, '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-ac', '2', '-shortest', '-movflags', '+faststart', '-metadata', 'title=MapKoon · mapkoon.com', file]);
  for (const x of fs.readdirSync(dir)) if (x.startsWith(path.basename(log))) fs.rmSync(path.join(dir, x), {force: true});
  const mb = fs.statSync(file).size / 1e6;
  console.log('✓ ' + path.basename(file) + '  ' + W + '×' + H + ', ' + SECS + ' s at ' + fps + ' fps, ' + mb.toFixed(1) + ' MB (edited in ' + Math.round((Date.now() - t0) / 1000) + ' s)');
  if (mb > 15) throw new Error(path.basename(file) + ' is over 15 MB');
  return file;
}

const list = SCENES.filter(s => !ARG.only || String(ARG.only).split(',').includes(s.id)), kinds = ARG.size ? String(ARG.size).split(',') : ['tall', 'wide', 'still'];
if ((!list.length && !ARG.only) || kinds.some(k => !SIZES[k])) { console.error('--only=01,02,03,04,curbs  --size=tall,wide,still  --edit-only  --no-edit'); process.exit(2); }
let bad = 0;
const browser = await chromium.launch({channel: 'chrome', headless: false, args: ['--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--ignore-gpu-blocklist']});
try {
  if (!ARG['edit-only']) for (const sc of list) for (const k of kinds) { if (sc.stillOnly && k !== 'still') continue; try { await record(browser, sc, k); } catch (e) { bad++; console.error('✕ ' + sc.name + ' ' + k + ': ' + e.message); } }
  /* the films to post, and a copy of the vertical ones in MK Admin (tessynav-site/admin/media/) */
  if (!ARG['no-edit']) for (const e of EDITS.filter(e => !ARG.only || String(ARG.only).split(',').includes(e.name.slice(0, 2)))) for (const k of kinds) {
    if (k === 'still' || (e.tallOnly && k !== 'tall')) continue;
    try { const f = await edit(browser, e, k); if (k === 'tall' && fs.existsSync(path.join(SITE, 'admin'))) { fs.mkdirSync(path.join(SITE, 'admin', 'media'), {recursive: true}); fs.copyFileSync(f, path.join(SITE, 'admin', 'media', path.basename(f))); console.log('  → MK Admin: admin/media/' + path.basename(f)); } }
    catch (x) { bad++; console.error('✕ ' + e.name + ' ' + k + ': ' + x.message); }
  }
} finally { await browser.close(); }
process.exit(bad ? 1 : 0);
