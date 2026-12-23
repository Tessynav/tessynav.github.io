/* Converts a Sketchfab car .glb into the flat layout the app's car loader reads (scene.js loadCar):
   - every part baked into car space: x right, y up (wheels on y = 0), front toward -z, real length in metres, centred
   - one root node per (part group, material): "Body_<role>" or "Wheel{F|R}{L|R}_<role>" (a wheel's vertices are
     relative to its node's translation, the wheel centre, so the front wheels can steer)
   - roles: paint, glass, tail, tire, rim, lens, x (anything else); material names kept as they are
   - meshes welded and simplified with meshoptimizer, textures at most 1024 px, WebP
   usage (from v2/tools, with npm i @gltf-transform/core @gltf-transform/extensions meshoptimizer sharp):
     node carconvert.mjs <key> <original.glb>     writes ../assets/<key>.glb
   A new model (e.g. model3h, the Highland: written as ../assets/model3-highland.glb) needs its entry in CFG first: its real length,
   the turn that puts its front toward -z, and which of its materials are the paint, glass, tail lamps and tyres (see dump.mjs). */
import { NodeIO, Document, VertexLayout } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'fs';

const A = new URL('../assets/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const CFG = {
  cybertruck: { len: 5.68, rotY: 180, tris: 40000, paint: ['Material'], glass: ['Material.001', 'Material.002'], tail: ['Material.005'], tire: ['Material.006'], rimM: ['Material.007'] },
  models: { len: 4.97, rotY: 90, tris: 40000, atlasPaint: true },
  modelx: { len: 5.06, rotY: 0, tris: 60000, paint: ['Diamond_Black', 'Diamond_Black_-_Fade'],
    glass: ['GlassFadeSkybox', 'GlassTintedFadeSkybox', 'GlassTintedSkybox', 'GlassSkybox'], lens: ['Glass_Lights'],
    tail: ['Model_X_lamps_emissive'], tire: ['Tires'], rimM: ['Slipstream_Silver_Wheel', 'Brakes'],
    drop: ['Interior', 'InteriorFade', 'Screen', 'GlassInteriorFade', 'Glass_Interior_Tinted', 'GlassInteriorTintedFade', 'Glass_Interior'] },
  modely: { len: 4.75, rotY: 180, tris: 60000, paint: ['Carro_Pintura'], glass: ['Carro_Vidros2'],
    tail: ['Carro_Metal_Vermelho', 'Carro_Metal_Vermelho_1', 'Carro_Metal_Vermelho_2', 'Carro_Metal_Vermelho_3', 'Carro_Vidro_Vermelho2', 'Carro_Metal_Lanterna_Traseira'],
    tire: ['Carro_Pneu'], rimM: ['Carro_Freio', 'Carro_Freio_Disco'], drop: ['Carro_Interno'] },
  'modely-juniper': { len: 4.79, rotY: 0, tris: 60000, paint: ['Quicksilver', 'Quicksilver_-_PaintRough'],
    glass: ['GlassWindowsDark', 'GlassSkybox', 'GlassTopFade', 'GlassSkyboxFade'], lens: ['Glass_Lights'],
    tail: ['Lamps_emissive'], tire: ['Tire'], rimM: ['Arachnid_V2_21', 'Brakes'],
    drop: ['Hidden_Studio_inactive_variant', 'Wood_uv0', 'Interior_White', 'Interior_Fade', 'White_Seats', 'Display', 'Glass_Interior', 'Glass_Interior_Fade', 'SeatbeltBezel', 'Pillar'] },
  model3: { len: 4.72, rotY: 0, tris: 60000, paint: ['primary', 'primary.001', 'primary.002'], glass: ['glass.0', 'glass.1'],
    tail: ['right_rear_light', 'left_rear_light', 'breaklight_l', 'tembus_red.0', 'satin_red.0', 'revlight_L', 'indicator_rr', 'indicator_lr'],
    tire: ['wheels.3'], rimM: ['wheels.0', 'wheels.1', 'wheels.2', 'wheels.4', 'wheels.6', 'hub_rb.0', 'hub_rf.0', 'hub_rf.1'],
    drop: ['chassis.0', 'Carpet.0', 'Carpet_Light.0', 'texture_Buttons.0', 'LCDs.0', 'Seat_Leather_white.0', 'mirror_inside.0', 'belt.0', 'Putih.0', 'primary.004'] },
};

