// worlds_kit.js v9 : toolkit shared by every world in worlds.js.
//   Batch   : collects boxes/cylinders/spheres/any geometry and merges them per material into a few meshes (fast in software GL).
//   tex.*   : small hand-painted canvas textures (planks, bricks, roof tiles, thatch, marble, plaster, carpet, chalkboard, map, mandala...).
//   makeCtx : the build context every world builder receives  { W, T, COL, N, B, rnd, q, dyn, ... }.
// Usage:
//   const ctx = makeCtx(W, { seed: 1, quality: 'good' });   const { B } = ctx;
//   B.box(2, 1, 0.2, tm('#c8a070'), 0, 0.5, 0, Math.PI / 4, { uv: 1.0 });   // w,h,d, material, x,y,z, yaw, options
//   B.flush();                                                                // call once when the static scenery is done
import * as THREE from 'three';
import * as C from './core.js';
import { toTex, mkCanvas } from './tex.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { Terrain, Colliders } from './motion.js';
import { Nature } from './nature.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const TAU = Math.PI * 2;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const mulberry = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---- cached toon materials ----
const mcache = new Map();
export function tm(hex, o = {}) {
  const k = hex + JSON.stringify(o, (key, v) => (v && v.isTexture ? v.uuid : v));
  let m = mcache.get(k); if (!m) { m = C.toon({ color: new THREE.Color(hex), ...o }); mcache.set(k, m); } return m;
}
export const shadeHex = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
export const mixHexC = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

// ---------------------------------------------------------------- Batch
export class Batch {
  constructor(root) { this.root = root; this.map = new Map(); this.m4 = new THREE.Matrix4(); this.qt = new THREE.Quaternion(); this.eu = new THREE.Euler(); this.n = 0; }
  _push(g, mat) { if (g.index) g = g.toNonIndexed(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); let e = this.map.get(mat); if (!e) { e = []; this.map.set(mat, e); } e.push(g); this.n++; }
  // generic: geometry g (not modified), material, position, euler (rx, ry, rz), scale
  geo(g, mat, x = 0, y = 0, z = 0, o = {}) {
    const c = g.clone(); this.eu.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); this.qt.setFromEuler(this.eu);
    this.m4.compose(new THREE.Vector3(x, y, z), this.qt, new THREE.Vector3(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1)); c.applyMatrix4(this.m4); this._push(c, mat); return this;
  }
  box(w, h, d, mat, x = 0, y = 0, z = 0, ry = 0, o = {}) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (o.uv) { const uv = g.attributes.uv, s = o.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const j = f * 4 + i; uv.setXY(j, uv.getX(j) * dims[f][0] / s, uv.getY(j) * dims[f][1] / s); } }
    return this.geo(g, mat, x, y, z, { ...o, ry });
  }
  cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, o = {}) { return this.geo(new THREE.CylinderGeometry(rt, rb, h, o.seg ?? 14, 1, !!o.open), mat, x, y, z, o); }
  cone(r, h, mat, x = 0, y = 0, z = 0, o = {}) { return this.geo(new THREE.ConeGeometry(r, h, o.seg ?? 12), mat, x, y, z, o); }
  sph(r, mat, x = 0, y = 0, z = 0, o = {}) { return this.geo(new THREE.SphereGeometry(1, o.seg ?? 14, o.seg2 ?? 10), mat, x, y, z, { ...o, sx: (o.sx ?? 1) * r, sy: (o.sy ?? 1) * r, sz: (o.sz ?? 1) * r }); }
  flush() {
    for (const [mat, list] of this.map) { const g = list.length === 1 ? list[0] : mergeGeometries(list, false); if (!g) continue; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; this.root.add(m); }
    this.map.clear(); this.n = 0; return this;
  }
}

