/* MapKoon v3 — lanes.js: keeps the car in a lane of a real road.
   Uses only what has already happened (each GPS fix as it arrives), like the car will live.
   1. which road: the nearest road that runs the way you're going and connects to the last one (driveways and parking
      lanes only when slow);
   2. where along it: from your speed, nudged gently toward the GPS; it never goes backwards;
   3. which lane: from the GPS's side-to-side position, but a lane change only after it holds for a couple of seconds;
      then the car glides across over about 2 seconds.
   The car is then drawn on the lane itself, so it follows every curve of the road and can't zigzag. */
(function (root) {
  const CELL = 50;
  // Provisional vertical tolerance for junctions; validate against published ramp tiles.
  const JOIN_HEIGHT = 1.0;
  function sameLevel(h, c) { return Number.isFinite(h) && Number.isFinite(c.h) && Math.abs(h-c.h) <= JOIN_HEIGHT; }
  /* the road network. It can grow: add() takes more roads (the tiles around the car, as you drive); a road that
     comes in two tiles is kept once (by its 'g' id) */
  // Optional experimental width samples; legacy tiles retain constant widths.
  function widthAt(r,i,u) {
    return r.wp ? r.wp[i]+(r.wp[i+1]-r.wp[i])*u : r.w;
  }
  function Net(data) {
    this.roads = []; this.grid = new Map(); this.byG = new Map();
    if (data && data.roads) this.add(data.roads);
  }
  Net.prototype.add = function (list) {
    const first = this.roads.length, nw = [];
    let X0 = Infinity, Z0 = Infinity, X1 = -Infinity, Z1 = -Infinity;
    for (const d of list) {
      if (d.g != null) { if (this.byG.has(d.g)) continue; this.byG.set(d.g, this.roads.length); }
      const n = d.p.length / 2, P = new Float64Array(d.p), cs = new Float64Array(n);
      for (let i = 1; i < n; i++) cs[i] = cs[i - 1] + Math.hypot(P[2 * i] - P[2 * i - 2], P[2 * i + 1] - P[2 * i - 1]);
      const k = this.roads.length;
      const r = { id: k, g: d.g, c: d.c, s: d.s, w: d.w, ow: !!d.ow, ln: d.ln || 1, P, h: d.h, wp: Array.isArray(d.wp) && d.wp.length===n && d.wp.every(v=>Number.isFinite(v)&&v>0) ? d.wp : null, cs, n, L: cs[n - 1], ends: [[], []], adj: new Set() };
      if (Number.isInteger(d.kmh) && d.kmh > 0) r.kmh = d.kmh;
      const slots = d.lp;
      if (r.ow && Array.isArray(slots) && slots.length === n &&
          slots.every(row => Array.isArray(row) && row.length === r.ln &&
            row.every(w => Number.isFinite(w) && w >= 0) && row.some(w => w > 0))) r.lp = slots;
      this.roads.push(r); nw.push(k);
      for (let i = 0; i < n; i++) { X0 = Math.min(X0, P[2 * i]); X1 = Math.max(X1, P[2 * i]); Z0 = Math.min(Z0, P[2 * i + 1]); Z1 = Math.max(Z1, P[2 * i + 1]); }
      for (let i = 0; i < n - 1; i++) {
        const x0 = Math.min(P[2 * i], P[2 * i + 2]), x1 = Math.max(P[2 * i], P[2 * i + 2]);
        const z0 = Math.min(P[2 * i + 1], P[2 * i + 3]), z1 = Math.max(P[2 * i + 1], P[2 * i + 3]);
        for (let gx = Math.floor(x0 / CELL); gx <= Math.floor(x1 / CELL); gx++)
          for (let gz = Math.floor(z0 / CELL); gz <= Math.floor(z1 / CELL); gz++) {
            const g = gx + ',' + gz; let l = this.grid.get(g); if (!l) this.grid.set(g, l = []); l.push(k, i);
          }
      }
    }
    if (!nw.length) return 0;
    /* roads already here that reach into the new area may now meet a new road: look at them again */
    X0 -= 3; Z0 -= 3; X1 += 3; Z1 += 3;
    const inBox = (x, z) => x >= X0 && x <= X1 && z >= Z0 && z <= Z1, redo = new Set(nw);
    if (first) for (let gx = Math.floor(X0 / CELL); gx <= Math.floor(X1 / CELL); gx++)
      for (let gz = Math.floor(Z0 / CELL); gz <= Math.floor(Z1 / CELL); gz++) {
        const l = this.grid.get(gx + ',' + gz); if (l) for (let j = 0; j < l.length; j += 2) if (l[j] < first) redo.add(l[j]);
      }
    for (const k of redo) {
      const r = this.roads[k], old = k < first;
      /* which roads meet each end: any road passing within 2.5 m of it, at its end or in its middle (a T junction),
         kept as [road, distance along that road] */
      for (const e of [0, 1]) {
        const i = e ? r.n - 1 : 0;
        if (old && !inBox(r.P[2 * i], r.P[2 * i + 1])) continue;
        r.ends[e] = [];
        for (const c of this.near(r.P[2 * i], r.P[2 * i + 1], 2.5)) if (c.k !== k && sameLevel(r.h[i], c)) r.ends[e].push([c.k, c.s]);
      }
      /* roads that touch anywhere (crossings in the middle of both count too) */
      for (let i = 0; i < r.n; i++) {
        if (old && !inBox(r.P[2 * i], r.P[2 * i + 1])) continue;
        for (const c of this.near(r.P[2 * i], r.P[2 * i + 1], 1.2)) if (c.k !== k && sameLevel(r.h[i], c)) { r.adj.add(c.k); this.roads[c.k].adj.add(k); }
      }
    }
    return nw.length;
  };
  // Sample the tracked road at the final drawn position, not at the unsmoothed prediction.
  Net.prototype.surfaceAt = function (pose) {
    if (!pose || !Number.isInteger(pose.k) || !this.roads[pose.k]) return null;
    const road = this.roads[pose.k];
    const radius = Math.max((road.wp ? road.wp.reduce((m,w)=>Math.max(m,w),road.w) : road.w) / 2 + 2, 5);
    const c = this.near(pose.x, pose.z, radius, pose.k)[0];
    if (!c || !Number.isFinite(c.h) || c.dist > c.width / 2 + 2) return null;
    // Only extend past an endpoint onto a directly connected, aligned road.
    const along=(pose.x-c.px)*c.tx+(pose.z-c.pz)*c.tz;
    const end=c.s<0.01&&along< -0.01?0:road.L-c.s<0.01&&along>0.01?1:-1;
    if(end>=0){let best=c;for(const [k] of road.ends[end]){
      const q=this.near(pose.x,pose.z,Math.max(road.w/2+2,5),k)[0];
      if(q&&Number.isFinite(q.h)&&q.dist<=q.width/2+2&&Math.abs(q.tx*c.tx+q.tz*c.tz)>0.85&&q.dist<best.dist-0.01)best=q;
    }return best.h;}
    return c.h;
  };
  Net.prototype.axleSurface = function (pose, wheelbase = 2.875) {
    if (!pose || !Number.isFinite(pose.hd3)) return null;
    const half = wheelbase / 2, dx = Math.sin(pose.hd3)*half, dz = Math.cos(pose.hd3)*half;
    const front = this.surfaceAt({...pose,x:pose.x+dx,z:pose.z+dz});
    const rear = this.surfaceAt({...pose,x:pose.x-dx,z:pose.z-dz});
    if (front === null || rear === null) return null;
    return {h:(front+rear)/2,pitch:Math.atan2(front-rear,wheelbase)};
  };
  Net.prototype.joined = function (a, b) {
    const A = this.roads[a].adj;
    if (A.has(b)) return true;
    /* or through one short piece in between (the gap across a divided road at a junction) */
    for (const L of A) if (this.roads[L].L < 45 && this.roads[L].adj.has(b)) return true;
    return false;
  };
  /* nearest point of every road within 'rad' metres */
  Net.prototype.near = function (x, z, rad, onlyRoad = null) {
    const best = new Map(), seen = new Set();
    for (let gx = Math.floor((x - rad) / CELL); gx <= Math.floor((x + rad) / CELL); gx++)
      for (let gz = Math.floor((z - rad) / CELL); gz <= Math.floor((z + rad) / CELL); gz++) {
        const l = this.grid.get(gx + ',' + gz); if (!l) continue;
        for (let j = 0; j < l.length; j += 2) {
          const k = l[j], i = l[j + 1]; if (onlyRoad !== null && k !== onlyRoad) continue; const sk = k * 100000 + i; if (seen.has(sk)) continue; seen.add(sk);
          const r = this.roads[k], ax = r.P[2 * i], az = r.P[2 * i + 1], bx = r.P[2 * i + 2], bz = r.P[2 * i + 3];
          const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1e-9;
          const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
          const px = ax + dx * u, pz = az + dz * u, dist = Math.hypot(x - px, z - pz);
          if (dist > rad) continue;
          const b = best.get(k);
          if (!b || dist < b.dist) {
            const ln = Math.sqrt(L2), tx = dx / ln, tz = dz / ln;
            /* signed side: + = left of the road's drawing direction (x east, z south: left of (tx,tz) is (tz,-tx)) */
            const d = (x - px) * tz - (z - pz) * tx;
            best.set(k, { k, i, u, s: r.cs[i] + ln * u, dist, d, tx, tz, px, pz, width: widthAt(r,i,u), h: r.h[i] + (r.h[i+1]-r.h[i])*u });
          }
        }
      }
    return [...best.values()];
  };
  /* a point on a road: position, direction and height at distance s */
  Net.prototype.at = function (k, s) {
    const r = this.roads[k]; s = Math.max(0, Math.min(r.L, s));
    let lo = 0, hi = r.n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (r.cs[m] <= s) lo = m; else hi = m; }
    const seg = r.cs[hi] - r.cs[lo] || 1e-9, u = (s - r.cs[lo]) / seg;
    const ax = r.P[2 * lo], az = r.P[2 * lo + 1], bx = r.P[2 * hi], bz = r.P[2 * hi + 1];
    /* direction blended with the neighbouring pieces, so curves turn smoothly instead of in corners */
    const dir = i => { const j = Math.max(0, Math.min(r.n - 2, i)); const dx = r.P[2 * j + 2] - r.P[2 * j], dz = r.P[2 * j + 3] - r.P[2 * j + 1], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
    const d0 = dir(lo - 1), d1 = dir(lo), d2 = dir(lo + 1);
    let tx = d1[0] + (u < 0.5 ? (d0[0] - d1[0]) * (0.5 - u) : (d2[0] - d1[0]) * (u - 0.5)), tz = d1[1] + (u < 0.5 ? (d0[1] - d1[1]) * (0.5 - u) : (d2[1] - d1[1]) * (u - 0.5));
    const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    const h = r.h[lo] + (r.h[hi] - r.h[lo]) * u;
    return { x: ax + (bx - ax) * u, z: az + (bz - az) * u, tx, tz, h, width: widthAt(r,lo,u), i: lo, u };
  };

  const SLOW_ONLY = { driveway: 1, parking_aisle: 1, alley: 1 };
  function Track(net) { this.net = net; this.st = null; this.lastFix = null; this.stats = { switches: 0, jumps: 0, laneChanges: 0, lost: 0 }; }
  function slotWidth(r, point, lane) {
    return r.lp[point.i][lane] * (1 - point.u) + r.lp[point.i + 1][lane] * point.u;
  }
  function lanePosition(r, point, u, uniformWidth) {
    if (!r.lp) return u / uniformWidth;
    u = Math.max(0, u);
    let last = 0;
    for (let lane = 0; lane < r.ln; lane++) {
      const width = slotWidth(r, point, lane);
      if (width >= 0.01) {
        if (u < width) return lane + u / width;
        last = lane;
      }
      u -= width;
    }
    return last + .999;
  }
  function laneTravelU(dir, width, offset) {
    return width / 2 + dir * offset;
  }
  Track.prototype.laneGeo = function (r, dir, lane, width = r.w, point) {
    if (r.lp && point && dir > 0) {
      let offset = -width / 2;
      for (let j = 0; j < lane; j++) offset += slotWidth(r, point, j);
      const lw = slotWidth(r, point, lane);
      return { lw, off: Math.max(-width / 2 + .95, Math.min(width / 2 - .95, offset + lw / 2)) };
    }
    const two = !r.ow, band = two ? width / 2 : width, lw = band / r.ln;
    /* offset from the centre line (+ = left of drawing direction); lane 0 = rightmost in the travel direction */
    return { lw, off: dir > 0 ? (-width / 2 + (lane + 0.5) * lw) : (width / 2 - (lane + 0.5) * lw) };
  };
  Track.prototype.fix = function (f) {
    /* f: {t (s), x, z (metres), v (m/s), hd (degrees clockwise from north, or null)} */
    const net = this.net, st = this.st, v = f.v || 0;
    /* which way you're going: from your own movement over the last ~1.5 s (the GPS heading can be stale when slow) */
    const H = this.hist || (this.hist = []); H.push(f); while (H.length && f.t - H[0].t > 1.6) H.shift();
    let hv = null; const o = H[0], mvx = f.x - o.x, mvz = f.z - o.z, mvl = Math.hypot(mvx, mvz);
    if (mvl > 3) hv = [mvx / mvl, mvz / mvl];
    else if (f.hd != null && v > 3) hv = [Math.sin(f.hd * Math.PI / 180), -Math.cos(f.hd * Math.PI / 180)];
    const C = net.near(f.x, f.z, 30);
    // A sustained crossing of a road at a distance beyond GPS uncertainty
    // is not evidence that the vehicle is traveling along that road.
    const course = Number.isFinite(f.hd) ? f.hd * Math.PI / 180 : null;
    const consistentCourse = course != null && H.length > 2 && f.t - o.t >= .6 &&
      Number.isFinite(o.hd) && Math.cos(course - o.hd * Math.PI / 180) > .85;
    const corroboratedCourse = consistentCourse && Number.isFinite(f.acc) && f.acc <= 5 &&
      v >= 3 && mvl >= Math.max(2, f.acc) &&
      (mvx * Math.sin(course) - mvz * Math.cos(course)) / mvl > .7;
    const reliableCrossing = Number.isFinite(f.acc) && f.acc <= 5 &&
      v >= 3 && mvl >= Math.max(5, 2 * f.acc) && course != null &&
      (mvx * Math.sin(course) - mvz * Math.cos(course)) / mvl > .8;
    let best = null; const now = new Map();
    for (const c of C) {
      const r = net.roads[c.k];
      if (SLOW_ONLY[r.s] && v > 5) continue;                       /* (no driveways at street speed: last night's lesson) */
      const acquiring = !st || st.free || st.k !== c.k;
      if (acquiring && corroboratedCourse && c.dist > c.width / 2 &&
          (r.s === 'service' || SLOW_ONLY[r.s]) &&
          Math.abs(c.tx * Math.sin(course) - c.tz * Math.cos(course)) < .5) continue;
      if (reliableCrossing) {
        const alignment = acquiring ? .75 : Math.SQRT1_2;
        const margin = acquiring ? Math.max(2, f.acc) : Math.max(2, 2 * f.acc);
        if (Math.abs(c.tx * hv[0] + c.tz * hv[1]) < alignment &&
            Math.abs(c.tx * Math.sin(course) - c.tz * Math.cos(course)) < alignment &&
            c.dist > c.width / 2 + margin) continue;
      }
      let dir;
      if (hv) dir = (c.tx * hv[0] + c.tz * hv[1]) >= 0 ? 1 : -1;
      else if (st && st.k === c.k) dir = st.dir; else dir = 1;
      if (st && !st.free && st.k === c.k && !r.ow) {
        if (dir === st.dir) st.turnSince = null;
        else {
          const heading = f.hd == null ? null : f.hd * Math.PI / 180;
          const course = heading == null || dir * (c.tx * Math.sin(heading) - c.tz * Math.cos(heading)) > .5;
          const moving = v >= 3 && mvl > 3 && dir * (mvx * c.tx + mvz * c.tz) > mvl * .6;
          if (!moving || !course || (this.lastFix && f.t - this.lastFix.t > 1)) st.turnSince = null;
          else if (st.turnSince == null) st.turnSince = f.t;
          if (st.turnSince == null || f.t - st.turnSince < .45) dir = st.dir;
        }
      }
      if (r.ow && dir < 0) { if (v > 1) continue; dir = 1; }
      const band = r.ow ? c.width / 2 : c.width / 4, ctr = r.ow ? 0 : -dir * c.width / 4;
      /* how far outside your half of the road you are, counting past-the-end too (a road that has ended is not yours) */
      const out = Math.hypot(Math.max(0, Math.abs(c.d - ctr) - band), Math.sqrt(Math.max(0, c.dist * c.dist - c.d * c.d)));
      let cost = (out * out) / 16 + c.dist * 0.02;
      if (hv) cost += (1 - Math.abs(c.tx * hv[0] + c.tz * hv[1])) * (v > 4 ? 10 : 3);
      if (st && !st.free) {
        if (st.k === c.k) cost += 0;
        else if (net.joined(st.k, c.k)) cost += 0.4;
        else {
          cost += 2.5;
          // Prefer the established deck when both roads remain plausible in GPS space.
          const current = C.find(q => q.k === st.k);
          if (current && current.dist <= net.roads[st.k].w / 2 + 5 && Number.isFinite(current.h) && Number.isFinite(c.h)) {
            const dh = Math.abs(current.h - c.h);
            if (dh > JOIN_HEIGHT) cost += Math.min(8, (dh - JOIN_HEIGHT) * 2);
          }
        }
      }
      if (r.s === 'link') cost += 0.2;
      /* (split: see below) */
      let split = false;
      if (st && !st.free && c.k !== st.k && net.roads[st.k] && net.joined(st.k, c.k)) {
        const rs = net.roads[st.k], cs = C.find(x => x.k === st.k);
        split = !!cs && (st.dir > 0 ? rs.L - cs.s : cs.s) < 40;
      }
      const cand = Object.assign({ cost, dir, out, split }, c); now.set(c.k, cand);
      if (!best || cost < best.cost) best = cand;
    }
    /* (Nov 27 9:33 drive, end of the Champlain Bridge: the GPS was fully on the Nuns' Island ramp, but for 1.5 s the
       car took the branch going straight, 2.4 m away, then cut across the hatched tip to the ramp) where the road you
       are on ends in a split and the GPS is really on one of the branches, the branches it is not on count as worse
       (only then: it never pushes the car to some other road) */
    const br = [...now.values()].filter(c => c.split);
    if (br.length >= 2 && br.some(c => c.out < 0.5)) {
      for (const c of br) c.cost += Math.max(0, c.out - 0.8) * 0.6;
      best = null; for (const c of now.values()) if (!best || c.cost < best.cost) best = c;
    }
    /* (step 3) judge each road over the last ~1.2 s, not one fix: one odd GPS point near a junction can't flip the car
       onto the wrong branch and back */
    const A = this.acc || (this.acc = new Map()), dt0 = this.lastFix ? Math.max(0.02, Math.min(1, f.t - this.lastFix.t)) : 0.1;
    const keep = Math.exp(-dt0 / 1.2);
    for (const [k, sc] of A) if (!now.has(k)) { const n = sc + 3 * (1 - keep); if (n > 12) A.delete(k); else A.set(k, n); }
    for (const [k, c] of now) A.set(k, A.has(k) ? A.get(k) * keep + c.cost * (1 - keep) : c.cost + 0.8);
    let pick = best;
    if (pick && st && !st.free && pick.k !== st.k && now.has(st.k)) {
      const r = net.roads[st.k], cur = now.get(st.k);
      const atEnd = st.dir > 0 ? (r.L - cur.s < 12) : (cur.s < 12);
      /* at the end of the current road: take the best next one right away. Before the end: switch only when the other
         road is clearly better now AND has been better over the last second */
      // Do not let historical evidence replace a valid candidate with a
      // road that will immediately fail the common off-map cutoff below.
      const stay = cur.cost <= 14 && (atEnd ? cur.cost <= pick.cost + 0.3 :
        (cur.cost <= pick.cost + 1.2 || A.get(st.k) <= A.get(pick.k) + 0.3));
      if (stay) pick = Object.assign({}, cur, { dir: st.dir });
    }
    best = pick;
    if (!best || best.cost > 14) {                                 /* nowhere sensible: off the map (a lot, a garage) */
      if (st && !st.free) this.stats.lost++;
      this.st = { free: true, x: f.x, z: f.z, hd: f.hd, v, t: f.t, courseTrusted: corroboratedCourse }; this.lastFix = f; return;
    }
    const r = net.roads[best.k];
    const reversing = st && !st.free && st.k === best.k && st.dir !== best.dir;
    if (!st || st.free || st.k !== best.k || reversing) {
      if (st && !st.free && !reversing) {
        this.stats.switches++;
        if (!net.joined(st.k, best.k)) this.stats.jumps++;
      }
      /* lane: keep the same lane number across a junction when it still exists, else the measured one */
      const g0 = this.laneGeo(r, best.dir, 0, best.width), u = laneTravelU(best.dir, best.width, best.d);
      const meas = Math.max(0, Math.min(r.ln - 1, Math.floor(lanePosition(r, best, u, g0.lw))));
      /* (v3, Nov 26 17:06 drive: where lanes are added or merge, keeping the lane NUMBER moved the car sideways) keep the
         car where it is drawn across the road instead, and pick the lane under it on the new road */
      let lane = meas, lat = this.laneGeo(r, best.dir, meas, best.width, best).off;
      if (st && !st.free && !reversing) {
        const here = this.raw && net.near(this.raw.x, this.raw.z, 12).find(c => c.k === best.k);
        if (here) {
          const uh = laneTravelU(best.dir, here.width, here.d);
          lane = Math.max(0, Math.min(r.ln - 1, Math.floor(lanePosition(r, here, uh, this.laneGeo(r,best.dir,0,here.width).lw))));
          /* (Nov 27 9:33 drive, end of the Champlain Bridge: switching onto the narrower ramp, the car was kept at the road's
             very edge, half of it over the side) the car's centre stays at least half a car inside the edge */
          const lim = Math.max(0, here.width / 2 - Math.max(1.0, this.laneGeo(r,best.dir,0,here.width).lw / 2)); lat = Math.max(-lim, Math.min(lim, here.d));
        } else if (net.joined(st.k,best.k)) {
          const old = net.roads[st.k], q = net.at(st.k,st.s), next = net.at(best.k,best.s);
          const alignment = (q.tx*st.dir)*(next.tx*best.dir)+(q.tz*st.dir)*(next.tz*best.dir);
          if(alignment>0.85 && Number.isFinite(st.lat)){
            const lateral=st.lat*(q.tx*next.tx+q.tz*next.tz);
            const uh=laneTravelU(best.dir, best.width, lateral);
            lane=Math.max(0,Math.min(r.ln-1,Math.floor(lanePosition(r, best, uh, g0.lw))));
            const lim=Math.max(0,best.width/2-Math.max(1,g0.lw/2));
            lat=Math.max(-lim,Math.min(lim,lateral));
          }
        }
      }
      /* (v3, Nov 26 drive: right after turning onto the next road the car raced ~5 m ahead) start on the new road where the
         car is drawn now, not where the GPS is: the gentle catch-up below closes any gap instead of a sudden slide */
      let s0 = best.s;
      if (st && !st.free && !reversing && this.raw) for (const c of net.near(this.raw.x, this.raw.z, 12)) if (c.k === best.k && Math.abs(c.s - best.s) < 20) s0 = c.s;
      this.st = { k: best.k, dir: best.dir, s: s0, lane, lat, v, t: f.t, acc: 0 };
    } else {
      /* (v3, Nov 26 drive: pulling away from a stop, the car surged ahead at twice your speed for a second) the GPS's
         own speed lags when you speed up, so the car fell behind and then raced to catch up. Now the speed also comes
         from how fast the GPS moves along the road over the last second, and catching up is spread out gently */
      const dt = Math.max(0, f.t - st.t);
      const HS = st.hs || (st.hs = []); HS.push([f.t, best.s]); while (HS.length > 2 && f.t - HS[0][0] > 1.2) HS.shift();
      let vAlong = null; if (f.t - HS[0][0] > 0.6) vAlong = Math.max(0, (best.s - HS[0][1]) * st.dir / (f.t - HS[0][0]));
      const vUse = vAlong != null && vAlong > v && vAlong < v * 1.6 + 3 ? (v + vAlong) / 2 : v;
      /* (the GPS sends nothing while you're stopped, sometimes for 20 s: the next fix must not move the car all at once) */
      const sPred = st.s + st.dir * ((st.v + vUse) / 2) * Math.min(dt, 1), gap = best.s - sPred;
      const cap = (0.2 * vUse + 0.3 + 0.1 * Math.abs(gap)) * Math.min(dt, 0.25);   /* at most ~20% faster or slower than you, a bit more if far off */
      let s = sPred + Math.max(-cap, Math.min(cap, 0.15 * gap));
      if (Math.abs(gap) > 25) s = best.s;                          /* far off: trust the GPS */
      else if ((s - st.s) * st.dir < 0) s = st.s;                  /* never backwards */
      st.s = Math.max(0, Math.min(r.L, s)); st.v = vUse; st.t = f.t; st.dir = best.dir;
      /* lane change only when the GPS stays in the other lane for 2.5 s and is clearly in it */
      const g0 = this.laneGeo(r, st.dir, 0, best.width), u = laneTravelU(st.dir, best.width, best.d);
      const meas = Math.max(0, Math.min(r.ln - 1, Math.floor(lanePosition(r, best, u, g0.lw))));
      /* (v3, Nov 26 15:27 drive: the car changed lanes on the Champlain Bridge while you didn't) the GPS slowly drifts
         sideways, a couple of metres over a minute; that alone moved the car to another lane. A real lane change is a
         quick sideways move (about a lane in a few seconds): now the car changes lane only after one; a slow drift
         changes it only if it stays in the other lane for half a minute (to correct a wrong start) */
      const precise = !Number.isFinite(f.acc) || f.acc <= Math.max(2.5, .9 * g0.lw);
      if (!precise || v < 2) {
        st.lh = []; st.acc = 0; st.slow = 0; st.pendingLane = null;
        this.lastFix = f;
        return;
      }
      const laneU = r.wp || r.lp ? lanePosition(r, best, u, g0.lw) : u;
      const LH = st.lh || (st.lh = []); LH.push([f.t, laneU]); while (LH.length > 2 && f.t - LH[0][0] > 8) LH.shift();
      const scaled = r.wp || r.lp;
      const moved = (laneU - LH[0][1]) * (scaled ? g0.lw : 1);
      const off = (scaled ? laneU * g0.lw : u) - (st.lane + 0.5) * g0.lw;
      const out = meas !== st.lane && Math.abs(off) > 0.8 * g0.lw;
      const quick = out && Math.sign(moved) === Math.sign(off) && Math.abs(moved) > 0.55 * g0.lw;
      // Evidence must be continuous and refer to the same candidate lane.
      // A GPS outage or alternating candidate must not accumulate a lane change.
      if (!out || dt > 2 || st.pendingLane !== meas) {
        st.acc = 0; st.slow = 0; st.pendingLane = out ? meas : null;
      } else {
        st.acc = quick ? st.acc + dt : 0;
        st.slow = (st.slow || 0) + dt;
      }
      if (st.acc > 2.0 || st.slow > 30) { st.lane += Math.sign(meas - st.lane); st.acc = 0; st.slow = 0; st.pendingLane = null; st.lh = [[f.t, laneU]]; this.stats.laneChanges++; }
      st.lane = Math.min(st.lane, r.ln - 1);
    }
    this.lastFix = f;
  };
  /* where to draw the car at time t (between fixes it keeps moving at your speed along the lane) */
  Track.prototype.pose = function (t, dt) {
    const st = this.st, net = this.net; if (!st) return null;
    const predictionSpeed = t - st.t < 1 ? st.v : 0;
    if (st.free) {
      const hd3 = st.hd != null && st.v >= 1.5 ?
        Math.atan2(Math.sin(st.hd * Math.PI / 180), -Math.cos(st.hd * Math.PI / 180)) :
        (this.raw?.hd3 ?? this.yaw ?? 0);
      const age = Math.max(0, t - st.t), moving = st.hd != null && st.v >= 1.5 && age < 1;
      const step = moving ? st.v * Math.min(age, .5) : 0;
      return this.blend({ x: st.x + Math.sin(hd3)*step, z: st.z + Math.cos(hd3)*step,
        h: 0, hd3, free: true, courseTrusted: moving && st.courseTrusted }, dt, moving ? st.v : 0);
    }
    let k = st.k, dir = st.dir, s = st.s + dir * st.v * Math.max(0, Math.min(1, t - st.t));
    let r = net.roads[k], lane = st.lane;
    /* past the end of this road piece: carry on into the connecting piece that continues straightest */
    for (let n = 0; n < 3 && (s > r.L || s < 0); n++) {
      const e = s > r.L ? 1 : 0, over = e ? s - r.L : -s, here = net.at(k, e ? r.L : 0);
      let nb = null, bd = -2;
      for (const [k2, s2] of r.ends[e]) {
        const r2 = net.roads[k2]; if (SLOW_ONLY[r2.s] && st.v > 5) continue;
        const p2 = net.at(k2, s2);
        for (const d2 of [1, -1]) {
          if (r2.ow && d2 < 0) continue;
          if ((d2 > 0 && s2 > r2.L - 1) || (d2 < 0 && s2 < 1)) continue;   /* (that way the road ends right here) */
          const dot = (here.tx * dir) * (p2.tx * d2) + (here.tz * dir) * (p2.tz * d2);
          if (dot > bd) { bd = dot; nb = [k2, d2, s2 + d2 * over]; }
        }
      }
      if (!nb || bd < 0.3) { s = Math.max(0, Math.min(r.L, s)); break; }
      // Preserve physical lane position across experimental width-profile seams.
      const next = net.roads[nb[0]];
      if (r.wp || next.wp || r.ln !== next.ln || r.ow !== next.ow || dir !== nb[1] || Math.abs(r.w-next.w)>0.05) {
        const oldOff = this.laneGeo(r,dir,Math.min(lane,r.ln-1),here.width,here).off;
        const q = net.at(nb[0],nb[2]-nb[1]*over);
        const x = here.x+here.tz*oldOff, z = here.z-here.tx*oldOff;
        const lateral = (x-q.x)*q.tz-(z-q.z)*q.tx;
        let err = Infinity, pick = 0;
        for(let j=0;j<next.ln;j++){
          const d = Math.abs(this.laneGeo(next,nb[1],j,q.width,q).off-lateral);
          if(d<err){err=d;pick=j;}
        }
        lane=pick;
      }
      k = nb[0]; dir = nb[1]; s = nb[2]; r = next;
    }
    /* glide toward the lane's centre (about 1.5 m/s sideways) */
    const p = net.at(k, s);
    const want = this.laneGeo(r, dir, Math.min(lane, r.ln - 1), p.width,p).off;
    if (k === st.k) { const step = 1.5 * (dt || 0.033); st.lat += Math.max(-step, Math.min(step, want - st.lat)); }
    const lat = k === st.k ? st.lat : want;
    /* left of drawing direction is (tz, -tx) */
    return this.blend({ x: p.x + p.tz * lat, z: p.z - p.tx * lat, h: p.h, hd3: Math.atan2(p.tx * dir, p.tz * dir), k, dir, seg: p.i, supportedFix: k === st.k && t - st.t < .5, matchedHd3:Math.atan2(p.tx * dir, p.tz * dir), lane: Math.min(lane,r.ln-1), road: r, cx: p.x, cz: p.z, nx: p.tz, nz: -p.tx }, dt, predictionSpeed);
  };
  /* when the answer changes suddenly (a new road chosen at a junction), slide there over about a second instead of jumping
     (v3, Nov 26: was half a second, which looked like a push forward after turns) */
  Track.prototype.blend = function (p, dt, predictionSpeed) {
    const r0 = this.raw, v = predictionSpeed || 0; dt = dt || 0.033;
    this.ox = this.ox || 0; this.oz = this.oz || 0; this.oy = this.oy || 0; this.oh = this.oh || 0;
    if (r0) {
      /* where the car should be if it just kept going: last answer moved forward at your speed */
      const ex = r0.x + Math.sin(p.hd3) * v * dt, ez = r0.z + Math.cos(p.hd3) * v * dt, jump = Math.hypot(p.x - ex, p.z - ez);
      // Preserve continuity across station rebases and road transitions.
      const handoff = p.free !== r0.free || p.k !== r0.k || p.dir !== r0.dir;
      if (!(p.free && r0.free) && jump > 0.25 && jump < 40) { this.ox += ex - p.x; this.oz += ez - p.z; this.oy += (r0.h || 0) - p.h; }
      let dh = p.hd3 - r0.hd3; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); if (p.free) this.oh = 0; else if (handoff && Math.abs(dh) > 0.12) this.oh -= dh;
    }
    this.raw = p;
    const k = Math.exp(-dt / 0.8);
    /* (v3, Nov 26, 9:49 drive: after slow turns the car still swung forward at twice your speed) the slide is also limited
       in speed: never more than about half your speed on top of your own, so the car never looks like it's racing */
    const o = Math.hypot(this.ox, this.oz), shrink = o * (1 - k), maxStep = (0.5 * v + 1.0) * dt;
    const ko = o > 0 && shrink > maxStep ? (o - maxStep) / o : k;
    this.ox *= ko; this.oz *= ko; this.oy *= k; this.oh *= k;
    const q = Object.assign({}, p, { x: p.x + this.ox, z: p.z + this.oz, h: p.h + this.oy, hd3: p.hd3 + this.oh });
    /* (step 3) the car steers like a car: it follows its lane with a quarter-second of give, so a sharp corner in the map
       (two roads meeting at a junction) becomes a smooth arc instead of a snap; on straight roads nothing changes */
    const lp = this.lp;
    if (lp && Math.hypot(q.x - lp.x, q.z - lp.z) < 30) {
      const a = 1 - Math.exp(-dt / 0.25), nx = lp.x + (q.x - lp.x) * a, nz = lp.z + (q.z - lp.z) * a;
      let dh = q.hd3 - lp.hd3; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      this.lp = { x: nx, z: nz, h: lp.h + (q.h - lp.h) * a, hd3: lp.hd3 + dh * (1 - Math.exp(-dt / 0.3)) };
    } else this.lp = { x: q.x, z: q.z, h: q.h, hd3: q.hd3 };
    /* (Nov 27 9:33 drive, end of the Champlain Bridge: where the ramp splits off, the slide from the old road kept the car
       going straight for a second, into the gap between the two roads, then it came back) the car is never drawn past the
       edge of the asphalt: when it would stick out of every road around it, it is moved sideways back onto its own
       road (only sideways, so it never jumps forward or back). Inside a junction, where another road's surface is under
       it, nothing changes */
    if (p.road && p.cx != null) {
      const lp2 = this.lp, cw = 0.95;
      let o = Infinity, mine = null;
      for (const c of this.net.near(lp2.x, lp2.z, 15)) {
        const r = this.net.roads[c.k]; if (c.k === p.k) mine = c;
        if (SLOW_ONLY[r.s] || !sameLevel(p.h, c)) continue; o = Math.min(o, c.dist - c.width / 2);
      }
      const over = o + cw;
      if (over > 0.05 && over < 3 && mine && mine.dist > 1e-3 && mine.dist < mine.width / 2 + 3) {
        /* toward the nearest point of its own road, just enough to be back on the asphalt, and gently (at most about
           half a metre a frame), so it is a glide, never a jump. Far from any road (a lot, a garage) it is left alone */
        const lim = Math.max(0, mine.width / 2 - cw), mv = Math.min(over, Math.max(0, mine.dist - lim), 15 * (dt || 0.033));
        const ux = (mine.px - lp2.x) / mine.dist, uz = (mine.pz - lp2.z) / mine.dist;
        if (mv > 0) { lp2.x += ux * mv; lp2.z += uz * mv; this.ox += ux * mv; this.oz += uz * mv; this.edgeFix = (this.edgeFix || 0) + 1; }
      }
    }
    // Recover from display compensation only when the fix and raw pose
    // independently support the same strip. Keep the rate limit through
    // re-entry, so handing control back to the blend cannot cause a jump.
    const recovering = p.road && this.surfaceRecovery === p.road.g;
    this.surfaceRecovery = null;
    const fix = this.lastFix;
    if (this.surface && lp && p.road && (recovering ||
        (p.supportedFix && Number.isFinite(fix?.acc) && fix.acc <= 5))) {
      const support = (x, z) => this.surface(p, x, z);
      const mx = this.lp.x - lp.x, mz = this.lp.z - lp.z;
      const lateral = Math.abs(mx * p.nx + mz * p.nz);
      const tooFast = lateral > 3 * dt || Math.hypot(mx, mz) > (v + 2) * dt;
      const sideError = (x,z) => Math.abs((p.x-x)*p.nx+(p.z-z)*p.nz);
      // For a pose already outside, leave a converging blend in control
      // so recovery cannot prolong the departure.
      const carriedSide = Math.abs(this.ox*p.nx+this.oz*p.nz);
      // A sideways handoff offset larger than the forward distance over
      // its decay window deserves recovery even when slowly converging.
      const offsetDominates = carriedSide > Math.max(1, v * .8);
      const enteringRecovery = !support(this.lp.x, this.lp.z) &&
        (offsetDominates || support(lp.x, lp.z) || sideError(this.lp.x,this.lp.z) >= sideError(lp.x,lp.z));
      const needsRecovery = (recovering && tooFast) || enteringRecovery;
      if (needsRecovery && p.supportedFix && Number.isFinite(fix?.acc) && fix.acc <= 5 &&
          support(fix.x, fix.z) && support(p.x, p.z)) {
        const dx = p.x - lp.x, dz = p.z - lp.z;
        // Sideways recovery must not scale down valid progress along
        // the strip. Split the step in the target road's local basis and
        // preserve the existing total and lateral movement budgets.
        const maxStep = (v + 2) * dt;
        const side = Math.max(-3*dt, Math.min(3*dt, dx*p.nx + dz*p.nz));
        const limitedSide = Math.max(-maxStep, Math.min(maxStep,side));
        const reach = Math.sqrt(Math.max(0,maxStep*maxStep-limitedSide*limitedSide));
        const along = Math.max(-reach, Math.min(reach, dx*p.nz - dz*p.nx));
        const x = lp.x + along*p.nz + limitedSide*p.nx;
        const z = lp.z - along*p.nx + limitedSide*p.nz;
        if (support(x, z) || !support(lp.x, lp.z)) {
          this.lp.x = x;
          this.lp.z = z;
        } else {
          this.lp.x = lp.x;
          this.lp.z = lp.z;
        }
        this.surfaceRecovery = p.road.g;
        const decay = Math.exp(-dt / .25);
        this.ox *= decay;
        this.oz *= decay;
      } else if (recovering && tooFast) {
        // The fix can leave the strip before the display catches up. End
        // surface steering here, but hand back to the ordinary blend
        // gradually instead of applying the accumulated gap in one frame.
        const fraction = Math.min(1, (v + 2) * dt / (Math.hypot(mx, mz) || 1),
          lateral > 0 ? 3 * dt / lateral : 1);
        this.lp.x = lp.x + mx * fraction;
        this.lp.z = lp.z + mz * fraction;
        this.surfaceRecovery = p.road.g;
      }
    }
    const out = Object.assign(q, this.lp);
    /* (Nov 27, 19:17 drive: "the car is just shifting, not turning like a normal car") the car's nose points where the car
       is really going: its own drawn path over the last ~0.3 s (the road's direction alone left it sliding sideways
       through turns and slides). Slow or stopped: the road's direction. It turns at most ~57° a second, like a car */
    const vv = v, H = this.drawn || (this.drawn = []);
    this.clk = (this.clk || 0) + dt; H.push([this.clk, out.x, out.z]); while (H.length > 2 && this.clk - H[1][0] > 0.3) H.shift();
    // Corroborated free-driving course already passed the fix-history
    // checks. Use the single final yaw filter to avoid cascading heading
    // lag while keeping the same rate limit and stationary behavior.
    let want = p.courseTrusted ? p.hd3 : out.hd3;
    const a0 = H[0], mvd = Math.hypot(out.x - a0[1], out.z - a0[2]);
    if (!p.free && vv > 1.5 && mvd > 0.6 && Math.hypot(out.x - a0[1], out.z - a0[2]) < 30) {
      let dm = Math.atan2(out.x - a0[1], out.z - a0[2]) - out.hd3; dm = Math.atan2(Math.sin(dm), Math.cos(dm));
      if (Math.abs(dm) < 1.4) want = out.hd3 + dm * Math.min(1, (vv - 1.5) / 2.5);   /* (backwards or sideways jumps: ignored) */
    }
    if (this.yaw == null || Math.abs(this.clk - (this.yawT || 0)) > 1) this.yaw = want;
    let dy = want - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    const stepY = dy * (1 - Math.exp(-dt / 0.2)), maxY = 1.0 * dt;
    this.yaw += Math.max(-maxY, Math.min(maxY, stepY)); this.yawT = this.clk;
    out.hd3 = this.yaw;
    return out;
  };
  const api = { Net, Track };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MKLanes = api;
})(typeof window !== 'undefined' ? window : globalThis);