const key = process.argv[2], C = CFG[key];
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(process.argv[3]);
const root = doc.getRoot();
const has = (l, n) => !!(l && l.includes(n));

/* 1. triangle soup per material, in world space */
const mats = new Map();   /* material -> {pos:[], nrm:[], uv:[]} (flat, 3 verts per triangle) */
const mul = (m, x, y, z, w) => [m[0] * x + m[4] * y + m[8] * z + m[12] * w, m[1] * x + m[5] * y + m[9] * z + m[13] * w, m[2] * x + m[6] * y + m[10] * z + m[14] * w];
const scene = root.getDefaultScene() || root.listScenes()[0];
scene.traverse(node => {
  const mesh = node.getMesh(); if (!mesh) return;
  const M = node.getWorldMatrix();
  /* normal matrix: inverse transpose of the upper 3x3 */
  /* the normals: by the cofactor matrix (the inverse transpose, up to scale); N is row-major: n'_r = sum_c N[r*3+c] n_c */
  const at = (r, c) => M[c * 4 + r];
  const minor = (r, c) => { const rs = [0, 1, 2].filter(x => x !== r), cs = [0, 1, 2].filter(x => x !== c); return at(rs[0], cs[0]) * at(rs[1], cs[1]) - at(rs[0], cs[1]) * at(rs[1], cs[0]); };
  const N = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) N.push(((r + c) % 2 ? -1 : 1) * minor(r, c));
  const det = at(0, 0) * N[0] + at(0, 1) * N[1] + at(0, 2) * N[2];
  const flip = det < 0;
  for (const p of mesh.listPrimitives()) {
    if (p.getMode() !== 4) continue;
    const m = p.getMaterial(); if (!m || has(C.drop, m.getName())) continue;
    if (m.getAlphaMode() === 'BLEND' && m.getBaseColorFactor()[3] < 0.02) continue;
    const P = p.getAttribute('POSITION'), Nn = p.getAttribute('NORMAL'), U = p.getAttribute('TEXCOORD_0'), I = p.getIndices();
    const tt = m.getBaseColorTextureInfo() && m.getBaseColorTextureInfo().getExtension('KHR_texture_transform');
    const n = I ? I.getCount() : P.getCount();
    let o = mats.get(m); if (!o) mats.set(m, o = { pos: [], nrm: [], uv: [] });
    const e = [], f = [], g = [];
    for (let t = 0; t + 2 < n; t += 3) {
      const ids = [0, 1, 2].map(k => I ? I.getScalar(t + k) : t + k);
      if (flip) ids.reverse();
      for (const id of ids) {
        P.getElement(id, e); const w = mul(M, e[0], e[1], e[2], 1); o.pos.push(w[0], w[1], w[2]);
        if (Nn) { Nn.getElement(id, f); const sg = det < 0 ? -1 : 1;
          o.nrm.push(sg * (N[0] * f[0] + N[1] * f[1] + N[2] * f[2]), sg * (N[3] * f[0] + N[4] * f[1] + N[5] * f[2]), sg * (N[6] * f[0] + N[7] * f[1] + N[8] * f[2])); } else o.nrm.push(0, 1, 0);
        if (U) { U.getElement(id, g); let u = g[0], v = g[1];
          if (tt) { const s = tt.getScale(), of = tt.getOffset(), r = tt.getRotation(), c = Math.cos(r), sn = Math.sin(r);
            const su = u * s[0], sv = v * s[1]; u = c * su + sn * sv + of[0]; v = -sn * su + c * sv + of[1]; }
          o.uv.push(u, v); } else o.uv.push(0, 0);
      }
    }
  }
});

