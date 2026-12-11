// worlds.js v9 : 13 ready WORLDS behind one contract.   const w = buildWorld('jungle', W, { seed: 1, quality: 'good' });
//   w.look                 applyLook(w.look, {shadowCenter:[0,1,0], shadowSize:9, pl: w.lights})  every frame (look = bright, toon-friendly grade)
//   w.marks                {a..h:[x,z]} eight stage marks ordered LEFT -> RIGHT as the camera (on +z, looking -z) sees them. Two staggered rows: neighbours are always >= 1.5 m apart.
//   w.layout(n, {spread})  -> [{x,z,yaw}] for n actors (left->right), spaced so bodies never touch. yaw turns each actor slightly toward the middle.
//   w.songStage            {center:[x,z], r, front:+z}  open floor for singing/dancing  (w.formation(n,'line'|'vee'|'arc'|'rows'|'circle') gives spaced slots)
//   w.seats                [{x,z,yaw,h}] places to sit (benches, floor mats, chairs) ; w.camHint {pos, look, fov} an establishing shot ; w.update(t) animate water/flags/lights
//   w.T (Terrain)  w.COL (Colliders)  w.root  w.name  w.kind ('outdoor'|'indoor')
// Actors stand at y = w.T.at(x,z) (0 on every flat floor). Camera should stay on the +z side; interiors have their back wall at z = -4.3 and side walls at x = +-7.5.
import * as THREE from 'three';
import * as C from './core.js';
import { makeCtx, tm, tex, standardMarks, V, shadeHex as sh, mixHexC } from './worlds_kit.js';
import { PAL, jungleClearing, cottageGarden } from './nature.js';
import { waterfall, JUNGLE_LOOK } from './jungle.js';
import { mkLook } from './looks.js';
import { makeButterflies, makeParrot } from './animals.js';
import { toTex, mkCanvas } from './tex.js';
const mt = (t, rep = [1, 1], o = {}) => tm('#ffffff', { map: t, repeat: rep, ...o });
const lamp = (ctx, x, y, z, c = '#ffe8a0', r = 0.12) => { ctx.B.sph(r, tm(c, { unlit: 1, noInk: 1 }), x, y, z); ctx.lights.push({ pos: [x, y, z], col: [1, 0.8, 0.5], range: 6 }); };
// ---------- shared pieces
const floor = (ctx, mat, w = 22, d = 22, z0 = 3, uv = 2) => ctx.B.box(w, 0.2, d, mat, 0, -0.1, z0, 0, { uv });
const wallBack = (ctx, mat, h = 5.6, w = 18, z = -4.3, uv = 2) => ctx.B.box(w, h, 0.3, mat, 0, h / 2, z, 0, { uv });
const wallSides = (ctx, mat, h = 5.6, x = 7.5, d = 22, uv = 2) => { for (const s of [-1, 1]) ctx.B.box(0.3, h, d, mat, s * x, h / 2, 3, 0, { uv }); };
const windowAt = (ctx, x, y, z, w, h, glass = '#bfe6ff', frame = '#f4ecdc', ry = 0) => { const B = ctx.B, fm = tm(frame); B.box(w + 0.16, h + 0.16, 0.12, fm, x, y, z, ry); B.box(w, h, 0.14, tm(glass, { unlit: 0.8, noInk: 0.8 }), x, y, z + 0.01, ry); B.box(0.06, h, 0.16, fm, x, y, z + 0.02, ry); B.box(w, 0.06, 0.16, fm, x, y, z + 0.02, ry); };
const door = (ctx, x, z, w = 1.2, h = 2.4, c = '#8a5a34') => { ctx.B.box(w + 0.2, h + 0.1, 0.12, tm(sh(c, 0.7)), x, h / 2, z); ctx.B.box(w, h, 0.14, mt(tex.planks(c), [1, 1]), x, h / 2, z + 0.02, 0, { uv: 1.2 }); ctx.B.sph(0.05, tm('#d8b030', { spec: 0.4 }), x + w * 0.35, h * 0.48, z + 0.1); };
const table = (ctx, x, z, w = 1.6, d = 0.8, h = 0.8, c = '#a8723e') => { const B = ctx.B, m = mt(tex.planks(c, 4), [1, 1]); B.box(w, 0.07, d, m, x, h, z, 0, { uv: 0.8 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(0.07, h, 0.07, tm(sh(c, 0.7)), x + sx * (w / 2 - 0.08), h / 2, z + sz * (d / 2 - 0.08)); };
const bench = (ctx, x, z, w = 1.6, yaw = 0, c = '#9a6a3a', seat = true) => { const B = ctx.B, m = mt(tex.planks(c, 3), [1, 1]); B.box(w, 0.07, 0.4, m, x, 0.46, z, yaw, { uv: 0.6 }); for (const s of [-1, 1]) B.box(0.07, 0.46, 0.34, tm(sh(c, 0.7)), x + Math.cos(yaw) * s * (w / 2 - 0.1), 0.23, z - Math.sin(yaw) * s * (w / 2 - 0.1), yaw); if (seat) ctx.seats.push({ x, z, yaw, h: 0.46, w }); };
const chair = (ctx, x, z, yaw = 0, c = '#8a5a34') => { const B = ctx.B; B.box(0.42, 0.05, 0.42, tm(c), x, 0.46, z, yaw); B.box(0.42, 0.5, 0.05, tm(c), x - Math.sin(yaw) * -0.2, 0.72, z - Math.cos(yaw) * -0.2, yaw); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(0.05, 0.46, 0.05, tm(sh(c, 0.7)), x + sx * 0.18, 0.23, z + sz * 0.18, 0); ctx.seats.push({ x, z, yaw, h: 0.46, w: 0.45 }); };
const crate = (ctx, x, z, s = 0.6, c = '#b98a5a', y = 0) => { ctx.B.box(s, s, s, mt(tex.planks(c, 3), [1, 1]), x, y + s / 2, z, 0.3 * x, { uv: 0.5 }); };
const bunting = (ctx, x0, y0, x1, y1, z, n = 9, sag = 0.35, cols = ['#ff5d8f', '#ffd23f', '#4dc3ff', '#7ad85a', '#ff8a3d']) => { for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * sag; ctx_cone(ctx, x, y, z, cols[i % cols.length]); } };
const ctx_cone = (ctx, x, y, z, c) => ctx.B.cone(0.13, 0.3, tm(c, { noInk: 0.6 }), x, y - 0.12, z, { rz: Math.PI });
const tree = (ctx, x, z, h = 5, kind = 'broadleaf', pal) => ctx.N.tree(kind, { x, z, h, palette: pal });
const standardTail = (ctx, o) => { ctx.N.finalize(); ctx.B.flush(); };
// ---------- worlds
const W_ = {};
// 1. JUNGLE (flagship): clearing, waterfall + rainbow, butterflies, parrots, flowers, mangoes, mushrooms. A stage clearing for dialogue and songs.
W_.jungle = (ctx) => {
  const { N, W } = ctx; jungleClearing(N, { clearing: 7.5, trees: ctx.count(26), plants: ctx.count(34), grass: ctx.count(1800), size: 110, pond: [10, -12, 3.6] });
  const WF = waterfall(W, { x: 10, z: -22, w: 3.6, h: 10 }); const bf = makeButterflies(ctx.count(12), { center: [0, 1, 0], radius: 7 }); ctx.root.add(bf.root); const parrots = [makeParrot(), makeParrot({ body: '#ffd23a', wing: '#ff4d6a', accent: '#3fb6ff' })]; parrots.forEach((p) => ctx.root.add(p.root));
  ctx.B.box(1.8, 0.35, 1.2, tm('#8a8f98'), -5.4, 0.18, -1.2, 0.3); ctx.B.box(1.3, 0.28, 0.9, tm('#9aa0a8'), -5.0, 0.5, -1.4, 0.15); ctx.seats.push({ x: -5.2, z: -0.9, yaw: 0.5, h: 0.5, w: 1 });   // flat rocks to sit on
  ctx.B.cyl(0.34, 0.4, 0.5, tm('#8a5a34'), 5.2, 0.25, -1.6); ctx.seats.push({ x: 5.2, z: -1.3, yaw: -0.4, h: 0.5, w: 0.7 });                                                                       // stump
  return { kind: 'outdoor', look: JUNGLE_LOOK, camHint: { pos: [0, 2.2, 11], look: [0, 1.2, -2], fov: 36 }, songStage: { center: [0, 0], r: 5.5 }, update: (t) => { WF.update(t); bf.update(t); parrots.forEach((p, i) => { const a = t * 0.42 + i * 3.14, r = 10 + i * 3; p.root.position.set(Math.cos(a) * r, 6.5 + i + Math.sin(t * 0.9 + i) * 0.5, -4 + Math.sin(a) * r * 0.8); p.root.rotation.y = -a + Math.PI; if (p.update) p.update(t); }); } };
};
// 2. VILLAGE: cottage garden + mud houses, well, haystack, charpai, bullock-cart wheel, bright morning
W_.village = (ctx) => {
  const { N } = ctx; cottageGarden(N, { x: 0, z: -7, w: 6.5, d: 4.4, size: 90 });
  for (const [x, z, yaw, c] of [[-9, -6, 0.3, '#e8c9a0'], [9.5, -7, -0.25, '#f0d8b0']]) N.house({ x, z, w: 4.8, d: 3.8, yaw });
  ctx.B.cyl(0.8, 0.85, 0.7, mt(tex.bricks('#b4a898', '#8a8070', 6), [1, 1]), 5.5, 0.35, 0.5, { seg: 16 }); ctx.B.cyl(0.65, 0.65, 0.05, tm('#2a5a8a', { unlit: 0.4 }), 5.5, 0.68, 0.5); for (const s of [-1, 1]) ctx.B.box(0.1, 1.5, 0.1, tm('#6a4a2a'), 5.5 + s * 0.75, 1.2, 0.5); ctx.B.box(1.8, 0.1, 0.9, tm('#7a5a34'), 5.5, 1.95, 0.5);
  ctx.B.cyl(0.2, 1.3, 1.9, tm('#e0c060'), -6.5, 0.95, 1.5, { seg: 12 }); ctx.B.cone(1.15, 1.2, tm('#d8b450'), -6.5, 2.35, 1.5, { seg: 12 });
  for (const [x, z, yaw] of [[-4.2, 1.6, 0.2], [4.3, 2.4, -0.3]]) { ctx.B.box(1.6, 0.06, 0.9, tm('#c8a060'), x, 0.46, z, yaw); for (const sx of [-1, 1]) for (const sz of [-1, 1]) ctx.B.box(0.06, 0.44, 0.06, tm('#6a4a2a'), x + Math.cos(yaw) * sx * 0.7 - Math.sin(yaw) * sz * 0.38, 0.22, z - Math.sin(yaw) * sx * 0.7 - Math.cos(yaw) * sz * 0.38); ctx.seats.push({ x, z, yaw, h: 0.46, w: 1.4 }); }
  return { kind: 'outdoor', look: mkLook({ sun: [0.55, 0.7, 0.45], lit: '#fff0cc', litK: 1.08, shade: '#8fb0e0', ambSky: '#eaf4ff', ambGnd: '#cfe8a8', rim: '#ffe8b0', fog: '#e8f2e4', fogR: [30, 150], sky: ['#3a9af0', '#8ccaf8', '#e0f4ff', '#ffffff'], vig: 0, glow: 0.4, sat: 1.3, lo: '#fff6ec', hi: '#fffbe0', exposure: 1.06, shadow: 0.55, lift: 0.05 }), camHint: { pos: [0, 2.4, 11], look: [0, 1.4, -3], fov: 36 }, songStage: { center: [0, 1], r: 5 } };
};
// 3. BAZAAR: cobbled lane, striped awnings, shops, hanging lanterns and bunting, crates and baskets
W_.bazaar = (ctx) => {
  const { B, N } = ctx; B.box(40, 0.2, 40, mt(tex.bricks('#c8b090', '#a89878', 10), [1, 1]), 0, -0.1, 0, 0, { uv: 2.2 }); N.ground({ size: 1, res: 2 });
  const cols = [['#e5453a', '#fff'], ['#2f7de0', '#fff'], ['#f0b020', '#fff'], ['#2fb070', '#fff'], ['#b04ad0', '#fff']];
  for (let i = -3; i <= 3; i++) { const x = i * 2.9, c = cols[(i + 5) % cols.length], h = 4 + ((i + 5) % 3) * 0.6; B.box(2.7, h, 2.2, mt(tex.plaster(['#f4e4c4', '#f0d0b0', '#e8dcc0', '#d8e4d0'][(i + 6) % 4]), [1, 1]), x, h / 2, -4.3, 0, { uv: 2 }); B.box(2.2, 1.5, 0.1, tm('#2a1a10'), x, 1.1, -3.17); const aw = mt(tex.stripes(c[0], c[1], 6), [1, 1]); B.box(2.6, 0.08, 1.4, aw, x, 2.35, -2.5, 0, { rz: 0 }); B.box(2.6, 0.3, 0.06, aw, x, 2.2, -1.8);
    for (let k = 0; k < 4; k++) { const fx = x - 0.8 + (k % 2) * 1.0 + (k > 1 ? 0.2 : 0), c2 = ['#ff6a3a', '#ffd23f', '#7ad85a', '#ff5d8f', '#b46bff'][(i + k + 9) % 5]; B.sph(0.16, tm(c2), fx, 1.05, -2.9); B.sph(0.15, tm(c2), fx + 0.3, 1.05, -2.7); } B.box(2.2, 0.1, 0.9, tm('#8a5a34'), x, 0.82, -2.9); B.box(0.1, 0.8, 0.1, tm('#6a4a2a'), x - 1, 0.4, -2.55); B.box(0.1, 0.8, 0.1, tm('#6a4a2a'), x + 1, 0.4, -2.55); windowAt(ctx, x, h - 1.2, -3.1, 0.8, 0.8, '#9ad0ff', '#e8d4b0'); }
  for (let i = -2; i <= 2; i++) { lamp(ctx, i * 3.6, 3.5, -1.6, '#ffd070', 0.16); B.cyl(0.015, 0.015, 1, tm('#333'), i * 3.6, 4.0, -1.6); } bunting(ctx, -9, 4.6, 9, 4.6, -1.2, 22, 0.5);
  for (const s of [-1, 1]) { B.box(0.3, 7, 40, mt(tex.bricks('#c9694a', '#e6d5b8', 12), [1, 1]), s * 9.5, 3.5, 0, 0, { uv: 2 }); } crate(ctx, -6.2, 1.8, 0.7); crate(ctx, -5.5, 2.4, 0.5); crate(ctx, 6.4, 2.0, 0.65); B.cyl(0.35, 0.3, 0.7, tm('#c0803a'), 6.1, 0.35, 1.5);
  return { kind: 'outdoor', look: mkLook({ sun: [0.45, 0.8, 0.45], lit: '#ffe6b8', litK: 1.1, shade: '#a49ad8', ambSky: '#fff2e0', ambGnd: '#e8d0a8', rim: '#ffe0a0', fog: '#f6e8d0', fogR: [28, 120], sky: ['#4a9ae8', '#9ad0f4', '#f4ecd8', '#fff'], vig: 0.05, glow: 0.45, sat: 1.28, exposure: 1.05, shadow: 0.6, lift: 0.05 }), camHint: { pos: [0, 2.2, 10], look: [0, 1.4, -2], fov: 38 }, songStage: { center: [0, 1], r: 4.5 } };
};
// 4. PALACE: marble hall, red carpet, columns, arches, drapes, throne, chandeliers
W_.palace = (ctx) => {
  const { B } = ctx; floor(ctx, mt(tex.marble(), [1, 1]), 22, 24, 3, 2.4); wallBack(ctx, mt(tex.plaster('#f0d8a8'), [1, 1]), 7, 18, -4.3, 2.4); wallSides(ctx, mt(tex.plaster('#e8d098'), [1, 1]), 7, 7.5, 24, 2.4);
  B.box(2.6, 0.02, 24, mt(tex.carpet(), [1, 1]), 0, 0.011, 3, 0, { uv: 5 }); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const z = -3.2 + i * 3.3, x = s * 5.6; B.cyl(0.38, 0.42, 5.4, mt(tex.marble('#f6f0e0', '#d8c8a8'), [1, 1]), x, 2.7, z, { seg: 16 }); B.box(1.1, 0.3, 1.1, tm('#e8dcc0'), x, 0.15, z); B.box(1.1, 0.3, 1.1, tm('#d8c8a0'), x, 5.5, z); B.sph(0.22, tm('#d8b030', { emis: 0.1 }), x, 5.8, z); }
  for (const s of [-1, 1]) { B.box(1.5, 3.6, 0.1, tm('#9a1a2a'), s * 2.9, 3.2, -4.1); B.box(0.5, 3.6, 0.12, tm('#7a1020'), s * 2.9 + s * 0.7, 3.2, -4.08); } windowAt(ctx, 0, 4.4, -4.1, 2.4, 3, '#a8d8ff', '#d8b040');
  B.box(2.4, 0.3, 1.6, tm('#c8a030', { emis: 0.08 }), 0, 0.15, -3.2); B.box(2.0, 0.3, 1.2, tm('#c8a030', { emis: 0.08 }), 0, 0.45, -3.3); B.box(1.0, 0.7, 0.2, tm('#9a1a2a'), 0, 1.0, -3.7); B.box(1.2, 1.7, 0.18, tm('#a82030'), 0, 1.6, -3.9); B.sph(0.18, tm('#d8b030', { emis: 0.1 }), 0, 2.55, -3.9); for (const s of [-1, 1]) B.box(0.18, 0.8, 0.9, tm('#c8a030'), s * 0.55, 1.0, -3.3);
  for (const x of [-3, 0, 3]) { B.cyl(0.02, 0.02, 1.2, tm('#222'), x, 6.6, 1); B.cyl(0.6, 0.3, 0.4, tm('#e8c050', { emis: 0.15 }), x, 5.7, 1); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; lamp(ctx, x + Math.cos(a) * 0.55, 5.4, 1 + Math.sin(a) * 0.55, '#fff0c0', 0.07); } }
  return { kind: 'indoor', look: mkLook({ sun: [0.3, 0.7, 0.65], lit: '#ffe6b8', litK: 1.05, shade: '#8a78b8', ambSky: '#fff0e0', ambGnd: '#e8d0b0', rim: '#ffe8b8', fog: '#f6e4c4', fogR: [30, 120], sky: ['#c8a050', '#e8c880', '#f6e4b0', '#fff0c0'], vig: 0.12, glow: 0.55, sat: 1.22, exposure: 1.0, shadow: 0.6, lift: 0.05 }), camHint: { pos: [0, 2.0, 9.5], look: [0, 1.6, -2], fov: 40 }, songStage: { center: [0, 0.4], r: 4.2 } };
};
// 5. CLASSROOM: wood floor, blackboard + map, desks along the sides, windows, shelves
W_.classroom = (ctx) => {
  const { B } = ctx; floor(ctx, mt(tex.planks('#c89a62', 6), [1, 1]), 22, 24, 3, 2.2); wallBack(ctx, mt(tex.plaster('#f4ecd0'), [1, 1]), 5.2, 18, -4.3, 2); wallSides(ctx, mt(tex.plaster('#f0e4c4'), [1, 1]), 5.2, 7.5, 24, 2);
  B.box(5.4, 1.7, 0.1, tm('#6a4a2a'), 0, 2.65, -4.1); B.box(5.2, 1.5, 0.12, mt(tex.board(), [1, 1]), 0, 2.65, -4.08); B.box(5.2, 0.08, 0.2, tm('#c8a060'), 0, 1.8, -4.0); B.box(1.6, 1.1, 0.1, mt(tex.map(), [1, 1]), 4.4, 2.6, -4.12); B.box(1.2, 1.1, 0.1, mt(tex.mandala(), [1, 1]), -4.5, 2.6, -4.12);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) windowAt(ctx, s * 7.3, 2.6, -1.6 + i * 2.6, 1.7, 1.6, '#cfeaff', '#f4ecdc', Math.PI / 2);
  for (const s of [-1, 1]) for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { const x = s * (4.6 + c * 1.3), z = -2.4 + r * 2.0; B.box(1.0, 0.06, 0.6, tm('#c8985a'), x, 0.74, z); B.box(0.06, 0.74, 0.5, tm('#888'), x - 0.4, 0.37, z); B.box(0.06, 0.74, 0.5, tm('#888'), x + 0.4, 0.37, z); B.box(0.4, 0.05, 0.4, tm('#9a6a3a'), x, 0.44, z + 0.55); B.box(0.4, 0.4, 0.05, tm('#9a6a3a'), x, 0.65, z + 0.73); }
  table(ctx, 0, -2.9, 2.2, 0.9, 0.85, '#8a5a34'); B.box(0.25, 0.04, 0.3, tm('#e84040'), -0.5, 0.9, -2.9); B.box(0.2, 0.05, 0.28, tm('#2a60c0'), 0.2, 0.9, -2.85); B.box(0.8, 1.6, 0.4, tm('#8a5a34'), 6.7, 0.8, -3.9); B.box(0.8, 1.6, 0.4, tm('#8a5a34'), -6.7, 0.8, -3.9);
  return { kind: 'indoor', look: mkLook({ sun: [0.7, 0.55, 0.45], lit: '#fff6e0', litK: 1.1, shade: '#9ab0d8', ambSky: '#fffaf0', ambGnd: '#f0e0c0', rim: '#fff0c0', fog: '#faf2e0', fogR: [30, 120], sky: ['#6ab0ec', '#a8d4f4', '#e8f4fc', '#fff'], vig: 0.05, glow: 0.35, sat: 1.2, exposure: 1.08, shadow: 0.55, lift: 0.06 }), camHint: { pos: [0, 2.2, 9], look: [0, 1.5, -2], fov: 40 }, songStage: { center: [0, 0.6], r: 3.8 } };
};
// 6. HOME: cosy living room, rug, sofa, shelves, window, lamp, family photos (shapes)
W_.home = (ctx) => {
  const { B } = ctx; floor(ctx, mt(tex.planks('#b88858', 5), [1, 1]), 22, 24, 3, 2.2); wallBack(ctx, mt(tex.plaster('#f2d8b4'), [1, 1]), 5, 18, -4.3, 2); wallSides(ctx, mt(tex.plaster('#eed0a8'), [1, 1]), 5, 7.5, 24, 2);
  B.box(5.4, 0.03, 3.6, mt(tex.carpet('#b8403a', '#f0c050', '#2a5a8a'), [1, 1]), 0, 0.02, 0.2, 0, { uv: 3 }); B.box(3.4, 0.5, 1.0, tm('#c0503a'), 0, 0.25, -3.3); B.box(3.4, 0.9, 0.3, tm('#a8402e'), 0, 0.8, -3.75); for (const s of [-1, 1]) B.box(0.35, 0.7, 1.0, tm('#a8402e'), s * 1.85, 0.35, -3.3); ctx.seats.push({ x: -0.9, z: -3.2, yaw: 0, h: 0.5, w: 1 }, { x: 0.9, z: -3.2, yaw: 0, h: 0.5, w: 1 });
  table(ctx, 0, -0.2, 1.2, 0.7, 0.45, '#8a5a34'); B.cyl(0.12, 0.1, 0.12, tm('#e8e0d0'), 0.2, 0.55, -0.2); B.box(3.2, 2.4, 0.4, tm('#8a5a34'), 5.3, 1.2, -3.9); for (let i = 0; i < 12; i++) B.box(0.28, 0.3 + (i % 3) * 0.06, 0.25, tm(['#e84040', '#2a60c0', '#f0c030', '#2fb070'][i % 4]), 4.2 + (i % 6) * 0.4, 0.9 + Math.floor(i / 6) * 0.9, -3.65);
  windowAt(ctx, -4.4, 2.5, -4.1, 2.0, 1.6, '#bfe6ff', '#f4ecdc'); B.box(0.5, 0.5, 0.06, tm('#8a5a34'), 2.5, 2.8, -4.1); B.box(0.4, 0.4, 0.07, tm('#e8c8a0'), 2.5, 2.8, -4.08); B.box(0.6, 0.45, 0.06, tm('#8a5a34'), 3.3, 3.1, -4.1); B.box(0.5, 0.35, 0.07, tm('#a8c8e0'), 3.3, 3.1, -4.08);
  B.cyl(0.04, 0.06, 1.5, tm('#6a4a2a'), -6.2, 0.75, -3.6); B.cyl(0.3, 0.2, 0.35, tm('#f4dca0', { unlit: 0.6 }), -6.2, 1.7, -3.6); lamp(ctx, -6.2, 1.7, -3.6, '#ffe0a0', 0.12); door(ctx, 6.3, -4.1, 1.2, 2.3);
  return { kind: 'indoor', look: mkLook({ sun: [0.6, 0.55, 0.55], lit: '#ffdca8', litK: 1.05, shade: '#8a78a0', ambSky: '#fff0e0', ambGnd: '#f0d4b0', rim: '#ffd8a0', fog: '#f6e4cc', fogR: [30, 120], sky: ['#6ab0ec', '#b8d8f0', '#f0e8d8', '#fff'], vig: 0.12, glow: 0.45, sat: 1.18, exposure: 1.04, shadow: 0.6, lift: 0.05 }), camHint: { pos: [0, 2.0, 9], look: [0, 1.4, -2], fov: 40 }, songStage: { center: [0, 0.8], r: 3.2 } };
};
// 7. HOSPITAL: white room, beds with curtains, monitor, red cross
W_.hospital = (ctx) => {
  const { B } = ctx; floor(ctx, mt(tex.checker('#e8f0f4', '#cfdde6', 6), [1, 1]), 22, 24, 3, 3); wallBack(ctx, mt(tex.plaster('#eef6f8'), [1, 1]), 5, 18, -4.3, 2); wallSides(ctx, mt(tex.plaster('#e8f2f4'), [1, 1]), 5, 7.5, 24, 2);
  for (const s of [-1, 1]) { const x = s * 5.2; B.box(1.0, 0.4, 2.1, tm('#d0d8e0'), x, 0.5, -2.4); B.box(0.92, 0.2, 2.0, tm('#f4f8fc'), x, 0.8, -2.4); B.box(0.6, 0.12, 0.4, tm('#fff'), x, 0.95, -3.1); B.box(1.0, 0.7, 0.1, tm('#9ab4c8'), x, 1.1, -3.5); B.box(0.1, 1.9, 0.1, tm('#bbb'), x + s * 0.8, 1.6, -1.8); B.sph(0.14, tm('#8ad0f0', { unlit: 0.4 }), x + s * 0.8, 2.4, -1.8); B.box(0.1, 2.4, 2.6, tm('#7ac0d0'), x - s * 0.7, 1.9, -2.4); }
  B.box(1.4, 0.9, 0.5, tm('#d0d8e0'), 0, 0.45, -3.8); B.box(0.5, 0.35, 0.05, tm('#1a2a30'), 0.2, 1.15, -3.7); B.box(0.44, 0.28, 0.02, tm('#40e0a0', { unlit: 1, noInk: 1 }), 0.2, 1.15, -3.67);
  B.box(0.9, 0.3, 0.1, tm('#fff'), 0, 3.6, -4.1); B.box(0.5, 0.14, 0.12, tm('#e03030'), 0, 3.6, -4.08); B.box(0.14, 0.5, 0.12, tm('#e03030'), 0, 3.6, -4.08); windowAt(ctx, -2.8, 2.6, -4.1, 1.6, 1.4, '#cfeaff', '#fff'); windowAt(ctx, 2.8, 2.6, -4.1, 1.6, 1.4, '#cfeaff', '#fff');
  return { kind: 'indoor', look: mkLook({ sun: [0.6, 0.7, 0.5], lit: '#f4f8ff', litK: 1.12, shade: '#a8c0e0', ambSky: '#f4faff', ambGnd: '#e0ecf4', rim: '#e8f4ff', fog: '#f0f6fa', fogR: [30, 120], sky: ['#7ab8f0', '#b8dcf8', '#eaf6fc', '#fff'], vig: 0.03, glow: 0.3, sat: 1.1, exposure: 1.1, shadow: 0.5, lift: 0.07 }), camHint: { pos: [0, 2.0, 9], look: [0, 1.5, -2], fov: 40 }, songStage: { center: [0, 0.8], r: 3 } };
};
// 8. STAGE: concert / song stage - wooden boards, red curtains, glowing backdrop with mandala, colour spotlights, LED strips, dance floor marks
W_.stage = (ctx) => {
  const { B } = ctx; B.box(16, 0.5, 11, mt(tex.planks('#7a4a2e', 8), [1, 1]), 0, -0.25, 0.5, 0, { uv: 1.4 }); B.box(60, 0.2, 60, tm('#1c1030'), 0, -0.6, 0); B.box(18, 8, 0.3, tm('#241040'), 0, 4, -5.3); B.box(5.6, 5.6, 0.1, mt(tex.mandala(), [1, 1], { unlit: 0.8 }), 0, 3.6, -5.1);
  for (const s of [-1, 1]) { B.box(2.6, 8, 0.3, tm('#a01830'), s * 7.4, 4, -4.2); B.box(1.6, 8, 0.5, tm('#8a1226'), s * 6.0, 4, -3.9); } B.box(18, 1.4, 0.3, tm('#a01830'), 0, 7.6, -4.0);
  const cols = ['#ff4d8f', '#ffd23f', '#4dc3ff', '#7aff7a', '#ff8a3d', '#b46bff']; for (let i = 0; i < 12; i++) B.box(0.22, 0.22, 0.05, tm(cols[i % 6], { unlit: 1, noInk: 1 }), -6 + i * 1.1, 0.7, -5.0); for (let i = 0; i < 6; i++) { const x = -6 + i * 2.4; B.cyl(0.1, 0.18, 0.4, tm('#222'), x, 7.0, 1.2); B.cone(2.4, 7, tm(cols[i], { unlit: 1, noInk: 1, opacity: 1 }), x, 3.5, 1.2, { seg: 3, sx: 0.001, sz: 0.001 }); ctx.lights.push({ pos: [x, 6.6, 1.5], col: new THREE.Color(cols[i]).toArray(), range: 9 }); }
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) B.sph(0.22, tm('#241a30'), -6 + i * 1.5 + (r % 2) * 0.7, -1.3, 7 + r * 0.9, { sy: 1.2 });   // audience silhouettes in front
  B.box(6.5, 0.02, 3.4, tm('#c03080', { unlit: 0.5 }), 0, 0.01, 0.4);
  return { kind: 'indoor', look: mkLook({ sun: [0.35, 0.7, 0.6], lit: '#ffd8f0', litK: 1.1, shade: '#4a3a8a', ambSky: '#d8c8ff', ambGnd: '#ffc8e8', rim: '#8ad0ff', fog: '#2a1850', fogR: [20, 80], sky: ['#120824', '#241048', '#4a2078', '#6a3098'], vig: 0.2, glow: 0.95, sat: 1.35, contrast: 1.1, exposure: 1.05, shadow: 0.7, lift: 0.03 }), camHint: { pos: [0, 2.2, 10.5], look: [0, 1.8, -2], fov: 40 }, songStage: { center: [0, 0.4], r: 5.2 }, update: (t) => {} };
};
// 9. FIELD: golden crop field, mud hut, haystacks, scarecrow, tube-well, tractor-less simple horizon with hills and trees
W_.field = (ctx) => {
  const { B, N } = ctx; N.ground({ size: 110, color: '#c8b040', color2: '#e8d060', color3: '#a89a30', paths: [[[0, 12], [0, -12]]], path: '#c89c5a', pathWidth: 1.3 });
  const crop = tm('#e8c850'), crop2 = tm('#d8b040'); for (let r = 0; r < 16; r++) for (const s of [-1, 1]) { const x = s * (5.5 + r * 0.55); for (let k = 0; k < ctx.count(14); k++) { const z = -14 + k * 1.9 + Math.sin(r + k) * 0.3; B.box(0.5, 0.9 + 0.2 * Math.sin(r * 3 + k), 1.7, (r + k) % 2 ? crop : crop2, x, 0.45, z); } }
  B.box(3.4, 2.2, 2.8, mt(tex.mud('#d8a878'), [1, 1]), -8, 1.1, -7, 0.2, { uv: 1.6 }); B.cone(2.6, 1.4, mt(tex.thatch(), [1, 1]), -8, 2.9, -7, { seg: 4, ry: 0.2 + Math.PI / 4 });
  for (const [x, z] of [[8, -6], [10.5, -4]]) { B.cyl(0.1, 1.3, 2.4, tm('#e0b850'), x, 1.2, z, { seg: 12 }); B.cone(1.3, 0.9, tm('#d8aa40'), x, 2.7, z, { seg: 12 }); }
  B.box(0.08, 2, 0.08, tm('#6a4a2a'), 2.6, 1, -3); B.box(1.4, 0.08, 0.08, tm('#6a4a2a'), 2.6, 1.6, -3); B.sph(0.2, tm('#e8d098'), 2.6, 2.2, -3); B.cone(0.3, 0.3, tm('#b04030'), 2.6, 2.5, -3); B.box(0.6, 0.8, 0.2, tm('#5a7ab0'), 2.6, 1.3, -3);
  for (let i = 0; i < 8; i++) { const a = -0.9 + i * 0.26; tree(ctx, -26 + i * 8, -28 - (i % 3) * 3, 6 + (i % 3), i % 3 ? 'broadleaf' : 'palm'); } for (let i = 0; i < 4; i++) N.cloud(-30 + i * 22, 22 + (i % 2) * 4, -60, 3.2);
  return { kind: 'outdoor', look: mkLook({ sun: [-0.5, 0.45, 0.5], lit: '#ffd890', litK: 1.12, shade: '#8a90c8', ambSky: '#fff0d8', ambGnd: '#f0d890', rim: '#ffd088', fog: '#f8e4b8', fogR: [28, 140], sky: ['#3a8ae8', '#a8c8f0', '#ffe4a8', '#fff0c8'], vig: 0.05, glow: 0.55, sat: 1.28, exposure: 1.05, shadow: 0.6, lift: 0.05 }), camHint: { pos: [0, 2.4, 11], look: [0, 1.2, -3], fov: 36 }, songStage: { center: [0, 0], r: 4.2 } };
};
// 10. HARBOUR: wooden pier on gentle water, boat, lighthouse, ropes, barrels, gulls (static), bright coast light
W_.harbour = (ctx) => {
  const { B, N } = ctx; const water = new THREE.Mesh(new THREE.PlaneGeometry(120, 120, 40, 40), tm('#3fb8e0', { unlit: 0.35, spec: 0.5, shin: 60 })); water.rotation.x = -Math.PI / 2; water.position.y = -0.7; ctx.root.add(water); const wp = water.geometry.attributes.position, w0 = Float32Array.from(wp.array);
  B.box(10, 0.3, 12, mt(tex.planks('#a8784a', 6), [1, 1]), 0, 0.0, 0.5, 0, { uv: 1.5 }); for (let i = -4; i <= 4; i++) for (const z of [-5, 6]) B.cyl(0.14, 0.16, 1.4, tm('#6a4a2a'), i * 1.2, -0.5, z);
  B.box(30, 0.3, 14, tm('#d8c8a0'), -22, -0.1, -6, 0, {}); B.cyl(1.2, 1.6, 7, mt(tex.stripes('#e5453a', '#fff', 8), [1, 4]), -14, 3.5, -8, { seg: 14 }); B.cyl(1.7, 1.2, 0.5, tm('#333'), -14, 7.2, -8); B.sph(0.9, tm('#fff0a0', { unlit: 1, noInk: 1 }), -14, 7.9, -8); B.cone(1.5, 1, tm('#e5453a'), -14, 8.9, -8);
  B.box(4.4, 0.8, 1.8, tm('#2f6ad0'), 6.5, -0.3, -5.5, 0.3); B.box(4.4, 0.35, 1.8, tm('#fff'), 6.5, 0.15, -5.5, 0.3); B.box(1.4, 1.1, 1.2, tm('#f4f0e0'), 6.8, 0.9, -5.5, 0.3); B.cyl(0.05, 0.05, 3.6, tm('#6a4a2a'), 5.6, 2.1, -5.4); B.box(1.6, 1.8, 0.04, tm('#fff'), 6.3, 2.4, -5.4, 0.3);
  for (const [x, z] of [[-3.8, -0.5], [-3.4, 0.4], [3.9, -3.8]]) B.cyl(0.32, 0.32, 0.7, tm('#a05a2a'), x, 0.65, z); crate(ctx, 3.6, -3.4, 0.8, '#b98a5a', 0.15); for (let i = 0; i < 3; i++) N.cloud(-30 + i * 28, 20 + (i % 2) * 5, -50, 3.2);
  B.box(40, 0.3, 40, tm('#e8d8a8'), 0, -1.5, -40);
  return { kind: 'outdoor', look: mkLook({ sun: [0.55, 0.75, 0.4], lit: '#fff6dc', litK: 1.1, shade: '#88a8e8', ambSky: '#e8f6ff', ambGnd: '#d8f0e8', rim: '#fff0c8', fog: '#d8f0f6', fogR: [30, 160], sky: ['#1a88f0', '#6ac0f8', '#d4f0ff', '#fff'], vig: 0, glow: 0.5, sat: 1.35, exposure: 1.08, shadow: 0.55, lift: 0.05 }), camHint: { pos: [0, 2.4, 11], look: [0, 1, -3], fov: 36 }, songStage: { center: [0, 0.5], r: 4 }, update: (t) => { for (let i = 0; i < wp.count; i++) wp.setZ(i, w0[i * 3 + 2] + 0.12 * Math.sin(w0[i * 3] * 0.4 + t * 1.3) + 0.09 * Math.cos(w0[i * 3 + 1] * 0.5 + t * 0.9)); wp.needsUpdate = true; } };
};
// 11. COURTYARD: white marble court of a mosque/temple, dome + minarets, arches, fountain, bright morning
W_.courtyard = (ctx) => {
  const { B, N } = ctx; B.box(40, 0.2, 40, mt(tex.marble('#f6f0e2', '#d8c8a8'), [1, 1]), 0, -0.1, 0, 0, { uv: 2.6 });
  B.box(12, 4.2, 3, mt(tex.plaster('#f8f0dc'), [1, 1]), 0, 2.1, -9, 0, { uv: 2.5 }); B.sph(3.2, tm('#2fa58a', { spec: 0.3 }), 0, 4.6, -9, { sy: 0.9, seg: 24, seg2: 14 }); B.cyl(0.08, 0.1, 1.4, tm('#e8c050'), 0, 8.0, -9); B.sph(0.22, tm('#e8c050'), 0, 8.8, -9);
  for (const s of [-1, 1]) { B.cyl(0.5, 0.65, 8.5, tm('#f6eedc'), s * 7.4, 4.25, -9.5, { seg: 14 }); B.cyl(0.8, 0.6, 0.35, tm('#e8d8b0'), s * 7.4, 6.4, -9.5); B.cone(0.7, 1.6, tm('#2fa58a'), s * 7.4, 9.3, -9.5, { seg: 14 }); }
  for (let i = -3; i <= 3; i++) { const x = i * 1.55; B.box(0.35, 3.2, 0.35, tm('#f2e8d0'), x, 1.6, -7.1); B.cyl(0.7, 0.7, 0.3, tm('#eadfc4'), x + 0.78, 3.3, -7.1, { seg: 4, rz: Math.PI / 2 }); B.box(1.1, 0.5, 0.3, tm('#f2e8d0'), x + 0.78, 3.5, -7.1); }
  B.cyl(1.3, 1.5, 0.45, tm('#e8dcc0'), 0, 0.22, -2.8, { seg: 18 }); B.cyl(1.1, 1.1, 0.1, tm('#6ad0f0', { unlit: 0.5, spec: 0.5 }), 0, 0.46, -2.8, { seg: 18 }); B.cyl(0.12, 0.16, 1.1, tm('#e8dcc0'), 0, 0.95, -2.8); B.sph(0.3, tm('#e8dcc0'), 0, 1.6, -2.8);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { tree(ctx, s * 9.5, -2 + i * 5, 4.5, 'palm'); } B.box(12, 0.03, 4, mt(tex.carpet('#2fa58a', '#f0e0a0', '#e8f4f0'), [1, 1]), 0, 0.02, 3, 0, { uv: 3 });
  for (let i = 0; i < 4; i++) N.cloud(-26 + i * 20, 24 + (i % 2) * 4, -55, 3);
  return { kind: 'outdoor', look: mkLook({ sun: [0.5, 0.75, 0.45], lit: '#fff4d8', litK: 1.1, shade: '#9ab4e4', ambSky: '#eef6ff', ambGnd: '#f2ecd8', rim: '#fff0c8', fog: '#f0f0e8', fogR: [30, 150], sky: ['#3a98f0', '#94cef8', '#e8f6ff', '#fff'], vig: 0, glow: 0.4, sat: 1.22, exposure: 1.08, shadow: 0.55, lift: 0.06 }), camHint: { pos: [0, 2.6, 11], look: [0, 2, -4], fov: 38 }, songStage: { center: [0, 1.2], r: 4.4 } };
};
// 12. CASTLE HALL: stone walls, torches (point lights), banners, long table, tall arches, stone floor
W_.castle = (ctx) => {
  const { B } = ctx; floor(ctx, mt(tex.bricks('#8a8a94', '#6a6a74', 6), [1, 1]), 22, 24, 3, 2); wallBack(ctx, mt(tex.bricks('#9a9aa4', '#707078', 8), [1, 1]), 8, 18, -4.3, 2.4); wallSides(ctx, mt(tex.bricks('#9a9aa4', '#707078', 8), [1, 1]), 8, 7.5, 24, 2.4);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const z = -2 + i * 3.6; B.box(0.5, 8, 0.8, tm('#7a7a84'), s * 7.2, 4, z); B.box(0.12, 0.7, 0.12, tm('#3a2a1a'), s * 6.8, 3.0, z); B.sph(0.2, tm('#ffb040', { unlit: 1, noInk: 1 }), s * 6.8, 3.5, z); ctx.lights.push({ pos: [s * 6.6, 3.5, z], col: [1, 0.6, 0.25], range: 8 }); }
  for (const x of [-3.2, 0, 3.2]) { B.box(1.3, 3.2, 0.06, tm(['#a01830', '#2a50a0', '#a01830'][Math.round(x / 3.2) + 1]), x, 4.8, -4.1); B.cone(0.65, 0.5, tm('#d8b030'), x, 3.0, -4.1, { rz: Math.PI, seg: 4, ry: Math.PI / 4 }); } B.box(3.0, 4.2, 0.2, tm('#2a1a10'), 0, 2.1, -4.05); B.cyl(1.5, 1.5, 0.2, tm('#2a1a10'), 0, 4.2, -4.05, { seg: 20 });
  table(ctx, 0, -1.6, 6, 1.0, 0.85, '#6a4a2a'); for (let i = -2; i <= 2; i++) { B.sph(0.12, tm('#d8d0c0'), i * 1.1, 0.96, -1.6); B.cyl(0.1, 0.08, 0.2, tm('#c8a030'), i * 1.1 + 0.4, 0.98, -1.45); } for (let i = -3; i <= 3; i++) { bench(ctx, i * 0.8, -0.8, 0.7, 0, '#5a3a1e', true); }
  B.box(2.4, 0.4, 2.0, tm('#a01830'), 0, 0.2, 0.0, 0, {}); return { kind: 'indoor', look: mkLook({ sun: [0.2, 0.6, 0.7], lit: '#ffb878', litK: 1.0, shade: '#40386a', ambSky: '#ffd8b0', ambGnd: '#c8a890', rim: '#ff9a50', fog: '#3a2c3a', fogR: [20, 80], sky: ['#1a1428', '#2a2038', '#40303a', '#50403a'], vig: 0.28, glow: 0.7, sat: 1.2, contrast: 1.12, exposure: 1.02, shadow: 0.7, lift: 0.04 }), camHint: { pos: [0, 2.2, 10], look: [0, 2.2, -2], fov: 42 }, songStage: { center: [0, 1.4], r: 3.4 } };
};
// 13. STREET: modern lane - road with dashes, footpaths, shop fronts with signs (shapes only), lamp posts, a parked car, trees
W_.street = (ctx) => {
  const { B, N } = ctx; B.box(40, 0.2, 14, tm('#4a4c54'), 0, -0.1, 3); B.box(40, 0.22, 4, mt(tex.bricks('#c8c0b4', '#a8a094', 4), [1, 1]), 0, 0.0, -3.4, 0, { uv: 1.6 }); for (let i = -8; i <= 8; i++) B.box(1.2, 0.02, 0.18, tm('#f4f0d0'), i * 2.4, 0.02, 5.5); B.box(40, 0.22, 3, tm('#b8b0a4'), 0, 0.0, 11);
  const cols = ['#e8a8a0', '#a8c8e8', '#e8d8a0', '#b8e0b8', '#d8b8e0']; for (let i = -3; i <= 3; i++) { const x = i * 3.2, h = 5 + (i + 6) % 3 * 1.2; B.box(3.0, h, 3.2, mt(tex.plaster(cols[(i + 6) % 5]), [1, 1]), x, h / 2, -7, 0, { uv: 2 }); B.box(2.4, 0.7, 0.12, tm(['#e5453a', '#2f7de0', '#2fb070', '#f0b020'][(i + 6) % 4]), x, 3.0, -5.35); B.box(2.0, 1.5, 0.12, tm('#9ad0ff', { unlit: 0.7, noInk: 0.8 }), x, 1.3, -5.35); for (let k = 0; k < 2; k++) windowAt(ctx, x - 0.7 + k * 1.4, h - 1.2, -5.35, 0.8, 1.0, '#9ad0ff', '#f4ecdc'); }
  for (const x of [-7, 0, 7]) { B.cyl(0.07, 0.1, 4.2, tm('#3a3a44'), x, 2.1, -1.4); B.box(0.8, 0.1, 0.1, tm('#3a3a44'), x + 0.35, 4.2, -1.4); lamp(ctx, x + 0.7, 4.1, -1.4, '#fff4c0', 0.14); } for (const x of [-9, -4.5, 4.8, 9]) { tree(ctx, x, -1.8, 4.5, 'broadleaf'); }
  B.box(3.6, 0.75, 1.6, tm('#d03a3a', { spec: 0.4 }), -5, 0.62, 7.6, 0.1); B.box(2.0, 0.6, 1.5, tm('#a8d8f0', { unlit: 0.6 }), -5.2, 1.2, 7.6, 0.1); for (const s of [-1, 1]) for (const e of [-1, 1]) B.cyl(0.3, 0.3, 0.22, tm('#222'), -5 + s * 1.2, 0.3, 7.6 + e * 0.78, { rx: Math.PI / 2 });
  for (let i = 0; i < 4; i++) N.cloud(-30 + i * 20, 24 + (i % 2) * 5, -55, 3);
  return { kind: 'outdoor', look: mkLook({ sun: [0.5, 0.78, 0.45], lit: '#fff4d8', litK: 1.1, shade: '#98a8e0', ambSky: '#eaf4ff', ambGnd: '#e0e4d0', rim: '#fff0c0', fog: '#eaf0f6', fogR: [30, 150], sky: ['#2a90f0', '#84c4f8', '#dcf0ff', '#fff'], vig: 0, glow: 0.4, sat: 1.25, exposure: 1.07, shadow: 0.55, lift: 0.05 }), camHint: { pos: [0, 2.4, 12], look: [0, 1.8, -3], fov: 38 }, songStage: { center: [0, 1.5], r: 4.2 } };
};
// =====================================================================================================================
// v10 WESTERN WORLDS (USA / UK audience): suburb, kitchen, park, cafe, uktown.  Same contract as the 13 worlds above.
// =====================================================================================================================
const wtc = new Map();
const wcan = (key, w, h, fn, rep = true) => { if (wtc.has(key)) return wtc.get(key); const c = mkCanvas(w, h), g = c.getContext('2d'); fn(g, w, h); const t = toTex(c, rep); wtc.set(key, t); return t; };
const wtex = {
  siding: (c) => wcan('sid' + c, 128, 128, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { const y = i * h / 8; const gr = g.createLinearGradient(0, y, 0, y + h / 8); gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(0.85, 'rgba(0,0,0,0.0)'); gr.addColorStop(1, 'rgba(0,0,0,0.22)'); g.fillStyle = gr; g.fillRect(0, y, w, h / 8); } }),
  shingles: (c) => wcan('shg' + c, 128, 128, (g, w, h) => { g.fillStyle = sh(c, 0.8); g.fillRect(0, 0, w, h); const r = mulberryW(7); for (let j = 0; j < 8; j++) for (let i = -1; i < 8; i++) { const x = i * w / 6 + (j % 2) * w / 12; g.fillStyle = sh(c, 0.88 + r() * 0.24); g.fillRect(x + 1, j * h / 8 + 1, w / 6 - 2, h / 8 - 1); } }),
  tilesW: (a, b) => wcan('tw' + a + b, 128, 128, (g, w, h) => { g.fillStyle = b; g.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { g.fillStyle = a; g.fillRect(i * 32 + (j % 2) * 16 + 2, j * 16 + 2, 28, 12); } }),
  checkFloor: (a, b) => wcan('cf' + a + b, 128, 128, (g, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * 32, j * 32, 32, 32); } }),
  wood: (c) => wcan('wd' + c, 256, 256, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); const r = mulberryW(3); for (let i = 0; i < 8; i++) { const x = i * w / 8; g.fillStyle = sh(c, 0.9 + r() * 0.2); g.fillRect(x, 0, w / 8 - 2, h); g.fillStyle = 'rgba(40,20,5,0.35)'; g.fillRect(x + w / 8 - 2, 0, 2, h); for (let k = 0; k < 5; k++) { g.strokeStyle = 'rgba(60,30,10,0.12)'; g.beginPath(); const xx = x + 3 + r() * (w / 8 - 8); g.moveTo(xx, 0); g.bezierCurveTo(xx + 4, h * 0.3, xx - 4, h * 0.6, xx + 2, h); g.stroke(); } } }),
  asphalt: () => wcan('asph', 128, 128, (g, w, h) => { g.fillStyle = '#5a5c64'; g.fillRect(0, 0, w, h); const r = mulberryW(13); for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.07)'; g.fillRect(r() * w, r() * h, 2, 2); } }),
  pavers: () => wcan('pav', 128, 128, (g, w, h) => { g.fillStyle = '#b8b2a8'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8d2c6'; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); }),
  lawn: () => wcan('lawn', 128, 128, (g, w, h) => { g.fillStyle = '#6cc04a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i += 2) { g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(i * 16, 0, 16, h); } const r = mulberryW(5); for (let i = 0; i < 400; i++) { g.fillStyle = r() < 0.5 ? 'rgba(20,80,10,0.13)' : 'rgba(220,255,160,0.12)'; g.fillRect(r() * w, r() * h, 2, 3); } }),
  brickUK: (c) => wcan('bk' + c, 256, 256, (g, w, h) => { g.fillStyle = '#d8ccb8'; g.fillRect(0, 0, w, h); const r = mulberryW(9), rows = 16, bh = h / rows, bw = w / 6; for (let j = 0; j < rows; j++) for (let i = -1; i < 7; i++) { const x = i * bw + (j % 2 ? bw / 2 : 0); g.fillStyle = sh(c, 0.82 + r() * 0.32); g.fillRect(x + 1.5, j * bh + 1.5, bw - 3, bh - 3); } }),
  curtain: (c) => wcan('ct' + c, 64, 64, (g, w, h) => { for (let i = 0; i < 8; i++) { const gr = g.createLinearGradient(i * 8, 0, i * 8 + 8, 0); gr.addColorStop(0, sh(c, 0.82)); gr.addColorStop(0.5, sh(c, 1.08)); gr.addColorStop(1, sh(c, 0.82)); g.fillStyle = gr; g.fillRect(i * 8, 0, 8, h); } }),
};
const mulberryW = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const GREEN_TREE = ['#4fa83a', '#5fbf44', '#3f9a36', '#7ad052'], AUTUMN = ['#e8742a', '#f0a030', '#d8482a', '#f4c040', '#c8582a'];
// gabled roof made of two slabs over a box (x,z centre, w along x, d along z, wall height h)
function gable(B, x, z, w, d, h, rise, mat, trim, ry = 0) {
  const half = d / 2 + 0.35, slope = Math.atan2(rise, half), L = Math.hypot(half, rise), c = Math.cos(ry), s = Math.sin(ry);
  for (const k of [-1, 1]) { const ox = s * k * half / 2, oz = c * k * half / 2; B.box(w + 0.5, 0.14, L, mat, x + ox, h + rise / 2 - 0.02, z + oz, ry, { rx: k * slope, uv: 1.2 }); }
  // gable end triangles (as thin stacked boxes) so the attic reads solid
  for (let i = 0; i < 6; i++) { const u = (i + 0.5) / 6, ww = d * (1 - u) * 1.0; for (const e of [-1, 1]) B.box(0.12, rise / 6, ww, trim, x + c * e * (w / 2 - 0.06), h + u * rise - rise / 12, z - s * e * (w / 2 - 0.06), ry); }
}
// American suburban house facing +z
function usHouse(ctx, x, z, o = {}) {
  const B = ctx.B, w = o.w ?? 7, d = o.d ?? 6, h = o.h ?? 5.2, body = o.color ?? '#a8c8e0', trimC = '#f8f6f0', trim = tm(trimC), roof = mt(wtex.shingles(o.roof ?? '#5a5e6a'), [1, 1]);
  B.box(w, h, d, mt(wtex.siding(body), [1, 1]), x, h / 2, z, 0, { uv: 1.6 });
  B.box(w + 0.1, 0.5, d + 0.1, tm('#c8c0b0'), x, 0.25, z);                                        // foundation
  gable(B, x, z, w, d, h, o.rise ?? 2.1, roof, mt(wtex.siding(body), [1, 1]));
  for (const sx of [-1, 1]) B.box(0.16, h, 0.16, trim, x + sx * w / 2, h / 2, z + d / 2);        // corner boards
  // porch
  const pz = z + d / 2 + 1.1; B.box(w * 0.62, 0.32, 2.2, mt(wtex.wood('#c8b8a0'), [1, 1]), x - w * 0.12, 0.16, pz, 0, { uv: 1 }); for (const k of [0, 1, 2]) B.box(1.4, 0.16, 0.34, trim, x - w * 0.12, 0.08 + k * 0.0, pz + 1.25 + k * 0.0);
  for (const k of [-1, 0.0, 1]) { const cx = x - w * 0.12 + k * w * 0.29; B.cyl(0.09, 0.09, 2.5, trim, cx, 1.55, pz + 0.95); }
  B.box(w * 0.68, 0.16, 2.6, roof, x - w * 0.12, 2.85, pz + 0.1, 0, { rx: 0.18 }); B.box(w * 0.66, 0.24, 0.12, trim, x - w * 0.12, 2.72, pz + 1.3);
  for (let i = 0; i < 9; i++) B.box(0.05, 0.6, 0.05, trim, x - w * 0.12 - w * 0.29 + i * 0.27, 0.62, pz + 1.05); B.box(w * 0.3, 0.06, 0.08, trim, x - w * 0.27, 0.92, pz + 1.05);
  door(ctx, x - w * 0.12, z + d / 2 + 0.02, 1.0, 2.2, o.door ?? '#b03a34');
  const glass = '#a8d4f0';
  for (const [wx, wy] of [[x + w * 0.27, 1.6], [x - w * 0.36, 1.6], [x - w * 0.25, 3.9], [x + w * 0.25, 3.9], [x, 3.9]]) { windowAt(ctx, wx, wy, z + d / 2 + 0.02, 0.95, 1.25, glass, trimC); for (const sx of [-1, 1]) B.box(0.34, 1.35, 0.06, tm(o.shutter ?? '#2f4a66'), wx + sx * 0.68, wy, z + d / 2 + 0.06); }
  B.box(1.0, 1.8, 1.0, mt(tex.bricks('#a8503a', '#d8c8b0', 10), [1, 1]), x + w * 0.32, h + 1.6, z - 0.6, 0, { uv: 1 });   // chimney
  for (let i = 0; i < 5; i++) ctx.N.bush(x - w / 2 + 0.6 + i * (w / 4.5), z + d / 2 + 0.55, 0.62, GREEN_TREE);
  ctx.COL.box(x, z + 1.1, w, d + 2.4);
}
function picket(ctx, x0, x1, z, c = '#f8f6f0', gaps = []) { const B = ctx.B, m = tm(c); for (let x = x0; x <= x1; x += 0.22) { if (gaps.some(([a, b]) => x > a && x < b)) continue; B.box(0.09, 0.95, 0.04, m, x, 0.47, z); B.cone(0.064, 0.1, m, x, 0.99, z, { seg: 4, ry: Math.PI / 4 }); } for (const y of [0.3, 0.72]) { let a = x0; const segs = []; for (const [g0, g1] of [...gaps, [x1 + 1, x1 + 2]]) { if (g0 > a) segs.push([a, Math.min(g0, x1)]); a = g1; } for (const [s0, s1] of segs) B.box(s1 - s0, 0.07, 0.03, m, (s0 + s1) / 2, y, z - 0.03); } }
function mailbox(ctx, x, z, c = '#2a4a8a') { const B = ctx.B; B.box(0.08, 1.05, 0.08, tm('#e8e4dc'), x, 0.52, z); B.box(0.24, 0.24, 0.48, tm(c, { spec: 0.4 }), x, 1.16, z); B.cyl(0.12, 0.12, 0.48, tm(c, { spec: 0.4 }), x, 1.28, z, { rx: Math.PI / 2 }); B.box(0.03, 0.2, 0.08, tm('#e03a2a'), x + 0.14, 1.32, z - 0.1); }
function car(ctx, x, z, c = '#e04a3a', ry = 0) { const B = ctx.B, body = tm(c, { spec: 0.6, shin: 50 }), gl = tm('#9ad0f0', { unlit: 0.5, spec: 0.8, shin: 80 }), tyre = tm('#202024'), cs = Math.cos(ry), sn = Math.sin(ry), P = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs];
  { const [a, b] = P(0, 0); B.box(4.0, 0.7, 1.75, body, a, 0.65, b, ry); } { const [a, b] = P(-0.2, 0); B.box(2.2, 0.62, 1.6, body, a, 1.28, b, ry); B.box(2.24, 0.5, 1.5, gl, a, 1.28, b, ry); B.box(1.9, 0.52, 1.64, gl, a, 1.28, b, ry); }
  for (const lx of [-1.3, 1.3]) for (const lz of [-0.85, 0.85]) { const [a, b] = P(lx, lz); B.cyl(0.34, 0.34, 0.26, tyre, a, 0.34, b, { rx: Math.PI / 2, ry }); B.cyl(0.18, 0.18, 0.28, tm('#d8d8dc', { spec: 0.6 }), a, 0.34, b, { rx: Math.PI / 2, ry }); }
  for (const lz of [-0.6, 0.6]) { const [a, b] = P(2.0, lz); B.sph(0.11, tm('#fff6d0', { unlit: 0.9 }), a, 0.75, b); const [c2, d2] = P(-2.0, lz); B.box(0.06, 0.12, 0.3, tm('#d02020', { unlit: 0.6 }), c2, 0.78, d2, ry); } }
function streetLamp(ctx, x, z, h = 4.2, c = '#2a2e36') { const B = ctx.B; B.cyl(0.07, 0.11, h, tm(c), x, h / 2, z); B.box(0.12, 0.12, 0.7, tm(c), x, h, z + 0.3); B.cyl(0.18, 0.12, 0.3, tm(c), x, h - 0.08, z + 0.6); B.sph(0.13, tm('#fff2c0', { unlit: 1, noInk: 1 }), x, h - 0.22, z + 0.6); }
function bench2(ctx, x, z, yaw = 0, c = '#7a4a2a') { const B = ctx.B, m = mt(wtex.wood(c), [1, 1]), ir = tm('#2a2a30'); for (const k of [0, 1, 2]) B.box(1.8, 0.05, 0.12, m, x - Math.sin(yaw) * (-0.18 + k * 0.15), 0.46, z - Math.cos(yaw) * (-0.18 + k * 0.15), yaw); for (const k of [0, 1]) B.box(1.8, 0.12, 0.04, m, x + Math.sin(yaw) * 0.26, 0.66 + k * 0.17, z + Math.cos(yaw) * 0.26, yaw, { rx: -0.15 }); for (const s of [-1, 1]) B.box(0.06, 0.9, 0.6, ir, x + Math.cos(yaw) * s * 0.82, 0.44, z - Math.sin(yaw) * s * 0.82, yaw); ctx.seats.push({ x, z, yaw, h: 0.46, w: 1.6 }); }
const WEST_LOOK_DAY = () => mkLook({ sun: [0.55, 0.72, 0.5], lit: '#fff1d6', litK: 1.08, shade: '#8aa0d8', ambSky: '#e6f2ff', ambGnd: '#d6ecb8', rim: '#fff0c8', rimDir: [-0.5, 0.35, -0.75], fog: '#dcecfa', fogR: [35, 180], sky: ['#3a8ef0', '#8cc8f8', '#e4f4ff', '#ffffff'], vig: 0, glow: 0.3, sat: 1.2, contrast: 1.08, lo: '#f0f2ff', hi: '#fff6e6', exposure: 0.9, shadow: 0.62, lift: 0.03, ink: '#3a2a3a', inkW: 0.55 });
// 14. SUBURB: American street - pastel clapboard houses with porches, picket fences, lawns, mailboxes, maples, sidewalk, a parked car
W_.suburb = (ctx) => {
  const { B, N } = ctx; const autumn = ctx.r() < 0.5;
  B.box(80, 0.2, 12, mt(wtex.asphalt(), [1, 1]), 0, -0.12, 7.5, 0, { uv: 3 }); for (let i = -12; i <= 12; i++) B.box(1.6, 0.02, 0.14, tm('#f2d24a'), i * 3.4, 0.0, 7.5);
  B.box(80, 0.18, 0.3, tm('#c8c4bc'), 0, 0.02, 1.6); B.box(80, 0.2, 3.2, mt(wtex.pavers(), [1, 1]), 0, -0.04, 0.0, 0, { uv: 1.6 });                // curb + sidewalk (actors stand here)
  B.box(80, 0.2, 1.0, mt(wtex.lawn(), [1, 1]), 0, -0.05, -2.0, 0, { uv: 2 }); B.box(80, 0.2, 30, mt(wtex.lawn(), [1, 1]), 0, -0.06, -17, 0, { uv: 3 });
  const cols = [['#a8c8e0', '#2f4a66', '#b03a34'], ['#f2dc9a', '#3a5a3a', '#2a4a7a'], ['#c8d8b8', '#5a3a2a', '#e0b030'], ['#f4f0e8', '#1e2a3a', '#2a6a5a'], ['#e8b8a8', '#4a4a5a', '#3a3a6a']];
  for (let i = -2; i <= 2; i++) { const c = cols[(i + 5 + Math.floor(ctx.r() * 2)) % cols.length]; usHouse(ctx, i * 10.5, -10.5, { color: c[0], shutter: c[1], door: c[2], roof: ['#5a5e6a', '#6a4a3a', '#3a4a5a'][(i + 3) % 3], h: 5.0 + (i % 2) * 0.4 });
    B.box(1.3, 0.04, 6.8, mt(wtex.pavers(), [1, 1]), i * 10.5 - 0.84, 0.03, -4.9, 0, { uv: 1 });                                                   // front path
    picket(ctx, i * 10.5 - 5.0, i * 10.5 + 4.9, -2.55, '#f8f6f0', [[i * 10.5 - 1.6, i * 10.5 - 0.1]]); mailbox(ctx, i * 10.5 + 1.2, -1.5, ['#2a4a8a', '#3a3a3a', '#8a2a2a'][(i + 3) % 3]); }
  for (const x of [-15.7, -5.2, 5.3, 15.8]) N.tree('broadleaf', { x, z: -3.6, h: 6.5 + ctx.r() * 1.5, palette: autumn ? AUTUMN : GREEN_TREE });
  for (const x of [-12, 12]) streetLamp(ctx, x, 1.2);
  B.cyl(0.16, 0.2, 0.62, tm('#d83a2a', { spec: 0.4 }), 4.2, 0.31, 1.15); B.sph(0.17, tm('#d83a2a', { spec: 0.4 }), 4.2, 0.64, 1.15); B.cyl(0.07, 0.07, 0.48, tm('#d83a2a'), 4.2, 0.42, 1.15, { rz: Math.PI / 2 });   // hydrant
  car(ctx, -7, 4.2, ['#e04a3a', '#3a7ad8', '#f0c040', '#5ab88a'][Math.floor(ctx.r() * 4)], 0);
  B.box(80, 0.2, 3.0, mt(wtex.pavers(), [1, 1]), 0, -0.04, 15.0, 0, { uv: 1.6 }); B.box(80, 0.2, 20, mt(wtex.lawn(), [1, 1]), 0, -0.06, 26, 0, { uv: 3 });   // far side of the street
  for (let i = -3; i <= 3; i++) { const x = i * 9.5 + 3, c = cols[(i + 7) % cols.length], hh = 5.2; B.box(7, hh, 6, mt(wtex.siding(c[0]), [1, 1]), x, hh / 2, 24, 0, { uv: 1.6 }); gable(B, x, 24, 7, 6, hh, 2.0, mt(wtex.shingles('#5a5e6a'), [1, 1]), mt(wtex.siding(c[0]), [1, 1]));
    for (const wx of [-2, 0, 2]) { windowAt(ctx, x + wx, 3.7, 20.98, 0.9, 1.2, '#a8d4f0', '#f8f6f0', Math.PI); } door(ctx, x + 1.6, 21.02, 1.0, 2.2, c[2]); B.box(1.0, 2.2, 0.06, tm(c[2]), x + 1.6, 1.1, 20.94); windowAt(ctx, x - 1.6, 1.6, 20.98, 1.2, 1.2, '#a8d4f0', '#f8f6f0', Math.PI);
    picket(ctx, x - 4.5, x + 4.5, 17.2, '#f8f6f0', [[x + 0.9, x + 2.3]]); }
  for (const x of [-14, -4.5, 6, 15]) N.tree('broadleaf', { x, z: 18.6, h: 6.5, palette: autumn ? AUTUMN : GREEN_TREE });
  for (let i = 0; i < 5; i++) N.cloud(-50 + i * 25, 26 + (i % 2) * 6, -70, 3.2);
  return { kind: 'outdoor', look: autumn ? mkLook({ sun: [0.6, 0.55, 0.5], lit: '#ffe2b8', litK: 1.1, shade: '#8890d0', ambSky: '#f2ecff', ambGnd: '#e8d0a0', rim: '#ffd8a0', rimDir: [-0.5, 0.35, -0.75], fog: '#f0e0d0', fogR: [30, 170], sky: ['#4a88e0', '#9cc4f0', '#f8e4d0', '#fff4e8'], vig: 0, glow: 0.35, sat: 1.2, contrast: 1.08, lo: '#f2ecff', hi: '#fff0d8', exposure: 0.9, shadow: 0.65, lift: 0.03, ink: '#3a2a2a', inkW: 0.55 }) : WEST_LOOK_DAY(),
    camHint: { pos: [0, 1.9, 9], look: [0, 1.4, -2], fov: 38 }, songStage: { center: [0, 0.2], r: 4.5 } };
};
// 15. KITCHEN: cosy family kitchen - checker floor, subway-tile walls, cabinets, fridge, stove, window with curtains, table with chairs, pendant lamps
W_.kitchen = (ctx) => {
  const { B } = ctx; const cab = ['#9ac0b0', '#f2ece0', '#7a9ac8', '#e8c890'][Math.floor(ctx.r() * 4)];
  floor(ctx, mt(wtex.checkFloor('#f4efe4', '#6a8aa8'), [1, 1]), 22, 22, 3, 1.4);
  wallBack(ctx, mt(wtex.tilesW('#f8f6f0', '#d8d4cc'), [1, 1]), 5.6, 18, -4.3, 1.0); wallSides(ctx, mt(tex.plaster('#f2e6c8'), [1, 1]), 5.6, 7.5, 22, 2);
  B.box(18, 2.2, 0.05, mt(tex.plaster('#f6e8c8'), [1, 1]), 0, 4.5, -4.14, 0, { uv: 2 });
  const cm = tm(cab, { spec: 0.15 }), top = tm('#e8e2d6', { spec: 0.3, shin: 40 });
  B.box(9, 0.9, 0.65, cm, -1, 0.45, -3.8); B.box(9.1, 0.06, 0.7, top, -1, 0.93, -3.78);                                                    // base cabinets + counter
  for (let i = 0; i < 9; i++) { B.box(0.95, 0.7, 0.02, tm(sh(cab, 0.92)), -5.0 + i, 0.48, -3.46); B.box(0.18, 0.03, 0.03, tm('#c8b070', { spec: 0.6 }), -5.0 + i, 0.75, -3.44); }
  for (let i = 0; i < 6; i++) { if (i === 2 || i === 3) continue; B.box(0.95, 0.8, 0.38, cm, -4.5 + i, 3.0, -4.0); B.box(0.85, 0.7, 0.02, tm(sh(cab, 0.92)), -4.5 + i, 3.0, -3.8); }
  // window over the sink with curtains
  windowAt(ctx, -2, 2.6, -4.1, 1.8, 1.3, '#bfe4ff', '#f8f6f0'); for (const s of [-1, 1]) B.box(0.55, 1.6, 0.06, mt(wtex.curtain('#e86a5a'), [2, 1]), -2 + s * 1.15, 2.7, -4.0); B.box(2.6, 0.18, 0.08, mt(wtex.curtain('#e86a5a'), [4, 1]), -2, 3.42, -4.0);
  B.box(0.9, 0.06, 0.5, tm('#c8ccd4', { spec: 0.6 }), -2, 0.95, -3.75); B.cyl(0.02, 0.02, 0.35, tm('#c8ccd4', { spec: 0.8 }), -2, 1.14, -3.95);
  // fridge + stove + hood
  B.box(1.0, 2.1, 0.8, tm('#f4f4f2', { spec: 0.35, shin: 40 }), 4.4, 1.05, -3.7); B.box(0.04, 0.5, 0.05, tm('#b8bcc4', { spec: 0.7 }), 4.0, 1.5, -3.28); B.box(0.04, 0.4, 0.05, tm('#b8bcc4', { spec: 0.7 }), 4.0, 0.6, -3.28); B.box(0.98, 0.02, 0.02, tm('#c8ccd4'), 4.4, 1.32, -3.29);
  for (let i = 0; i < 4; i++) B.box(0.14, 0.12, 0.01, tm(['#f05a5a', '#5ab0f0', '#f0d040', '#6ad06a'][i]), 4.2 + (i % 2) * 0.3, 1.7 - Math.floor(i / 2) * 0.25, -3.29);   // fridge magnets/drawings
  B.box(0.9, 0.06, 0.6, tm('#2a2a30', { spec: 0.4 }), 1.6, 0.96, -3.75); for (const [a, b] of [[-0.2, -0.15], [0.2, -0.15], [-0.2, 0.15], [0.2, 0.15]]) B.cyl(0.1, 0.1, 0.01, tm('#4a4a52'), 1.6 + a, 1.0, -3.75 + b);
  B.cyl(0.16, 0.14, 0.18, tm('#d84a3a', { spec: 0.4 }), 1.4, 1.1, -3.6); B.box(1.0, 0.5, 0.55, tm('#c8ccd4', { spec: 0.5 }), 1.6, 2.7, -3.85, 0);
  // shelf with jars, plant, clock
  B.box(1.6, 0.05, 0.25, tm('#a87a4a'), 3.0, 2.2, -4.05); for (let i = 0; i < 4; i++) B.cyl(0.08, 0.08, 0.2, tm(['#f0c060', '#d86a4a', '#8ac06a', '#e8e0d0'][i], { spec: 0.3 }), 2.4 + i * 0.4, 2.33, -4.05);
  B.cyl(0.3, 0.3, 0.05, tm('#f8f6f0'), -5.6, 3.6, -4.1, { rx: Math.PI / 2 }); B.box(0.02, 0.2, 0.01, tm('#2a2a30'), -5.6, 3.68, -4.06); B.box(0.15, 0.02, 0.01, tm('#2a2a30'), -5.54, 3.6, -4.06);
  B.cyl(0.13, 0.1, 0.2, tm('#c86a3a'), -0.6, 1.06, -3.75); ctx.N.bush(-0.6, -3.75, 0.25, GREEN_TREE);
  // table + chairs at the side (camera-left), bowl of fruit
  table(ctx, -5.2, 0.6, 1.4, 1.0, 0.78, '#c89060'); for (const [x, z, yw] of [[-5.2, -0.15, 0], [-5.2, 1.35, Math.PI]]) chair(ctx, x, z, yw, '#a8703e'); B.cyl(0.2, 0.12, 0.1, tm('#f4f0e8'), -5.2, 0.86, 0.6); for (let i = 0; i < 4; i++) B.sph(0.07, tm(['#e84a3a', '#f0c040', '#6ac04a', '#f08a30'][i]), -5.25 + (i % 2) * 0.12, 0.95, 0.55 + Math.floor(i / 2) * 0.1);
  for (const x of [-2.4, 1.8]) { B.cyl(0.006, 0.006, 1.4, tm('#2a2a30'), x, 4.9, 0.0); B.cyl(0.05, 0.28, 0.26, tm('#2a4a3a', { spec: 0.3 }), x, 4.1, 0.0); lamp(ctx, x, 3.95, 0.0, '#fff0c0', 0.09); }
  for (const sx of [-1, 1]) { const wx = sx * 7.33, ry = -sx * Math.PI / 2;                                              // side walls: doorway, family pictures, hutch, plant, wall clock
    B.box(0.06, 2.3, 1.2, tm('#3a2a22'), wx, 1.15, -1.0); B.box(0.08, 2.45, 1.4, tm('#f8f6f0'), wx - sx * 0.01, 1.2, -1.0); B.box(0.07, 2.25, 1.1, tm('#6a4a34'), wx - sx * 0.02, 1.13, -1.0);
    for (let i = 0; i < 4; i++) { const z = 1.2 + i * 0.85, y = 2.3 + (i % 2) * 0.55, c = ['#e8a050', '#5aa0d8', '#e86a7a', '#6ac08a'][(i + (sx > 0 ? 2 : 0)) % 4]; B.box(0.05, 0.6, 0.5, tm('#3a2a22'), wx, y, z); B.box(0.06, 0.48, 0.38, tm(c, { unlit: 0.2 }), wx - sx * 0.01, y, z); B.sph(0.08, tm(sh(c, 1.3)), wx - sx * 0.04, y + 0.04, z, { sx: 0.3 }); }
    B.box(0.55, 1.9, 1.5, mt(wtex.wood('#b07a4a'), [1, 1]), wx - sx * 0.3, 0.95, 5.0, 0, { uv: 1 }); for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) B.cyl(0.08, 0.08, 0.03, tm(['#f4f0e8', '#5aa0d8', '#e8c050'][i]), wx - sx * 0.52, 1.25 + i * 0.25, 4.5 + k * 0.33, { rz: Math.PI / 2 });
    B.cyl(0.24, 0.18, 0.45, tm('#d8784a'), wx - sx * 0.45, 0.22, 7.0); ctx.N.bush(wx - sx * 0.45, 7.0, 0.55, GREEN_TREE); }
  return { kind: 'indoor', look: mkLook({ sun: [0.35, 0.8, 0.5], lit: '#fff0d8', litK: 1.05, shade: '#a8a0d0', ambSky: '#fff6e8', ambGnd: '#e8dcc8', rim: '#ffe6c0', rimDir: [-0.5, 0.4, -0.7], fog: '#f4ead8', fogR: [20, 80], sky: ['#8ac8f0', '#bfe0f8', '#f4f8ff', '#fff'], vig: 0, glow: 0.3, sat: 1.18, contrast: 1.08, lo: '#f4eeff', hi: '#fff4e0', exposure: 0.9, shadow: 0.5, lift: 0.04, ink: '#3a2a2a', inkW: 0.55 }),
    camHint: { pos: [0, 1.8, 8.5], look: [0, 1.35, -2], fov: 40 }, songStage: { center: [0, 0.6], r: 3.5 } };
};
// 16. PARK: city park - winding path, benches, lamp posts, big trees (green or autumn), pond with ducks (shapes), flower beds, a playground swing
W_.park = (ctx) => {
  const { B, N } = ctx; const autumn = ctx.r() < 0.4;
  B.box(120, 0.2, 120, mt(wtex.lawn(), [1, 1]), 0, -0.1, 0, 0, { uv: 4 });
  for (let i = 0; i < 26; i++) { const u = i / 25, x = -26 + u * 52, z = 0.2 + Math.sin(u * 5.2) * 0.9; B.box(2.3, 0.04, 3.0, tm('#e0cfa8'), x, 0.0, z, Math.cos(u * 5.2) * 0.35); }
  for (const [x, z, yw] of [[-4.8, -2.4, 0.15], [4.8, -2.4, -0.15]]) bench2(ctx, x, z, yw);
  for (const x of [-8.5, 8.5]) streetLamp(ctx, x, -1.8, 3.8, '#2a3a2e');
  for (const [x, z, h] of [[-11, -7, 8], [-4.5, -11, 9], [5, -12, 8.5], [11.5, -6, 7.5], [-16, -3, 7], [17, -9, 8], [0.5, -18, 9]]) N.tree('broadleaf', { x, z, h, palette: autumn ? (ctx.r() < 0.5 ? AUTUMN : GREEN_TREE) : GREEN_TREE });
  N.pond(9, -8.5, 3.2, '#5cc4e8'); for (let i = 0; i < 3; i++) { const x = 8 + i * 0.9, z = -8.2 + (i % 2) * 0.6; B.sph(0.16, tm('#f4f0e0'), x, 0.16, z, { sx: 1.3, sz: 0.9 }); B.sph(0.09, tm('#2a7a3a'), x + 0.18, 0.3, z); B.cone(0.04, 0.1, tm('#f0a020'), x + 0.29, 0.29, z, { rz: -Math.PI / 2 }); }
  for (const [x, z] of [[-7, -4.5], [3.2, -5.2], [-2, -6.5]]) { N.flowers(x, z, 1.1, ctx.count(40)); N.bush(x, z - 0.9, 0.7, GREEN_TREE); }
  // swing set
  const sw = tm('#d84a3a', { spec: 0.3 }); for (const s of [-1, 1]) { B.cyl(0.06, 0.06, 2.8, sw, -12 + s * 1.4, 1.35, -9.6, { rz: s * 0.18 }); B.cyl(0.06, 0.06, 2.8, sw, -12 + s * 1.4, 1.35, -8.6, { rz: s * 0.18 }); } B.cyl(0.07, 0.07, 3.4, sw, -12, 2.7, -9.1, { rz: Math.PI / 2 }); for (const k of [-0.6, 0.6]) { B.cyl(0.012, 0.012, 2.1, tm('#9a9aa0'), -12 + k - 0.2, 1.65, -9.1); B.cyl(0.012, 0.012, 2.1, tm('#9a9aa0'), -12 + k + 0.2, 1.65, -9.1); B.box(0.5, 0.05, 0.22, tm('#2a4a8a'), -12 + k, 0.6, -9.1); }
  N.grass(0, -3, 9, ctx.count(700), ['#5cb844', '#72cc4e', '#4aa83a', '#8ad860']);
  for (let i = 0; i < 5; i++) N.cloud(-50 + i * 25, 24 + (i % 2) * 6, -70, 3.4);
  return { kind: 'outdoor', look: WEST_LOOK_DAY(), camHint: { pos: [0, 1.8, 9], look: [0, 1.3, -2], fov: 38 }, songStage: { center: [0, 0.4], r: 5 } };
};
// 17. CAFE: neighbourhood coffee shop - wood floor, brick wall, chalk menu (shapes), counter with espresso machine and pastries, hanging bulbs, small round tables, big shop window
W_.cafe = (ctx) => {
  const { B } = ctx;
  floor(ctx, mt(wtex.wood('#a8784a'), [1, 1]), 22, 22, 3, 1.6); wallBack(ctx, mt(wtex.brickUK('#b0583e'), [1, 1]), 5.6, 18, -4.3, 2.2); wallSides(ctx, mt(tex.plaster('#efe2c8'), [1, 1]), 5.6, 7.5, 22, 2);
  B.box(7, 1.05, 0.9, mt(wtex.wood('#6a4428'), [1, 1]), -2.4, 0.52, -3.4, 0, { uv: 0.8 }); B.box(7.2, 0.07, 1.0, tm('#e8e0d0', { spec: 0.3 }), -2.4, 1.08, -3.4);
  B.box(0.8, 0.6, 0.5, tm('#c8ccd4', { spec: 0.7, shin: 60 }), -4.6, 1.42, -3.55); B.box(0.3, 0.12, 0.3, tm('#2a2a30'), -4.6, 1.78, -3.55); for (const k of [-0.2, 0.2]) B.cyl(0.03, 0.03, 0.12, tm('#2a2a30'), -4.6 + k, 1.08 + 0.15, -3.3);
  B.box(1.4, 0.45, 0.6, tm('#bfe4f0', { unlit: 0.4, spec: 0.6 }), -1.6, 1.33, -3.35); for (let i = 0; i < 6; i++) B.sph(0.09, tm(['#d8a050', '#c86a3a', '#f0d090'][i % 3]), -2.1 + i * 0.2, 1.17, -3.35, { sy: 0.6 });
  B.box(3.0, 1.6, 0.06, tm('#2a3a32'), 0.2, 3.3, -4.12); for (let i = 0; i < 6; i++) B.box(1.0 + (i % 3) * 0.4, 0.05, 0.02, tm('#f4f0e0', { unlit: 0.5 }), -0.3 + (i % 2) * 0.1, 3.85 - i * 0.2, -4.08);   // chalk menu (lines only)
  for (let i = 0; i < 3; i++) { B.box(1.6, 0.04, 0.3, mt(wtex.wood('#8a5a34'), [1, 1]), 4.2, 2.0 + i * 0.6, -4.05); for (let k = 0; k < 4; k++) B.cyl(0.07, 0.06, 0.14, tm(['#f4f0e8', '#3a6a8a', '#d86a4a', '#2a2a30'][(i + k) % 4], { spec: 0.3 }), 3.6 + k * 0.38, 2.1 + i * 0.6, -4.05); }
  for (const [x, z] of [[-5.4, 1.2], [5.4, 1.6]]) { B.cyl(0.4, 0.4, 0.04, tm('#f4efe4', { spec: 0.3 }), x, 0.76, z); B.cyl(0.04, 0.04, 0.74, tm('#2a2a30'), x, 0.38, z); B.cyl(0.22, 0.22, 0.03, tm('#2a2a30'), x, 0.02, z); chair(ctx, x - 0.75, z, Math.PI / 2, '#2a2a30'); B.cyl(0.05, 0.04, 0.09, tm('#ffffff'), x + 0.1, 0.83, z); }
  for (let i = 0; i < 7; i++) { const x = -6 + i * 2; B.cyl(0.006, 0.006, 1.2, tm('#2a2a30'), x, 4.9, -1.2 + (i % 2) * 1.6); lamp(ctx, x, 4.25, -1.2 + (i % 2) * 1.6, '#ffd890', 0.07); }
  for (const x of [-7.35, 7.35]) { B.box(0.1, 3.2, 5, tm('#bfe4ff', { unlit: 0.6, noInk: 0.6 }), x, 2.0, 2.5); B.box(0.16, 0.12, 5.2, tm('#2a3a32'), x, 3.65, 2.5); B.box(0.16, 0.12, 5.2, tm('#2a3a32'), x, 0.4, 2.5); }
  B.cyl(0.22, 0.18, 0.4, tm('#e8e0d0'), 6.6, 0.2, -3.6); ctx.N.bush(6.6, -3.6, 0.5, GREEN_TREE);
  return { kind: 'indoor', look: mkLook({ sun: [-0.5, 0.7, 0.5], lit: '#ffe8c8', litK: 1.05, shade: '#9a88c0', ambSky: '#fff0dc', ambGnd: '#e0c8a8', rim: '#ffd8a0', rimDir: [0.5, 0.4, -0.7], fog: '#f0e0c8', fogR: [18, 70], sky: ['#9ac8f0', '#c8e0f8', '#fff4e4', '#fff'], vig: 0, glow: 0.4, sat: 1.18, contrast: 1.08, lo: '#f0e8ff', hi: '#ffeed4', exposure: 0.9, shadow: 0.5, lift: 0.04, ink: '#3a2420', inkW: 0.55 }),
    camHint: { pos: [0, 1.8, 8.5], look: [0, 1.35, -2], fov: 40 }, songStage: { center: [0, 0.6], r: 3.5 } };
};
// 18. UKTOWN: British high-street terrace - red-brick houses with white bay windows and painted doors, black railings, chimney pots, a red post box, lamp posts, a phone-box-red bench and planters
W_.uktown = (ctx) => {
  const { B, N } = ctx;
  B.box(80, 0.2, 12, mt(wtex.asphalt(), [1, 1]), 0, -0.12, 7.6, 0, { uv: 3 }); for (let i = -12; i <= 12; i++) B.box(1.6, 0.02, 0.12, tm('#f4f2ea'), i * 3.4, 0.0, 7.6);
  B.box(80, 0.18, 0.3, tm('#b8b4ac'), 0, 0.02, 1.6); B.box(80, 0.2, 7.0, mt(wtex.pavers(), [1, 1]), 0, -0.04, -1.9, 0, { uv: 1.3 });
  const doors = ['#1e3a6a', '#b02a2a', '#2a5a3a', '#e8c040', '#2a2a30', '#6a2a6a'];
  for (let i = -3; i <= 3; i++) { const x = i * 5.2, z = -7.4, h = 7.2, c = ['#a8503a', '#b8604a', '#9a4a36', '#c0705a'][(i + 7) % 4];
    B.box(5.2, h, 4, mt(wtex.brickUK(c), [1, 1]), x, h / 2, z, 0, { uv: 2.2 }); B.box(5.3, 0.3, 4.2, tm('#e8e4dc'), x, h + 0.15, z); B.box(5.2, 0.9, 0.14, tm('#e8e4dc'), x, 0.45, z + 2.02);
    B.box(2.0, 2.0, 0.7, tm('#f4f2ea'), x - 1.0, 1.9, z + 2.3); B.box(1.7, 1.5, 0.74, tm('#a8d0ec', { unlit: 0.55, spec: 0.5 }), x - 1.0, 1.95, z + 2.3); B.box(0.08, 1.5, 0.78, tm('#f4f2ea'), x - 1.0, 1.95, z + 2.3); B.box(2.1, 0.12, 0.8, tm('#3a3a40'), x - 1.0, 3.0, z + 2.3);   // bay window
    door(ctx, x + 1.4, z + 2.02, 0.95, 2.2, doors[(i + 7) % doors.length]); B.box(1.15, 0.5, 0.1, tm('#bfe0f4', { unlit: 0.5 }), x + 1.4, 2.6, z + 2.04); B.box(1.3, 0.16, 0.6, tm('#d8d4cc'), x + 1.4, 0.08, z + 2.3);
    for (const wx of [-1.2, 1.2]) { windowAt(ctx, x + wx, 4.6, z + 2.02, 0.9, 1.4, '#a8d0ec', '#f4f2ea'); windowAt(ctx, x + wx, 6.3, z + 2.02, 0.9, 1.1, '#a8d0ec', '#f4f2ea'); }
    B.box(0.9, 1.2, 0.7, mt(wtex.brickUK(c), [1, 1]), x + 1.8, h + 0.9, z - 0.6, 0, { uv: 1 }); for (let k = 0; k < 3; k++) B.cyl(0.08, 0.1, 0.35, tm('#c0603a'), x + 1.55 + k * 0.25, h + 1.65, z - 0.6);
    for (let k = 0; k < 14; k++) { const px = x - 2.45 + k * 0.2; if (px > x + 0.85 && px < x + 1.95) continue; B.box(0.035, 1.0, 0.035, tm('#1a1a1e', { spec: 0.4 }), px, 0.5, z + 3.0); B.cone(0.03, 0.08, tm('#c8a040', { spec: 0.5 }), px, 1.04, z + 3.0, { seg: 6 }); }
    B.box(1.1, 0.04, 0.04, tm('#1a1a1e'), x - 1.9, 0.95, z + 3.0); B.box(2.2, 0.04, 0.04, tm('#1a1a1e'), x - 0.3, 0.95, z + 3.0); B.box(0.5, 0.04, 0.04, tm('#1a1a1e'), x + 2.25, 0.95, z + 3.0);
    if (i % 2) { B.box(1.4, 0.32, 0.3, tm('#6a4a34'), x - 1.0, 2.82, z + 2.75); for (let k = 0; k < 5; k++) B.sph(0.1, tm(['#e84a6a', '#f0c040', '#ffffff', '#d8402a'][k % 4]), x - 1.5 + k * 0.25, 3.02, z + 2.8); } }
  for (const x of [-11, 11]) streetLamp(ctx, x, 1.1, 4.4, '#1a1e24');
  { const x = 5.6, z = 0.9, red = tm('#d0201e', { spec: 0.45, shin: 40 }); B.cyl(0.3, 0.3, 1.3, red, x, 0.65, z); B.sph(0.3, red, x, 1.3, z, { sy: 0.5 }); B.box(0.36, 0.05, 0.08, tm('#1a1a1a'), x, 1.05, z + 0.28); B.cyl(0.33, 0.33, 0.12, tm('#1a1a1a'), x, 0.06, z); }   // pillar post box
  for (const x of [-6.2, 2.6]) { B.box(0.9, 0.5, 0.5, tm('#3a3a40'), x, 0.25, 0.9); N.bush(x, 0.9, 0.45, GREEN_TREE); N.flowers(x, 0.9, 0.35, 10); }
  car(ctx, -8.5, 4.3, ['#2a4a6a', '#3a6a4a', '#f4f0e8', '#b8302a'][Math.floor(ctx.r() * 4)], 0);
  for (let i = 0; i < 5; i++) N.cloud(-50 + i * 25, 26 + (i % 2) * 6, -70, 3.6);
  return { kind: 'outdoor', look: mkLook({ sun: [0.5, 0.62, 0.55], lit: '#fff0dc', litK: 1.04, shade: '#8a98c8', ambSky: '#e8eef8', ambGnd: '#d8d4c8', rim: '#fff0d8', rimDir: [-0.5, 0.35, -0.75], fog: '#dfe6f0', fogR: [30, 160], sky: ['#5a8ad0', '#9ab8e0', '#e4ecf6', '#f4f6fa'], vig: 0, glow: 0.3, sat: 1.15, contrast: 1.08, lo: '#eef0ff', hi: '#fff4e4', exposure: 0.9, shadow: 0.6, lift: 0.04, ink: '#2a2a34', inkW: 0.55 }),
    camHint: { pos: [0, 1.9, 9], look: [0, 1.5, -2], fov: 38 }, songStage: { center: [0, -0.6], r: 4.2 } };
};

// ---------- layouts that never overlap: n actors, left -> right
export function layoutFor(n, o = {}) {
  const sp = o.spread ?? 1, out = []; if (n === 1) return [{ x: 0, z: 0.2, yaw: 0 }];
  if (n <= 4) { const s = (n === 2 ? 1.9 : n === 3 ? 1.8 : 1.65) * sp; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * s; out.push({ x, z: 0.1 + (n > 2 && i % 2 ? -0.35 : 0.1), yaw: Math.max(-0.6, Math.min(0.6, -x * 0.22)) }); } return out; }
  const s = 1.3 * sp; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * s; out.push({ x, z: i % 2 ? 0.7 : -0.8, yaw: Math.max(-0.5, Math.min(0.5, -x * 0.16)) }); } return out;
}
// formations for songs / dances (spaced >= 1.35 m)
export function formationFor(n, kind = 'rows', c = [0, 0], r = 4) {
  const out = []; if (kind === 'circle') { const R = Math.max(1.5, n * 0.75 / Math.PI * 1.6); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 - Math.PI / 2; out.push({ x: c[0] + Math.cos(a) * R, z: c[1] + Math.sin(a) * R * 0.7, yaw: Math.atan2(-Math.cos(a), -Math.sin(a) * 0.7) + 0 }); } return out; }
  if (kind === 'line') { for (let i = 0; i < n; i++) out.push({ x: c[0] + (i - (n - 1) / 2) * 1.45, z: c[1], yaw: 0 }); return out; }
  if (kind === 'vee') { for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2; out.push({ x: c[0] + k * 1.4, z: c[1] - Math.abs(k) * 0.55 + (n * 0.2), yaw: -k * 0.08 }); } return out; }
  if (kind === 'arc') { for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2, a = k * 0.4; out.push({ x: c[0] + Math.sin(a) * 4.0, z: c[1] - Math.cos(a) * 1.4 + 1.4, yaw: -a * 0.9 }); } return out; }
  const perRow = n <= 4 ? n : Math.ceil(n / 2); for (let i = 0; i < n; i++) { const row = Math.floor(i / perRow), idx = i % perRow, cnt = Math.min(perRow, n - row * perRow); out.push({ x: c[0] + (idx - (cnt - 1) / 2) * 1.5 + (row % 2) * 0.7, z: c[1] - row * 1.5 + 0.5, yaw: 0 }); } return out;
}
export const WORLD_NAMES = Object.keys(W_);
export function buildWorld(name, W, o = {}) {
  const b = W_[name]; if (!b) throw new Error('unknown world ' + name + ' (have ' + WORLD_NAMES.join(', ') + ')');
  const ctx = makeCtx(W, { seed: o.seed ?? 1, quality: o.quality }); ctx.lights = []; ctx.seats = ctx.seats || [];
  const r = b(ctx); ctx.N.finalize(); ctx.B.flush(); const marks = standardMarks(0, 0, 0.6, -0.8);
  return { name, kind: r.kind, look: r.look, root: ctx.root, T: ctx.T, COL: ctx.COL, N: ctx.N, marks, lights: ctx.lights, seats: ctx.seats, camHint: r.camHint, songStage: { front: 1, ...(r.songStage || { center: [0, 0], r: 4 }) }, update: r.update || (() => {}), layout: layoutFor, formation: (n, k) => formationFor(n, k, r.songStage ? r.songStage.center : [0, 0], r.songStage ? r.songStage.r : 4) };
}

// ---------- v10.1: ADD YOUR OWN LOCATIONS without touching this file (see web/my_worlds.js and AI_MASTER_GUIDE.md §6)
//   registerWorld('bedroom', (ctx) => { ...build with ctx.B / ctx.N / KIT...; return { kind:'indoor'|'outdoor', look, camHint, songStage }; });
export function registerWorld(name, fn) { W_[name] = fn; if (!WORLD_NAMES.includes(name)) WORLD_NAMES.push(name); }
export const KIT = { THREE, C, tm, tex, mt, wtex, sh, mixHexC, mkLook, WEST_LOOK_DAY, GREEN_TREE, AUTUMN, PAL,
  lamp, floor, wallBack, wallSides, windowAt, door, table, bench, chair, crate, bunting, tree, usHouse, picket, mailbox, car, streetLamp, bench2, gable };