// ---------------------------------------------------------------- textures (cached, small, painterly)
const tcache = new Map();
function cached(key, w, h, fn, repeat = true, nearest = false) {
  if (tcache.has(key)) return tcache.get(key);
  const c = mkCanvas(w, h), g = c.getContext('2d'); fn(g, w, h); const t = toTex(c, repeat);
  if (nearest) { t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; }
  tcache.set(key, t); return t;
}
const R_ = (seed) => mulberry(seed);
const speck = (g, w, h, n, seed, dark = 'rgba(0,0,0,0.08)', light = 'rgba(255,255,255,0.08)', sz = 2) => { const r = R_(seed); for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? dark : light; g.fillRect(r() * w, r() * h, sz * (0.5 + r()), sz * (0.5 + r())); } };
export const tex = {
  planks(c = '#b98a5a', n = 5) { return cached('planks' + c + n, 256, 256, (g, w, h) => { const r = R_(3); g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const y = i * h / n; g.fillStyle = `rgba(${r() < 0.5 ? '255,235,200' : '60,30,10'},${0.06 + r() * 0.08})`; g.fillRect(0, y, w, h / n); g.fillStyle = 'rgba(40,20,5,0.55)'; g.fillRect(0, y, w, 3); for (let k = 0; k < 6; k++) { g.strokeStyle = 'rgba(60,30,10,0.14)'; g.lineWidth = 1; g.beginPath(); const yy = y + 6 + r() * (h / n - 10); g.moveTo(0, yy); g.bezierCurveTo(w * 0.3, yy + r() * 5 - 2, w * 0.6, yy + r() * 5 - 2, w, yy); g.stroke(); } } }); },
  bricks(c = '#c9694a', mortar = '#e6d5b8', rows = 8) { return cached('bricks' + c + mortar + rows, 256, 256, (g, w, h) => { const r = R_(5); g.fillStyle = mortar; g.fillRect(0, 0, w, h); const bh = h / rows, bw = w / 4; for (let j = 0; j < rows; j++) for (let i = -1; i < 4; i++) { const x = i * bw + (j % 2 ? bw / 2 : 0), d = (r() - 0.5) * 22; g.fillStyle = shadeHex(c, 1 + d / 100); g.fillRect(x + 2, j * bh + 2, bw - 4, bh - 4); } speck(g, w, h, 160, 9); }); },
  mud(c = '#d9a878') { return cached('mud' + c, 256, 256, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); const r = R_(11); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '120,70,30' : '255,230,190'},0.09)`; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 40, 6 + r() * 20, r() * 3, 0, 7); g.fill(); } speck(g, w, h, 260, 13, 'rgba(90,50,20,0.18)', 'rgba(255,240,210,0.16)', 3); }); },
  tiles(c = '#d8623e') { return cached('tiles' + c, 256, 256, (g, w, h) => { g.fillStyle = shadeHex(c, 0.7); g.fillRect(0, 0, w, h); const rows = 8, th = h / rows, tw = w / 8; for (let j = 0; j < rows; j++) for (let i = -1; i < 8; i++) { const x = i * tw + (j % 2 ? tw / 2 : 0), y = j * th; g.fillStyle = shadeHex(c, 0.95 + ((i * 7 + j * 3) % 5) * 0.035); g.beginPath(); g.moveTo(x, y); g.lineTo(x + tw, y); g.lineTo(x + tw, y + th * 0.62); g.quadraticCurveTo(x + tw / 2, y + th * 1.25, x, y + th * 0.62); g.closePath(); g.fill(); g.strokeStyle = 'rgba(70,20,10,0.35)'; g.lineWidth = 2; g.stroke(); } }); },
  thatch(c = '#d8b45a') { return cached('thatch' + c, 256, 256, (g, w, h) => { g.fillStyle = shadeHex(c, 0.85); g.fillRect(0, 0, w, h); const r = R_(17); for (let i = 0; i < 520; i++) { g.strokeStyle = shadeHex(c, 0.75 + r() * 0.5); g.lineWidth = 1 + r() * 2; const x = r() * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 14, h); g.stroke(); } for (let j = 0; j < 7; j++) { g.fillStyle = 'rgba(60,35,10,0.22)'; g.fillRect(0, j * h / 7, w, 3); } }); },
  marble(c = '#f4ecdc', vein = '#c9b998', n = 2) { return cached('marble' + c + vein + n, 256, 256, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); const r = R_(23); for (let i = 0; i < 9; i++) { g.strokeStyle = vein; g.globalAlpha = 0.18 + r() * 0.2; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(r() * w, 0); g.bezierCurveTo(r() * w, h * 0.3, r() * w, h * 0.6, r() * w, h); g.stroke(); } g.globalAlpha = 1; g.strokeStyle = 'rgba(120,100,70,0.5)'; g.lineWidth = 3; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * w / n, 0); g.lineTo(i * w / n, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / n); g.lineTo(w, i * h / n); g.stroke(); } }); },
  plaster(c = '#f4e4c4') { return cached('plaster' + c, 128, 128, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); speck(g, w, h, 200, 29, 'rgba(120,80,40,0.10)', 'rgba(255,255,255,0.12)', 3); }); },
  checker(a = '#ffffff', b = '#2a2a2a', n = 2) { return cached('chk' + a + b + n, 128, 128, (g, w, h) => { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? b : a; g.fillRect(i * w / n, j * h / n, w / n + 1, h / n + 1); } }); },
  carpet(a = '#b8283a', b = '#f2c84a', c = '#2a4a8a') { return cached('carpet' + a + b + c, 256, 512, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; g.fillRect(10, 10, w - 20, h - 20); g.fillStyle = a; g.fillRect(24, 24, w - 48, h - 48); g.strokeStyle = c; g.lineWidth = 6; g.strokeRect(40, 40, w - 80, h - 80); for (let j = 0; j < 7; j++) { const y = 90 + j * 52; g.fillStyle = b; g.beginPath(); g.moveTo(w / 2, y - 26); g.lineTo(w / 2 + 40, y); g.lineTo(w / 2, y + 26); g.lineTo(w / 2 - 40, y); g.closePath(); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(w / 2, y, 10, 0, 7); g.fill(); } }, false); },
  stripes(a = '#e5453a', b = '#ffffff', n = 6) { return cached('str' + a + b + n, 128, 16, (g, w, h) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * w / n, 0, w / n + 1, h); } }); },
  grass(c = '#58c44a') { return cached('grs' + c, 128, 128, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); speck(g, w, h, 300, 31, 'rgba(0,60,0,0.12)', 'rgba(220,255,160,0.14)', 2); }); },
  // chalkboard / map / mandala: no letters, only shapes
  board() { return cached('board', 512, 256, (g, w, h) => { g.fillStyle = '#2f5a48'; g.fillRect(0, 0, w, h); const r = R_(41); g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 4; g.lineCap = 'round'; for (let i = 0; i < 5; i++) { g.beginPath(); const y = 40 + i * 38; g.moveTo(30, y); for (let k = 1; k < 12; k++) g.lineTo(30 + k * 38, y + (r() - 0.5) * 16); g.stroke(); } g.strokeStyle = 'rgba(255,230,120,0.9)'; g.beginPath(); g.arc(400, 120, 50, 0, 7); g.stroke(); g.beginPath(); g.moveTo(350, 120); g.lineTo(450, 120); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(0, 0, w, h); }, false); },
  map() { return cached('map', 256, 160, (g, w, h) => { g.fillStyle = '#7fc8e8'; g.fillRect(0, 0, w, h); g.fillStyle = '#7ec26a'; const r = R_(47); for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(30 + r() * 200, 20 + r() * 120, 18 + r() * 38, 12 + r() * 24, r() * 3, 0, 7); g.fill(); } g.fillStyle = '#e8d890'; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(30 + r() * 200, 20 + r() * 120, 10 + r() * 16, 8 + r() * 10, r() * 3, 0, 7); g.fill(); } g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 1; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, i * h / 6); g.lineTo(w, i * h / 6); g.stroke(); } }, false); },
  mandala(cols = ['#ff5d8f', '#ffd23f', '#ffffff', '#ff8a3d', '#a87bff', '#4dc3ff'], base = '#fff6d8') { return cached('mand' + cols.join('') + base, 512, 512, (g, w, h) => { const cx = w / 2, cy = h / 2; g.fillStyle = base; g.beginPath(); g.arc(cx, cy, w / 2, 0, 7); g.fill(); for (let ring = 0; ring < 4; ring++) { const rad = w * (0.46 - ring * 0.1), n = 8 + ring * 4; for (let i = 0; i < n; i++) { const a = i / n * TAU + ring * 0.2; g.fillStyle = cols[(i + ring) % cols.length]; g.beginPath(); g.ellipse(cx + Math.cos(a) * rad * 0.78, cy + Math.sin(a) * rad * 0.78, rad * 0.2, rad * 0.1, a, 0, 7); g.fill(); } } g.fillStyle = cols[1]; g.beginPath(); g.arc(cx, cy, w * 0.08, 0, 7); g.fill(); g.fillStyle = cols[0]; g.beginPath(); g.arc(cx, cy, w * 0.045, 0, 7); g.fill(); g.strokeStyle = cols[3]; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, w * 0.495, 0, 7); g.stroke(); }, false); },
  // binary stipple (screen-door transparency): visible where gradient(y) > bayer threshold. alpha 0/1, used with `cut`
  stipple(dir = 'down') { return cached('stip' + dir, 64, 128, (g, w, h) => { const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = y / (h - 1), grad = dir === 'down' ? 1 - u : u, edge = Math.sin(Math.PI * clamp(x / (w - 1), 0, 1)), th = bayer[(y & 3) * 4 + (x & 3)] / 16 + 0.03, a = grad * edge * 0.75 > th ? 255 : 0, i = (y * w + x) * 4; im.data[i] = 255; im.data[i + 1] = 255; im.data[i + 2] = 255; im.data[i + 3] = a; } g.putImageData(im, 0, 0); }, false, true); },
  radialStipple() { return cached('rstip', 128, 128, (g, w, h) => { const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.hypot(x - w / 2, y - h / 2) / (w / 2), th = bayer[(y & 3) * 4 + (x & 3)] / 16 + 0.03, a = (1 - d) * 1.05 > th ? 255 : 0, i = (y * w + x) * 4; im.data[i] = 255; im.data[i + 1] = 255; im.data[i + 2] = 255; im.data[i + 3] = a; } g.putImageData(im, 0, 0); }, false, true); },
};

// ---------------------------------------------------------------- build context
export function makeCtx(W, o = {}) {
  const q = o.quality === 'draft' ? 0.45 : 1;
  const T = new Terrain(0), COL = new Colliders(), N = new Nature(W, COL, T, o.seed ?? 1), root = new THREE.Group(); W.add(root);
  const ctx = { W, T, COL, N, root, B: new Batch(root), rnd: N.rnd, q, draft: q < 1, dyn: [], seed: o.seed ?? 1, props: {}, marks: {}, seats: [] };
  ctx.r = (a = 0, b = 1) => a + (b - a) * ctx.rnd(); ctx.pick = (a) => a[Math.floor(ctx.rnd() * a.length) % a.length];
  ctx.count = (n) => Math.max(1, Math.round(n * q));
  ctx.add = (obj) => { root.add(obj); return obj; };
  return ctx;
}
// eight standard stage marks (see worlds.js contract): two shallow rows, ordered left-to-right as seen by a camera on +z
export function standardMarks(cx = 0, cz = 0, front = 0.6, back = -0.8) {
  const xs = [-3.0, -2.1, -1.4, -0.7, 0.7, 1.4, 2.1, 3.0], zs = [back, front, back, front, front, back, front, back], m = {};
  'abcdefgh'.split('').forEach((k, i) => { m[k] = [cx + xs[i], cz + zs[i]]; }); return m;
}
// pick the best n marks for n actors (2 -> centre pair, 3 -> d,e + c, ...)
export const MARK_PICKS = { 1: ['d'], 2: ['d', 'e'], 3: ['c', 'd', 'e'], 4: ['c', 'd', 'e', 'f'], 5: ['b', 'c', 'd', 'e', 'f'], 6: ['b', 'c', 'd', 'e', 'f', 'g'], 7: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], 8: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] };