/* 2. orientation, scale, ground */
const rot = C.rotY * Math.PI / 180, cr = Math.cos(rot), sr = Math.sin(rot);
for (const o of mats.values()) for (const arr of [o.pos, o.nrm]) for (let i = 0; i < arr.length; i += 3) {
  const x = arr[i], z = arr[i + 2]; arr[i] = cr * x + sr * z; arr[i + 2] = -sr * x + cr * z; }
const bb = (filter) => { const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (const [m, o] of mats) { if (filter && !filter(m)) continue; for (let i = 0; i < o.pos.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], o.pos[i + k]); mx[k] = Math.max(mx[k], o.pos[i + k]); } }
  return { mn, mx }; };
let B = bb();
const S = C.len / (B.mx[2] - B.mn[2]);
const cx = (B.mn[0] + B.mx[0]) / 2, cz = (B.mn[2] + B.mx[2]) / 2;
const tireB = C.tire ? bb(m => has(C.tire, m.getName())) : B;
const gy = tireB.mn[1];
for (const o of mats.values()) {
  for (let i = 0; i < o.pos.length; i += 3) { o.pos[i] = (o.pos[i] - cx) * S; o.pos[i + 1] = (o.pos[i + 1] - gy) * S; o.pos[i + 2] = (o.pos[i + 2] - cz) * S; }
  for (let i = 0; i < o.nrm.length; i += 3) { const l = Math.hypot(o.nrm[i], o.nrm[i + 1], o.nrm[i + 2]) || 1; o.nrm[i] /= l; o.nrm[i + 1] /= l; o.nrm[i + 2] /= l; }
}
B = bb();
console.log(key, 'size', (B.mx[0] - B.mn[0]).toFixed(2), (B.mx[1] - B.mn[1]).toFixed(2), (B.mx[2] - B.mn[2]).toFixed(2), 'ymin', B.mn[1].toFixed(3));

/* 3. the wheels: from the tyres, one per corner */
const wheels = [];
if (C.tire) for (const [sx, sz, nm] of [[-1, -1, 'WheelFL'], [1, -1, 'WheelFR'], [-1, 1, 'WheelRL'], [1, 1, 'WheelRR']]) {
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (const [m, o] of mats) { if (!has(C.tire, m.getName())) continue;
    for (let i = 0; i < o.pos.length; i += 3) { if (Math.sign(o.pos[i]) !== sx || Math.sign(o.pos[i + 2]) !== sz) continue; for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], o.pos[i + k]); mx[k] = Math.max(mx[k], o.pos[i + k]); } } }
  const c = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2], R = Math.max(mx[1] - mn[1], mx[2] - mn[2]) / 2;
  wheels.push({ nm, c, R, x0: Math.min(mn[0], mx[0]), x1: Math.max(mn[0], mx[0]) });
  console.log(nm, c.map(v => v.toFixed(3)).join(','), 'R', R.toFixed(3));
}
const wheelOf = (pos, i) => {   /* the wheel a triangle (verts i..i+8) lies wholly inside, or null */
  for (const w of wheels) { let ok = true;
    for (let k = 0; k < 9 && ok; k += 3) { const x = pos[i + k], y = pos[i + k + 1], z = pos[i + k + 2];
      if (x < w.x0 - 0.03 || x > w.x1 + 0.03 || Math.hypot(y - w.c[1], z - w.c[2]) > w.R * 1.01) ok = false; }
    if (ok) return w; }
  return null; };

/* 4. the Model S atlas: one material for everything; its red painted triangles become the paint */
let atlasPaint = null;
if (C.atlasPaint) {
  const [m] = [...mats.keys()]; const img = m.getBaseColorTexture().getImage();
  const { data, info } = await sharp(Buffer.from(img)).raw().toBuffer({ resolveWithObject: true });
  const texel = (u, v) => { u -= Math.floor(u); v -= Math.floor(v); const x = Math.min(info.width - 1, Math.floor(u * info.width)), y = Math.min(info.height - 1, Math.floor(v * info.height)), o = (y * info.width + x) * info.channels; return [data[o], data[o + 1], data[o + 2]]; };
  atlasPaint = (o, i) => { let red = 0; const j = i / 3 * 2;
    for (const [u, v] of [[(o.uv[j] + o.uv[j + 2] + o.uv[j + 4]) / 3, (o.uv[j + 1] + o.uv[j + 3] + o.uv[j + 5]) / 3], [o.uv[j], o.uv[j + 1]], [o.uv[j + 2], o.uv[j + 3]], [o.uv[j + 4], o.uv[j + 5]]]) {
      const [r, g, b] = texel(u, v); if (r > 70 && r > g * 1.7 && r > b * 1.7) red++; }
    return red >= 2; };
}

/* 5. groups: (node name, material) -> triangles */
const groups = new Map();
const roleOf = (n, z) => has(C.paint, n) ? 'paint' : has(C.glass, n) ? 'glass' : has(C.lens, n) ? 'lens' : has(C.tire, n) ? 'tire' : has(C.rimM, n) ? 'rim' : (has(C.tail, n) && z > 0) ? 'tail' : 'x';
for (const [m, o] of mats) {
  const n = m.getName();
  for (let i = 0; i < o.pos.length; i += 9) {
    const z = (o.pos[i + 2] + o.pos[i + 5] + o.pos[i + 8]) / 3;
    let role = roleOf(n, z);
    if (atlasPaint && atlasPaint(o, i)) role = 'paint';
    const w = (role === 'paint' || role === 'glass' || role === 'lens' || role === 'tail') ? null : wheelOf(o.pos, i);
    if (w && role === 'x') role = 'rim';
    const gk = (w ? w.nm : 'Body') + '_' + role + '|' + n;
    let g = groups.get(gk); if (!g) groups.set(gk, g = { node: (w ? w.nm : 'Body') + '_' + role, w, m, role, pos: [], nrm: [], uv: [] });
    for (let k = 0; k < 9; k++) { g.pos.push(o.pos[i + k] - (w ? w.c[k % 3] : 0)); g.nrm.push(o.nrm[i + k]); }
    const j = i / 3 * 2; for (let k = 0; k < 6; k++) g.uv.push(o.uv[j + k]);
  }
}

/* 6. weld + simplify each group */
await MeshoptSimplifier.ready;
let totalTris = 0; for (const g of groups.values()) totalTris += g.pos.length / 9;
const ratio = Math.min(1, C.tris / totalTris);
console.log('tris in', totalTris, 'ratio', ratio.toFixed(3));
const out = new Document(); const buf = out.createBuffer();
const oScene = out.createScene('car'); out.getRoot().setDefaultScene(oScene);
const texCache = new Map();
const texOf = async (t, gray) => {
  const k = t.getName() + '|' + t.getImage().byteLength + '|' + gray; if (texCache.has(k)) return texCache.get(k);
  let s = sharp(Buffer.from(t.getImage())); const md = await s.metadata();
  const lim = Math.min(1024, md.width, md.height); s = s.resize(lim, lim, { fit: 'fill' });
  if (gray) s = s.extractChannel(0).linear(1.15, 0).toColourspace('srgb');
  const img = await s.webp({ quality: 82 }).toBuffer();
  const tex = out.createTexture(t.getName()).setImage(img).setMimeType('image/webp'); texCache.set(k, tex); return tex;
};
const matCache = new Map();
const matOf = async (m, role) => {
  const k = m.getName() + '|' + (role === 'paint' && C.atlasPaint ? 'p' : ''); if (matCache.has(k)) return matCache.get(k);
  const nm = out.createMaterial(m.getName()).setBaseColorFactor(m.getBaseColorFactor()).setMetallicFactor(m.getMetallicFactor()).setRoughnessFactor(m.getRoughnessFactor())
    .setAlphaMode(m.getAlphaMode()).setDoubleSided(m.getDoubleSided()).setEmissiveFactor(m.getEmissiveTexture() ? [0, 0, 0] : m.getEmissiveFactor());   /* (a glow picture is not kept: nor its strength) */
  const t = (role === 'paint' && C.paintFlat) ? null : m.getBaseColorTexture(); if (t) nm.setBaseColorTexture(await texOf(t, role === 'paint' && C.atlasPaint));
  matCache.set(k, nm); return nm;
};
let trisOut = 0, vertsOut = 0;
for (const g of groups.values()) {
  const nT = g.pos.length / 9, textured = !!g.m.getBaseColorTexture() && !(g.role === 'paint' && C.paintFlat);
  /* weld: identical position, normal and uv */
  const map = new Map(), P = [], Nm = [], U = [], idx = new Uint32Array(nT * 3);
  for (let v = 0; v < nT * 3; v++) {
    const q = (x, s) => Math.round(x * s);
    const k = q(g.pos[v * 3], 1e4) + ',' + q(g.pos[v * 3 + 1], 1e4) + ',' + q(g.pos[v * 3 + 2], 1e4) + ',' + q(g.nrm[v * 3], 100) + ',' + q(g.nrm[v * 3 + 1], 100) + ',' + q(g.nrm[v * 3 + 2], 100) + (textured ? ',' + q(g.uv[v * 2], 1e4) + ',' + q(g.uv[v * 2 + 1], 1e4) : '');
    let id = map.get(k); if (id == null) { id = P.length / 3; map.set(k, id); P.push(g.pos[v * 3], g.pos[v * 3 + 1], g.pos[v * 3 + 2]); Nm.push(g.nrm[v * 3], g.nrm[v * 3 + 1], g.nrm[v * 3 + 2]); U.push(g.uv[v * 2], g.uv[v * 2 + 1]); }
    idx[v] = id;
  }
  let ind = idx;
  const P32 = new Float32Array(P);
  if (ratio < 1 && nT > 60) {
    const target = Math.max(36, Math.floor(nT * ratio) * 3);
    const [r] = MeshoptSimplifier.simplify(idx, P32, 3, target, 0.0025, ['LockBorder']);
    if (r.length >= 3) ind = r;
  }
  /* drop vertices no longer used */
  const remap = new Int32Array(P.length / 3).fill(-1), P2 = [], N2 = [], U2 = [];
  const I2 = new Uint32Array(ind.length);
  for (let i = 0; i < ind.length; i++) { const v = ind[i]; if (remap[v] < 0) { remap[v] = P2.length / 3; P2.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); N2.push(Nm[v * 3], Nm[v * 3 + 1], Nm[v * 3 + 2]); U2.push(U[v * 2], U[v * 2 + 1]); } I2[i] = remap[v]; }
  const nv = P2.length / 3; trisOut += I2.length / 3; vertsOut += nv;
  const prim = out.createPrimitive()
    .setAttribute('POSITION', out.createAccessor().setType('VEC3').setArray(new Float32Array(P2)).setBuffer(buf))
    .setAttribute('NORMAL', out.createAccessor().setType('VEC3').setArray(new Float32Array(N2)).setBuffer(buf))
    .setIndices(out.createAccessor().setType('SCALAR').setArray(nv < 65536 ? new Uint16Array(I2) : I2).setBuffer(buf))
    .setMaterial(await matOf(g.m, g.role));
  if (textured) prim.setAttribute('TEXCOORD_0', out.createAccessor().setType('VEC2').setArray(new Float32Array(U2)).setBuffer(buf));
  const node = out.createNode(g.node).setMesh(out.createMesh(g.node).addPrimitive(prim));
  if (g.w) node.setTranslation(g.w.c);
  oScene.addChild(node);
}
out.getRoot().getAsset().generator = 'TessyNav car converter (gltf-transform + meshoptimizer)';
const OUT = A + (key === 'model3h' ? 'model3-highland' : key) + '.glb';
await new NodeIO().setVertexLayout(VertexLayout.SEPARATE).write(OUT, out);
console.log(key, 'groups', groups.size, 'tris', trisOut, 'verts', vertsOut, 'bytes', fs.statSync(OUT).size);
