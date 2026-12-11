// THE MONKEY WHO SOLD THE SHADE - 9:16, 87.14 s. Desert, one palm, moving shade, monkey + camel (animals2.js), flashback, human lesson (cafe), payoff.
import * as THREE from 'three';
import * as C from './core.js';
import { applyLook, mkLook } from '../../web/looks.js';
import { Terrain, Colliders, sstep, clamp, lerp } from '../../web/motion.js';
import { Nature, loft } from '../../web/nature.js';
import { makeMonkey, makeCamel, animalPerf } from '../../web/animals2.js';
import { makeCitizen } from '../../web/factory.js';
import { Performer } from '../../web/perform.js';
import { buildWorld } from '../../web/worlds.js';
import './data.js';
const { stage, dofU, FPS, PX } = C;
const D = globalThis.DATA;
export const DURATION = 87.14;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const tm = (hex, o = {}) => C.toon({ color: new THREE.Color(hex), ...o });
const ss = sstep, win = (t, a, b, c, d) => ss(a, b, t) * (1 - ss(c, d, t));
const noise = (t, s) => Math.sin(t * 1.3 + s) * 0.6 + Math.sin(t * 2.7 + s * 3.1) * 0.3 + Math.sin(t * 5.1 + s * 7.7) * 0.1;
stage.world.add(C.makeSky());

// ================================================================== DESERT WORLD
const DW = new THREE.Group(); stage.world.add(DW);
const T = new Terrain(0);
T.field((x, z) => { const d = Math.hypot(x - 0.5, z - 2), k = sstep(9, 22, d); return k * (1.6 * Math.sin(x * 0.11 + 1.2) * Math.cos(z * 0.09) + 1.1 * Math.sin(z * 0.17 + x * 0.05) + 1.4) + 0.08 * Math.sin(x * 1.3) * Math.sin(z * 1.1); });
const N = new Nature(DW, new Colliders(), T, 7);
N.ground({ size: 160, res: 160, color: '#eab47a', color2: '#f2c893', color3: '#d99a62' });
for (const [x, z, s] of [[-6, -4, 0.7], [7.5, -5, 0.9], [-9, 7, 0.6], [12, 9, 1.1], [-14, -10, 1.3]]) N.rock(x, z, s, '#c08a5a');
N.finalize();
// my own palm: curved trunk with rings, drooping fronds (ribbon leaves), date clusters
function makePalm(H, o = {}) {
  const g = new THREE.Group(), lean = o.lean || [0.35, -0.2];
  const pts = [], rad = []; for (let i = 0; i <= 14; i++) { const u = i / 14; pts.push(V(lean[0] * u * u, u * H, lean[1] * u * u)); rad.push(lerp(0.26, 0.16, u) * (H / 6.4) * (1 + 0.12 * (i % 2))); }
  g.add(new THREE.Mesh(loft(pts, rad, 12), tm('#9a7048', { spec: 0.1 })));
  const top = pts[14].clone(); g.userData.top = top;
  const leafM = tm('#4f9a3a', { side: THREE.DoubleSide, spec: 0.2, shin: 20 }), leafM2 = tm('#6cb048', { side: THREE.DoubleSide, spec: 0.2 });
  const nF = o.fronds || 13;
  for (let f = 0; f < nF; f++) {
    const a = (f / nF) * Math.PI * 2 + (f % 2) * 0.2, L = H * (0.42 + 0.08 * Math.sin(f * 2.3)), up = 0.55 - (f % 3) * 0.18, pos = [], idx = []; const n = 18;
    const dir = V(Math.cos(a), 0, Math.sin(a)), side = V(-Math.sin(a), 0, Math.cos(a));
    for (let i = 0; i < n; i++) { const u = i / (n - 1), c = top.clone().addScaledVector(dir, u * L).add(V(0, (up * u - 1.15 * u * u) * L * 0.55, 0)), w = Math.sin(Math.min(1, u * 1.15) * Math.PI) * L * 0.13 + 0.02;
      const fold = V(0, w * 0.35, 0); pos.push(...c.clone().addScaledVector(side, -w).sub(fold).toArray(), ...c.clone().add(V(0, 0.02, 0)).toArray(), ...c.clone().addScaledVector(side, w).sub(fold).toArray()); }
    for (let i = 0; i < n - 1; i++) { const a0 = i * 3; idx.push(a0, a0 + 1, a0 + 3, a0 + 1, a0 + 4, a0 + 3, a0 + 1, a0 + 2, a0 + 4, a0 + 2, a0 + 5, a0 + 4); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, f % 2 ? leafM : leafM2); m.frustumCulled = false; g.add(m);
  }
  if (o.dates !== false) { const dm = tm('#b8542a', { spec: 0.5, shin: 50 }), dm2 = tm('#d88a2a', { spec: 0.5 });
    for (let c = 0; c < 4; c++) { const a = c * 1.57 + 0.5; for (let k = 0; k < 14; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), k % 3 ? dm : dm2); d.scale.set(0.05, 0.07, 0.05).multiplyScalar(H / 6.4);
      d.position.copy(top).add(V(Math.cos(a) * (0.3 + (k % 4) * 0.05), -0.25 - Math.floor(k / 4) * 0.09, Math.sin(a) * (0.3 + (k % 4) * 0.05)).multiplyScalar(H / 6.4)); g.add(d); } } }
  { const hb = new THREE.Mesh(new THREE.SphereGeometry(0.3 * H / 6.4, 12, 10), tm('#7a5a34')); hb.position.copy(top); g.add(hb); }
  return g;
}
const PALM = makePalm(6.4); DW.add(PALM);
const CROWN = PALM.userData.top.clone().add(V(0, -0.4, 0));
// small far palms + dry shrubs for depth
for (const [x, z, h] of [[-26, -30, 5], [-21, -34, 4], [30, -40, 6]]) { const p = makePalm(h, { lean: [0.4, 0.1], dates: false, fronds: 9 }); p.position.set(x, T.at(x, z) - 0.2, z); DW.add(p); }
for (const [x, z] of [[-5, 6], [6.5, 7.5], [-8, -1], [9, 1.5], [-3.5, -6]]) { const s = new THREE.Group(); for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.015, 0.5, 5), tm('#8a6a40')); b.position.set(0, 0.2, 0); b.rotation.set(Math.sin(i * 2.1) * 0.7, i, Math.cos(i * 1.7) * 0.7); s.add(b); } s.position.set(x, T.at(x, z), z); DW.add(s); }
// sapling (flashback) + seed + water drops
const SAP = makePalm(6.4, { dates: false, fronds: 9 }); DW.add(SAP); SAP.position.set(0, 0, 0);
const SEED = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), tm('#6a3018', { spec: 0.6, shin: 60 })); SEED.scale.set(0.03, 0.045, 0.03); DW.add(SEED);
const DROPS = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), tm('#8fd0ff', { unlit: 0.5, spec: 1, shin: 120, noInk: 1 })); m.scale.y = 1.5; DW.add(m); return m; });
const WETSPOT = new THREE.Mesh(new THREE.CircleGeometry(0.35, 24), tm('#b07a4a', { noInk: 1 })); WETSPOT.rotation.x = -Math.PI / 2; WETSPOT.position.set(0, 0.012, 0.05); DW.add(WETSPOT);
// dates prop (3)
const DATES = Array.from({ length: 3 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), tm('#5a2a14', { spec: 0.7, shin: 70 })); m.scale.set(0.028, 0.042, 0.028); DW.add(m); return m; });

// ================================================================== ACTORS
const M = makeMonkey({ fur: '#8a5a34' }); DW.add(M.root);
const K = makeCamel({ fur: '#c9965a' }); DW.add(K.root);
const Y = makeCamel({ fur: '#dcae72', pale: '#f0d0a0', iris: '#4a2e14' }); DW.add(Y.root); Y.bag.visible = false;

// key spots
const MA = [-2.6, 1.8], MC = [2.3, 1.0], MD = [-0.8, 2.4], MF = [1.35, 2.75];
const KS = [14, 3.8], KA = [-0.2, 3.8], KB = [-1.9, 3.85], KC = [2.4, 3.6];
const SA = V(-3.0, 0, 2.9), SB = V(2.1, 0, 3.2);                               // shade centres
const sunFor = (S) => CROWN.clone().sub(S).normalize().toArray();
const SUN_A = sunFor(SA), SUN_B = sunFor(SB);

// path helper: polyline (x,z) with time span -> {x, z, yaw, dist}
function pathAt(pts, t0, t1, t, ease = (u) => u) {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const tot = L[L.length - 1], u = ease(clamp((t - t0) / (t1 - t0), 0, 1)), d = u * tot; let i = 1; while (i < pts.length - 1 && L[i] < d) i++;
  const k = (d - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]), a = pts[i - 1], b = pts[i];
  // smoothed heading: look ahead a bit
  const d2 = Math.min(tot, d + 0.35); let j = 1; while (j < pts.length - 1 && L[j] < d2) j++; const k2 = (d2 - L[j - 1]) / Math.max(1e-6, L[j] - L[j - 1]);
  const x2 = lerp(pts[j - 1][0], pts[j][0], k2), z2 = lerp(pts[j - 1][1], pts[j][1], k2), x = lerp(a[0], b[0], k), z = lerp(a[1], b[1], k);
  return { x, z, yaw: Math.atan2(x2 - x, z2 - z), dist: d, moving: u > 0 && u < 1 };
}
const angL = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };
const yawTo = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);

// ------------------------------------------------------------------ performances
const pM = animalPerf([
  { t: 0, emo: 'happy' }, { t: 5.2, emo: 'grin' }, { t: 8.6, emo: 'curious' }, { t: 13.2, emo: 'greedy' }, { t: 17.0, emo: 'grin' }, { t: 18.7, emo: 'bossy' }, { t: 20.8, emo: 'greedy' },
  { t: 28.3, emo: 'joy' }, { t: 29.8, emo: 'smug' }, { t: 31.3, emo: 'curious' }, { t: 34.2, emo: 'angry' }, { t: 36.0, emo: 'bossy' }, { t: 39.0, emo: 'smug' }, { t: 42.0, emo: 'angry' },
  { t: 44.3, emo: 'curious' }, { t: 46.5, emo: 'worried' }, { t: 48.0, emo: 'curious' }, { t: 51.6, emo: 'frozen' }, { t: 61.0, emo: 'shock' }, { t: 63.5, emo: 'guilty' },
  { t: 81.0, emo: 'guilty', int: 0.7 }, { t: 82.4, emo: 'hopeful' }, { t: 84.6, emo: 'relief' }, { t: 85.6, emo: 'warm' }], 3);
const pK = animalPerf([
  { t: 0, emo: 'exhausted' }, { t: 12.7, emo: 'pleading' }, { t: 17.0, emo: 'worried' }, { t: 19.5, emo: 'sad' }, { t: 22.9, emo: 'worried' }, { t: 25.8, emo: 'sad' }, { t: 28.4, emo: 'relief' },
  { t: 29.6, emo: 'sleep' }, { t: 31.4, emo: 'tired' }, { t: 34.9, emo: 'sleep' }, { t: 35.3, emo: 'tired' }, { t: 38.8, emo: 'sad' }, { t: 41.8, emo: 'calmWise' }, { t: 46.4, emo: 'warm' },
  { t: 47.9, emo: 'gentle' }, { t: 52.5, emo: 'calmWise' }, { t: 61.0, emo: 'proud' }, { t: 63.5, emo: 'calm' }, { t: 82.6, emo: 'warm' }, { t: 84.2, emo: 'happy', int: 0.7 }], 7);
const pY = animalPerf([{ t: 0, emo: 'happy', int: 0.6 }, { t: 55.4, emo: 'gentle' }, { t: 58.0, emo: 'warm' }], 11);

// lip-sync windows (voice time)
const MOUTH = (t) => { const i = Math.round(t * FPS); return D.mouth[Math.max(0, Math.min(D.mouth.length - 1, i))] || 0; };
const CAMEL_SPEAK = [[12.8, 13.62], [15.0, 16.3], [39.0, 40.4], [48.0, 50.8], [61.05, 62.6]];
const MONK_SPEAK = [[18.78, 19.8], [20.84, 22.2], [34.24, 34.7], [36.04, 38.2], [42.04, 43.3]];
const talkIn = (W, t) => { let k = 0; for (const [a, b] of W) k = Math.max(k, win(t, a - 0.05, a + 0.02, b - 0.05, b + 0.06)); return k * MOUTH(t); };

// ------------------------------------------------------------------ monkey state
function monkey(t) {
  let x = MA[0], z = MA[1], yaw = lerp(0.35, 0.95, ss(7.5, 9.5, t)), sit = 1, hop = 0, stepA = 0, walk = 0, lean = 0, armL = { x: 0.55, z: 0.28, el: 1.1 }, armR = { x: 0.55, z: 0.28, el: 1.1 };
  const gest = (a, b, c, d, A) => win(t, a, b, c, d) > 0 ? [win(t, a, b, c, d), A] : null;
  const mixA = (base, w, A) => ({ x: lerp(base.x, A.x, w), z: lerp(base.z, A.z, w), el: lerp(base.el, A.el, w), y: lerp(base.y || 0, A.y || 0, w), wrist: lerp(base.wrist || 0, A.wrist || 0, w) });
  if (t < 34.3) {
    if (t < 7) { lean = -0.12; armL = { x: 2.7, z: 0.7, el: 2.3 }; armR = { x: 2.7, z: 0.7, el: 2.3 }; }          // lounging, hands behind head
    else { const k = ss(7, 7.8, t); armL = mixA({ x: 2.7, z: 0.7, el: 2.3 }, k, armL); armR = mixA({ x: 2.7, z: 0.7, el: 2.3 }, k, armR); lean = -0.12 * (1 - k); }
    let g; if ((g = gest(18.7, 19.0, 19.8, 20.3, { x: 0.7, z: 1.25, el: 0.25 }))) { armL = mixA(armL, g[0], g[1]); armR = mixA(armR, g[0], g[1]); }   // "this shade is mine" arms wide
    if ((g = gest(20.8, 21.1, 22.2, 22.7, { x: 2.0, z: 0.25, el: 0.6, wrist: 0.3 }))) armL = mixA(armL, g[0], g[1]);                                // raised hand: three dates
    if ((g = gest(27.7, 28.1, 28.6, 29.0, { x: 1.15, z: 0.05, el: 0.55 }))) { armL = mixA(armL, g[0], g[1]); armR = mixA(armR, g[0], g[1]); }      // catch
    const hold = ss(28.5, 29.0, t); armR = mixA(armR, hold, { x: 0.95, z: -0.05, el: 1.75 }); armL = mixA(armL, hold, { x: 0.85, z: -0.1, el: 1.8 });  // hugging dates
    lean += 0.0 - 0.1 * win(t, 29.6, 30.2, 31.2, 31.6);
    if (t > 31.4) yaw = lerp(0.95, 1.6, ss(31.4, 32.4, t));
  } else if (t < 81.0) {
    // jump up + run to the camel, stand there
    const run = pathAt([MA, [-0.5, 1.75], MC], 34.55, 35.9, t, (u) => ss(0, 1, u) * 0.3 + u * 0.7);
    x = run.x; z = run.z; sit = 1 - ss(34.25, 34.55, t); hop = run.moving ? Math.abs(Math.sin(run.dist * 2.6)) * 0.45 : win(t, 34.25, 34.4, 34.45, 34.6) * 0.5;
    yaw = t < 34.55 ? lerp(1.6, run.yaw, ss(34.3, 34.55, t)) : run.moving ? run.yaw : angL(run.yaw, 0.05, ss(35.8, 36.2, t)); walk = run.dist;
    stepA = run.moving ? Math.sin(run.dist * 5.2) * 0.7 : 0;
    armL = { x: 0.3, z: 0.25, el: 0.6 }; armR = { x: 0.45, z: 0.12, el: 1.0 };                                      // right hand keeps the dates
    if (run.moving) { armL = { x: 0.3 + Math.sin(run.dist * 5.2) * 0.8, z: 0.3, el: 1.0 }; }
    let g; if ((g = gest(36.0, 36.25, 37.2, 37.4, { x: 2.5, z: 0.35, el: 0.15 }))) armL = mixA(armL, g[0], g[1]);     // "that's new shade!" points up at the tree
    if ((g = gest(37.35, 37.55, 38.3, 38.8, { x: 1.6, z: 0.2, el: 0.8, wrist: 0.4 }))) armL = mixA(armL, g[0], g[1]);    // three more
    if ((g = gest(42.0, 42.25, 43.4, 44.0, { x: 1.15, z: 1.35, el: 0.05 }))) armL = mixA(armL, g[0], g[1]);            // "get out!" points away
    if ((g = gest(34.25, 34.4, 34.6, 34.8, { x: 2.6, z: 0.6, el: 0.4 }))) armL = mixA(armL, g[0], g[1]);                // "Hey!"
    lean = 0.12 * win(t, 34.2, 34.4, 44, 44.6) - 0.15 * win(t, 51.6, 51.75, 53.5, 54);
    if (t > 61.0 && t < 63.5) lean -= 0.12;
    if (t > 51.6) { const fz = ss(51.6, 51.8, t); armL = mixA(armL, fz, { x: 0.45, z: 0.45, el: 0.5 }); }
    // 66.36: walks out into the sun, sits holding the dates
    if (t > 66.2) { const w2 = pathAt([MC, [0.6, 1.4], MD], 66.4, 68.4, t); x = w2.x; z = w2.z; walk = w2.dist; stepA = w2.moving ? Math.sin(w2.dist * 6) * 0.5 : 0; yaw = w2.moving ? w2.yaw : angL(w2.yaw, 0.55, ss(68.3, 68.8, t));
      sit = ss(68.4, 68.9, t); hop = w2.moving ? Math.abs(Math.sin(w2.dist * 3)) * 0.08 : 0; lean = 0.08 + 0.1 * sit;
      const hk = ss(68.6, 69.2, t); armL = mixA({ x: 0.3, z: 0.2, el: 0.6 }, hk, { x: 0.9, z: -0.15, el: 1.25 }); armR = mixA({ x: 0.95, z: -0.05, el: 1.75 }, hk, { x: 0.9, z: -0.15, el: 1.25 }); }
  } else {
    // 81+: payoff. stands, walks to camel, offers dates, sits beside him in the shade
    const w3 = pathAt([MD, [1.2, 0.9], [2.25, 1.3]], 81.3, 82.4, t), w4 = pathAt([[2.25, 1.3], [1.6, 2.1], MF], 84.7, 85.7, t);
    if (t < 84.7) { x = w3.x; z = w3.z; walk = w3.dist; yaw = w3.moving ? w3.yaw : t < 81.3 ? 0.55 : angL(w3.yaw, 0.0, ss(82.3, 82.6, t)); stepA = w3.moving ? Math.sin(w3.dist * 6) * 0.5 : 0; sit = 1 - ss(81.0, 81.35, t); }
    else { x = w4.x; z = w4.z; walk = w4.dist; yaw = w4.moving ? w4.yaw : angL(w4.yaw, -0.75, ss(85.6, 86.1, t)); stepA = w4.moving ? Math.sin(w4.dist * 6) * 0.5 : 0; sit = ss(85.7, 86.2, t); }
    hop = (w3.moving || w4.moving) ? Math.abs(Math.sin(walk * 3)) * 0.1 : 0;
    const off = win(t, 82.4, 82.9, 83.5, 83.9);
    armL = { x: lerp(0.9, 1.3, off), z: -0.15 * (1 - off), el: lerp(1.25, 0.4, off) }; armR = { ...armL };
    if (t < 81.4) { armL = { x: 0.9, z: -0.15, el: 1.25 }; armR = { ...armL }; }
    const free = ss(83.6, 84.2, t); if (free > 0) { armL = { x: lerp(armL.x, 0.5, free), z: lerp(armL.z, 0.28, free), el: lerp(armL.el, 1.0, free) }; armR = { ...armL }; }
    lean = 0.05 * (1 - free) - 0.05 * ss(85.8, 86.4, t);
  }
  return { x, z, yaw, sit, hop, stepA, lean, armL, armR, walk };
}

// ------------------------------------------------------------------ camel state
function camel(t) {
  let x, z, yaw, lie = 0, walk = 0, walkK = 0, headLow = 0.2, headY = 0, headP = 0;
  if (t < 28.6) {
    const w = pathAt([KS, KA], 0, 12.6, t, (u) => (u < 0.9 ? u * 1.0 / 0.95 : 1 - (1 - u) * (1 - u) * 5) ); x = w.x; z = w.z; yaw = -Math.PI / 2; walk = w.dist / 1.7; walkK = 1 - ss(12.2, 12.7, t);
    headLow = lerp(0.3, 0.55, ss(12.6, 13.4, t)) - 0.25 * win(t, 22.9, 23.4, 25.6, 26.2);
    headY = 0.85 * win(t, 22.9, 23.4, 25.6, 26.2) + 0.95 * win(t, 27.0, 27.35, 27.75, 28.05) + 0.15 * win(t, 13, 13.5, 22.5, 23);   // looks at its bag, then pulls dates with its lips
    headLow += 0.2 * win(t, 27.0, 27.35, 27.75, 28.05);
  } else if (t < 31.4) {
    const w = pathAt([KA, KB], 28.6, 29.5, t); x = w.x; z = w.z; yaw = -Math.PI / 2 + 0.2 * ss(28.6, 29.5, t); walk = 7.4 + w.dist / 1.7; walkK = w.moving ? 1 : 0; lie = ss(29.35, 30.2, t); headLow = 0.35;
  } else if (t < 44.2) {
    const R = [KB, [-2.8, 4.7], [-1.8, 5.7], [0.2, 5.8], [2.0, 5.1], [2.6, 4.2], KC];
    const w = pathAt(R, 31.95, 34.25, t, (u) => ss(0, 1, u) * 0.5 + u * 0.5); x = w.x; z = w.z; walk = 9 + w.dist / 1.9; walkK = w.moving ? 1 : 0;
    yaw = t < 31.95 ? -Math.PI / 2 + 0.2 : w.moving ? w.yaw : Math.PI; if (t < 32.4 && t >= 31.95) yaw = angL(-Math.PI / 2 + 0.2, w.yaw, ss(31.95, 32.4, t));
    lie = 1 - ss(31.4, 31.95, t) + ss(34.2, 35.1, t); lie = clamp(lie, 0, 1); headLow = 0.35 + 0.15 * ss(36, 38, t);
    headY = 0.2 * ss(35, 36, t);
  } else {
    x = KC[0]; z = KC[1]; yaw = Math.PI;
    lie = 1 - ss(44.2, 45.9, t) + ss(63.6, 65.4, t); lie = clamp(lie, 0, 1);
    headLow = lerp(0.35, 0.05, ss(44.2, 45.6, t)); headLow = lerp(headLow, 0.88, ss(47.9, 49.0, t)); headLow = lerp(headLow, 0.15, ss(60.8, 61.4, t)); headLow = lerp(headLow, 0.4, ss(63.6, 65.4, t));
    headLow = lerp(headLow, 0.6, ss(82.3, 83.0, t)); headLow = lerp(headLow, 0.3, ss(84.0, 84.8, t));
    headP = -0.35 * win(t, 61.0, 61.4, 62.4, 63.0);
    headY = 0.15 * ss(45, 47, t) * (1 - ss(60.8, 61.4, t)) + 0.25 * win(t, 84.0, 84.4, 84.9, 85.4) - 0.15 * win(t, 84.9, 85.4, 87, 88);
    headY += -0.3 * ss(85.6, 86.4, t);
  }
  return { x, z, yaw, lie, walk, walkK, headLow, headY, headP };
}
// young camel (flashback 53.6-61)
function young(t) {
  // 53.6-57.0: walks in, drops seed.  58.0-60.95: three visits, older each time
  const vis = t > 53.5 && t < 61.0; let x = 1.15, z = 0.05, yaw = -Math.PI / 2, walk = 0, walkK = 0, headLow = 0.2, s = 0.66, headP = 0;
  if (t < 57.8) { const w = pathAt([[8, 0.05], [1.15, 0.05]], 53.5, 55.6, t, (u) => 1 - (1 - u) * (1 - u)); x = w.x; walk = w.dist / 1.2; walkK = w.moving ? 1 : 0; headLow = lerp(0.2, 0.75, ss(55.5, 56.1, t)); }
  else { const v = t < 58.9 ? 0 : t < 59.9 ? 1 : 2; s = [0.72, 0.84, 0.96][v]; x = [1.55, 1.95, 2.35][v]; headLow = 0.7; headP = 0.1; }
  return { vis, x, z, yaw, walk, walkK, headLow, s, headP };
}

// ================================================================== HUMAN LESSON (cafe)
const HW = new THREE.Group(); stage.world.add(HW);
const CAFE = buildWorld('cafe', HW, { seed: 4 });
const sam = makeCitizen(4101, { profession: 'programmer', sex: 'm', age: 29, look: { hair: 'curly', hairColor: 'black', skin: 'brown', outfit: 'casual', top: '#3a7ad8', beard: 'stubble', glasses: false } });
const rick = makeCitizen(5207, { profession: 'businessman', sex: 'm', age: 34, look: { hair: 'side', hairColor: 'blonde', skin: 'fair', outfit: 'jacket', top: '#f4f0e8', beard: false, glasses: false } });
const boss = makeCitizen(6313, { profession: 'businessman', sex: 'm', age: 56, look: { hair: 'short', hairColor: 'gray', skin: 'peach', outfit: 'suit', top: '#2a3348', bottom: '#5a5e6a', beard: 'full', glasses: true } });
for (const c of [sam, rick, boss]) HW.add(c.P.root);
const PAPER = (() => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 340; const x = cv.getContext('2d'); x.fillStyle = '#fbf8f0'; x.fillRect(0, 0, 256, 340);
  x.strokeStyle = '#2a4a8a'; x.lineWidth = 7; x.beginPath(); x.arc(128, 120, 58, 0.75 * Math.PI, 2.25 * Math.PI); x.stroke(); x.beginPath(); x.moveTo(88, 160); x.lineTo(98, 200); x.lineTo(158, 200); x.lineTo(168, 160); x.stroke();
  x.fillStyle = '#f0c030'; x.beginPath(); x.arc(128, 118, 48, 0, 7); x.fill(); x.fillStyle = '#2a4a8a'; x.fillRect(100, 210, 56, 10); x.fillRect(104, 226, 48, 10);
  x.strokeStyle = '#f0a020'; x.lineWidth = 6; for (let i = 0; i < 7; i++) { const a = Math.PI + i * Math.PI / 6; x.beginPath(); x.moveTo(128 + Math.cos(a) * 72, 118 + Math.sin(a) * 72); x.lineTo(128 + Math.cos(a) * 92, 118 + Math.sin(a) * 92); x.stroke(); }
  x.fillStyle = '#9aa0ac'; for (let i = 0; i < 4; i++) x.fillRect(40, 262 + i * 18, 176 - i * 30, 6);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.28), C.toon({ color: new THREE.Color('#ffffff'), map: tx, side: THREE.DoubleSide, unlit: 0.35 })); HW.add(m); return m; })();
const perfSam = new Performer(41, { energy: 1.2 }).beats([{ t: 0, emo: 'excited' }, { t: 73.4, emo: 'curious' }, { t: 75.4, emo: 'shock' }, { t: 76.4, emo: 'sad' }, { t: 78.1, emo: 'determined' }, { t: 79.6, emo: 'stern' }]);
const perfRick = new Performer(52, { energy: 1.3 }); perfRick.noCover = true; perfRick.beats([{ t: 0, emo: 'sneaky' }, { t: 73.4, emo: 'proud' }, { t: 76.9, emo: 'cheeky' }, { t: 79.3, emo: 'shock' }, { t: 80.2, emo: 'nervous' }]);
const perfBoss = new Performer(63, { energy: 1.0 }); perfBoss.noCover = true; perfSam.noCover = true; perfBoss.beats([{ t: 0, emo: 'neutral' }, { t: 73.8, emo: 'happy' }, { t: 77.0, emo: 'proud' }, { t: 79.4, emo: 'suspicious' }]);
function humans(t) {
  const A = t < 73.45;                                                                      // set-up A: Sam shows Rick his idea; set-up B: Rick presents it to the boss
  const sp = A ? { x: -0.55, z: 0.7, yaw: 1.25 } : (() => { const w = pathAt([[-0.9, 1.0], [0.4, 1.35], [1.25, 1.2]], 78.25, 79.55, t); return { x: w.x, z: w.z, yaw: w.moving ? w.yaw : t < 78.25 ? 1.0 : angL(w.yaw, 1.2, ss(79.5, 79.9, t)), walking: w.moving, dist: w.dist }; })();
  const rp = A ? { x: 0.6, z: 0.75, yaw: -1.3 } : { x: 2.05, z: 0.85, yaw: lerp(1.25, 0.2, ss(79.3, 79.8, t)) };
  const bp = { x: 3.2, z: 0.75, yaw: lerp(-1.3, -0.9, ss(79.3, 79.9, t)) };
  const put = (c, p) => { c.P.root.position.set(p.x, 0, p.z); c.P.root.rotation.y = p.yaw; };
  put(sam, sp); put(rick, rp); put(boss, bp);
  const head = (c) => c.P.headWorld();
  const fs = perfSam.at(t, { walking: !!sp.walking }), fr = perfRick.at(t, {}), fb = perfBoss.at(t, {});
  if (A) { fs.lookAt = { w: head(rick), k: 1 }; fr.lookAt = { w: PAPER.position.clone(), k: 0.9 }; } else { fs.lookAt = { w: t < 79.5 ? head(rick).lerp(PAPER.position, 0.5) : head(rick), k: 1 }; fr.lookAt = { w: t < 79.3 ? head(boss) : head(sam), k: 1 }; }
  fb.lookAt = { w: t < 79.4 ? (t < 75 ? PAPER.position.clone() : head(rick)) : head(sam), k: 1 };
  const talk = (a, b) => (t > a && t < b ? { open: 0.25 + 0.25 * Math.abs(Math.sin(t * 9.3)) * Math.abs(Math.sin(t * 3.1)), round: 0.1 } : null);
  if (A) { fs.viseme = talk(71.8, 73.3); fs.armL = { f: 52, o: 12, b: 62 }; fs.armR = { f: 30 + 20 * Math.sin(t * 3), o: 20, b: 70 }; }
  else { if (t < 78.2) { fs.armL = { f: 6, o: 8, b: 12 }; fs.armR = { f: 6, o: 8, b: 12 }; } }
  if (!A) { fr.viseme = talk(73.6, 75.3); fr.armL = { f: lerp(56, 20, ss(79.3, 79.8, t)), o: 14, b: 55 }; if (t > 79.6) fs.armR = { f: 55, o: 18, b: 10 };                // Sam points at the paper: it's mine
    if (t > 76.9 && t < 78.4) fb.armR = { f: 40, o: 30, b: 70 }; }
  const pose = (c, f, walking, dist) => { const P = { ...f, t }; if (walking) { P.walk = (dist || 0) / 1.3; P.walkK = 1; } c.P.update(P); };
  pose(sam, fs, sp.walking, sp.dist); pose(rick, fr); pose(boss, fb);
  // paper: in Sam's hand (A) then Rick's (B)
  const hold = A ? sam : rick, pal = hold.P.palmWorld('L');
  PAPER.position.copy(pal).add(V(0, 0.12, 0)); PAPER.lookAt(A ? head(rick) : head(boss)); PAPER.rotateX(-0.15);
}

// ================================================================== LOOKS
const DESERT = mkLook({ sun: SUN_A, lit: '#fff1d6', litK: 1.12, shade: '#a77f8e', ambSky: '#d8ecff', ambGnd: '#f4cc98', rim: '#ffe2b0', rimDir: [-0.4, 0.35, -0.8], fog: '#f6dcb4', fogR: [35, 190],
  sky: ['#3d8ae0', '#8cc4f0', '#fbe3b8', '#f0c890'], exposure: 1.04, contrast: 1.08, glow: 0.35, vig: 0.15 });
const FLASH = mkLook({ sun: sunFor(V(-1.2, 0, 2.4)), lit: '#ffd8a0', litK: 1.1, shade: '#9a6a6a', ambSky: '#ffe0c0', ambGnd: '#f0b880', rim: '#ffc880', fog: '#f8d0a0', fogR: [25, 140],
  sky: ['#e8a060', '#f4c890', '#ffe8c0', '#f0c890'], exposure: 1.05, contrast: 1.04, glow: 0.6, vig: 0.45, vigCol: '#5a2a10', desat: 0.25, lo: '#f8e0c0', hi: '#fff0d8' });
const sunAt = (t) => { const k = ss(29.9, 31.5, t); const a = V(...SUN_A), b = V(...SUN_B); return a.lerp(b, k).normalize().toArray(); };

// ================================================================== STORY STATE
let MODE = 'desert';
function setup(t) {
  MODE = t >= 71.7 && t < 81.0 ? 'cafe' : t >= 53.6 && t < 60.95 ? 'flash' : 'desert';
  DW.visible = MODE !== 'cafe'; HW.visible = MODE === 'cafe';
  if (MODE === 'cafe') { humans(t); return; }
  const fl = MODE === 'flash';
  PALM.visible = !fl; M.root.visible = !fl; K.root.visible = !fl; Y.root.visible = fl; SAP.visible = fl && t > 58.0; SEED.visible = fl && t > 55.9 && t < 58.4; WETSPOT.visible = fl && t > 58.3;
  DATES.forEach((d) => (d.visible = !fl));
  // --- monkey
  const m = monkey(t), pm = pM(t);
  M.root.position.set(m.x, T.at(m.x, m.z), m.z); M.root.rotation.y = m.yaw;
  M.update({ t, F: pm.F, talk: talkIn(MONK_SPEAK, t) * 0.9, sit: m.sit, hop: m.hop, stepA: m.stepA, lean: m.lean, armL: m.armL, armR: m.armR, slump: pm.slump, breath: pm.breath, headP: pm.headP, headY: pm.headY, ears: pm.ears, tail: pm.tail, tremble: pm.tremble });
  // --- camel
  const c = camel(t), pc = pK(t);
  K.root.position.set(c.x, T.at(c.x, c.z), c.z); K.root.rotation.y = c.yaw;
  K.update({ t, F: pc.F, talk: talkIn(CAMEL_SPEAK, t) * 0.9, walk: c.walk, walkK: c.walkK, lie: c.lie, headLow: c.headLow, headY: c.headY + pc.headY * 0.6, headP: c.headP + pc.headP * 0.5, breath: pc.breath, ears: pc.ears, tail: pc.tail });
  // --- dates: bag -> camel lips -> monkey's hands -> ground before the camel
  const bagOn = t < 27.55; K.dates.forEach((d) => (d.visible = bagOn));
  const lips = K.mouthWorld(), hR = M.handWorld(-1), hL = M.handWorld(1), mid = hR.clone().lerp(hL, 0.5), ground = V(2.38, 0.03, 1.95);
  DATES.forEach((d, i) => {
    const o = V((i - 1) * 0.04, (i % 2) * 0.02, 0.02);
    let p;
    if (t < 27.55) { d.visible = false; return; }
    if (t < 28.25) p = lips.clone().add(V((i - 1) * 0.03, -0.02, 0));
    else if (t < 28.75) { const k = ss(28.25, 28.75, t); p = lips.clone().lerp(mid, k).add(V(0, Math.sin(k * Math.PI) * 0.12, 0)).add(o.clone().multiplyScalar(k)); }
    else if (t < 34.0 || (t > 68.6 && t < 82.9)) p = (t < 34 ? hR.clone().lerp(hL, 0.5 * (1 - ss(33.6, 34.0, t))) : mid).add(o);
    else if (t < 82.9) p = hR.clone().add(o.clone().multiplyScalar(0.6));
    else { const k = ss(82.9, 83.5, t); p = mid.clone().add(o).lerp(ground.clone().add(V((i - 1) * 0.06, 0, (i % 2) * 0.04)), k); }
    d.position.copy(p); d.rotation.set(i, i * 2, 0);
  });
  // --- flashback: young camel, seed, water, growing palm
  if (fl) {
    const y = young(t), py = pY(t);
    Y.root.position.set(y.x, 0, y.z); Y.root.rotation.y = y.yaw; Y.root.scale.setScalar(y.s / 1.0 * 0.66 / 0.66);
    Y.root.scale.setScalar(y.s);
    Y.update({ t, F: py.F, walk: y.walk, walkK: y.walkK, headLow: y.headLow, headP: y.headP + py.headP * 0.5, breath: py.breath, ears: py.ears, tail: py.tail, talk: 0 });
    const mw = Y.mouthWorld();
    if (t > 55.9) { const k = ss(56.0, 56.45, t); SEED.position.copy(mw.clone().lerp(V(0.0, 0.03, 0.05), k * k)); } else SEED.position.copy(mw);
    const watering = t > 58.1 && t < 60.9; DROPS.forEach((d, i) => { d.visible = watering; if (!watering) return; const ph = ((t * 1.6 + i / DROPS.length) % 1); d.position.copy(mw.clone().lerp(V(0.05 * Math.sin(i), 0.02, 0.05), ph)); });
    const v = t < 58.9 ? 0 : t < 59.9 ? 1 : 2, grow = [0.06 + 0.04 * ss(58.1, 58.8, t), 0.24 + 0.05 * ss(58.9, 59.8, t), 0.48 + 0.06 * ss(59.9, 60.9, t)][v];
    SAP.scale.setScalar(grow);
  } else DROPS.forEach((d) => (d.visible = false));
}

// ================================================================== CAMERA
const P3 = (a) => (typeof a === 'function' ? a : () => V(...a));
const mFace = () => M.faceWorld(), kFace = () => K.faceWorld(), mBody = () => M.bodyWorld(), kBody = () => K.bodyWorld();
const SHOTS = [];
const shot = (t0, t1, o) => SHOTS.push({ t0, t1, ...o });
const along = (a, b) => (t, u) => V(...a).lerp(V(...b), u);
// follow cams: offset from a target
const off = (tgt, d) => () => tgt().add(V(...d));
// --- desert, part 1
shot(0, 3.76, { pos: along([5, 9, 22], [1.8, 2.2, 10.5]), look: along([0.3, 4.2, 0], [-0.6, 3.0, 0.8]), fov: [44, 44], ease: 'out' });
shot(3.76, 7.0, { pos: along([-1.1, 1.35, 6.2], [-1.9, 0.95, 4.1]), look: () => mFace().add(V(0, -0.05, 0)), fov: [36, 32] });
shot(7.0, 10.6, { pos: () => kBody().add(V(-1.2, 0.2, 6.8)), look: () => kBody().add(V(-0.5, 0.25, 0)), fov: [40, 40] });
shot(10.6, 12.8, { pos: () => kFace().add(V(-1.2, -0.1, 1.5)), look: kFace, fov: [34, 30] });
shot(12.8, 17.0, { pos: () => mFace().add(V(-0.75, 0.25, -0.95)), look: () => kFace().lerp(mFace(), 0.15), fov: [40, 38] });
shot(17.0, 22.9, { pos: () => mFace().add(V(0.75, 0.15, 0.85)), look: () => mFace().add(V(0, -0.06, 0)), fov: [34, 30] });
shot(22.9, 25.8, { pos: () => K.bag.localToWorld(V(0, 0, 0)).add(V(0.4, 0.5, 2.1)), look: () => K.bag.localToWorld(V(0, 0, 0)).lerp(kFace(), 0.45), fov: [38, 36] });
shot(25.8, 27.3, { pos: () => kFace().add(V(-1.0, 0.15, 1.15)), look: kFace, fov: [32, 29] });
shot(27.3, 29.4, { pos: along([-1.0, 1.3, 7.2], [-1.3, 1.2, 6.6]), look: along([-1.4, 1.1, 2.9], [-1.8, 0.8, 2.8]), fov: [40, 40] });
shot(29.4, 31.7, { pos: along([0.6, 8.5, 13.5], [0.2, 8.0, 12.8]), look: along([-0.2, 0.0, 2.6], [0.0, 0.0, 2.8]), fov: [44, 44] });
shot(31.7, 34.28, { pos: along([-1.0, 2.0, 12.0], [1.2, 2.0, 11.5]), look: () => kBody().add(V(0, -0.2, 0)), fov: [40, 40] });
shot(34.28, 36.0, { pos: () => mBody().add(V(-0.4, 0.35, 2.4)), look: () => mBody().add(V(0, 0.1, 0)), fov: [44, 44] });
shot(36.0, 38.9, { pos: [3.25, 1.15, 2.75], look: () => mFace().add(V(0, -0.12, 0)), fov: [40, 36] });
shot(38.9, 41.9, { pos: [1.2, 1.3, 0.0], look: () => kFace(), fov: [34, 31] });
shot(41.9, 44.2, { pos: along([1.7, 0.45, 2.3], [1.85, 0.5, 2.1]), look: () => mFace().add(V(0, -0.15, 0)), fov: [40, 38] });
shot(44.2, 46.0, { pos: along([6.2, 0.9, 1.2], [5.9, 1.0, 1.3]), look: along([2.3, 1.2, 1.8], [2.3, 1.6, 1.9]), fov: [44, 44] });
shot(46.0, 47.9, { pos: () => kFace().add(V(0.9, -0.15, -1.4)), look: kFace, fov: [32, 30] });
shot(47.9, 51.6, { pos: () => mFace().add(V(-0.8, 0.12, -0.8)), look: () => kFace().lerp(mFace(), 0.2), fov: [40, 38] });
shot(51.6, 53.6, { pos: (t, u) => mFace().add(M.faceDir().multiplyScalar(lerp(0.95, 0.42, u))).add(V(0, 0.02, 0)), look: mFace, fov: [34, 30], ease: 'out' });
// --- flashback
shot(53.6, 55.7, { pos: along([1.6, 1.5, 6.4], [1.2, 1.3, 5.4]), look: () => Y.root.position.clone().add(V(-0.3, 0.6, 0)), fov: [40, 40] });
shot(55.7, 58.0, { pos: along([0.9, 0.35, 1.7], [0.75, 0.3, 1.5]), look: along([0.15, 0.35, 0.0], [0.05, 0.15, 0.0]), fov: [40, 38] });
shot(58.0, 60.95, { pos: along([2.6, 1.2, 4.4], [2.9, 2.0, 5.6]), look: along([0.5, 0.6, 0.2], [0.5, 1.4, 0.2]), fov: [40, 42] });
// --- reveal + consequence
shot(60.95, 63.5, { pos: (t, u) => kFace().add(V(lerp(0.65, 0.75, u), -1.1, lerp(-0.9, -1.05, u))), look: (t, u) => kFace().add(V(0.15, lerp(-0.05, 0.15, u), -0.1)), fov: [50, 52] });
shot(63.5, 66.3, { pos: along([-1.4, 1.7, 9.0], [-1.0, 1.6, 8.4]), look: [1.4, 0.7, 2.6], fov: [40, 40] });
shot(66.3, 68.6, { pos: along([-2.6, 1.3, 6.4], [-3.0, 1.1, 6.0]), look: () => mBody().add(V(0, 0.1, 0)), fov: [42, 42] });
shot(68.6, 71.7, { pos: (t, u) => mFace().add(V(Math.sin(0.55), 0, Math.cos(0.55)).multiplyScalar(lerp(1.4, 0.85, u))).add(V(0, 0.08, 0)), look: () => mFace().add(V(0, -0.16, 0)), fov: [36, 34] });
// --- human lesson (cafe coordinates)
shot(71.7, 73.45, { pos: along([0.05, 1.6, 5.6], [0.05, 1.55, 5.1]), look: [0.05, 1.3, 0.7], fov: [38, 38] });
shot(73.45, 75.5, { pos: along([2.6, 1.6, 5.4], [2.6, 1.55, 4.9]), look: [2.62, 1.35, 0.8], fov: [38, 38] });
shot(75.5, 77.05, { pos: () => sam.P.headWorld().add(V(1.05, 0.02, 0.75)), look: () => sam.P.headWorld().add(V(0, -0.03, 0)), fov: [30, 28] });
shot(77.05, 78.2, { pos: (t, u) => rick.P.headWorld().add(V(lerp(1.0, 0.9, u), 0.02, lerp(1.35, 1.2, u))), look: () => rick.P.headWorld().lerp(boss.P.headWorld(), 0.12).add(V(0, -0.14, 0)), fov: [38, 38] });
shot(78.2, 79.55, { pos: [1.6, 1.7, 6.6], look: [1.6, 1.25, 0.9], fov: [46, 46] });
shot(79.55, 81.0, { pos: () => rick.P.headWorld().add(V(-0.25, 0.0, 1.15)), look: () => rick.P.headWorld().add(V(0, -0.04, 0)), fov: [30, 30] });
// --- payoff
shot(81.0, 82.4, { pos: along([3.4, 1.1, -0.4], [3.6, 1.0, -0.2]), look: () => mBody().add(V(0.2, 0.05, 0)), fov: [42, 42] });
shot(82.4, 83.7, { pos: [3.35, 1.45, 2.4], look: () => mFace().lerp(K.mouthWorld(), 0.35).add(V(0, -0.1, 0)), fov: [40, 38] });
shot(83.7, 84.9, { pos: () => kFace().add(V(0.75, 0.1, -1.0)), look: kFace, fov: [33, 31] });
shot(84.9, 87.2, { pos: along([-2.8, 1.0, 1.9], [-5.0, 4.6, 5.0]), look: along([1.7, 0.75, 2.8], [1.0, 3.2, 1.8]), fov: [40, 46], ease: 'inOut' });

const EASES = { lin: (u) => u, out: (u) => 1 - (1 - u) * (1 - u), inOut: (u) => u * u * (3 - 2 * u) };
function camAt(t) {
  const s = SHOTS.find((q) => t >= q.t0 && t < q.t1) || SHOTS[SHOTS.length - 1];
  const u = (EASES[s.ease || 'inOut'])(clamp((t - s.t0) / (s.t1 - s.t0), 0, 1));
  const ev = (x) => (typeof x === 'function' ? x(t, u) : V(...x));
  const pos = ev(s.pos), look = ev(s.look), fov = lerp(s.fov[0], s.fov[1], u);
  const sh = 0.012 * (s.shake ?? 1); pos.add(V(noise(t, 1), noise(t, 2), noise(t, 3)).multiplyScalar(sh)); look.add(V(noise(t, 4), noise(t, 5), noise(t, 6)).multiplyScalar(sh * 0.6));
  if (MODE !== 'cafe') { const gy = T.at(pos.x, pos.z) + 0.15; if (pos.y < gy) pos.y = gy; }
  return { pos, look, fov, t0: s.t0 };
}

window.dbg = (f) => { const t = f / FPS; setup(t); const c = camAt(t); return { mode: MODE, cam: c.pos.toArray().map((v) => +v.toFixed(2)), m: M.root.position.toArray().map((v) => +v.toFixed(2)), k: K.root.position.toArray().map((v) => +v.toFixed(2)) }; };
window.renderFrame = function (f) {
  const t = f / FPS; setup(t); const cam = camAt(t);
  if (MODE === 'cafe') applyLook(CAFE.look, { shadowCenter: [1.2, 1, 0.8], shadowSize: 9 });
  else if (MODE === 'flash') applyLook(FLASH, { shadowCenter: [0.6, 1, 0.6], shadowSize: 10 });
  else { DESERT.sun = sunAt(t); const wide = t < 3.76 || (t > 29.4 && t < 34.3); applyLook(DESERT, { shadowCenter: [0.2, 1, 2.6], shadowSize: wide ? 22 : 14 }); }
  C.setCam({ pos: cam.pos.toArray(), look: cam.look.toArray(), fov: cam.fov, near: 0.03, far: 600 });
  const dist = cam.pos.distanceTo(cam.look);
  dofU.uFocus.value = dist; dofU.uAper.value = (dist < 2.5 ? 3.2 : 1.6) * PX; dofU.uMaxC.value = 12 * PX; dofU.uTime.value = f * 0.37;
  // white flash in/out of the memory, gentle fade at the very end
  const flash = Math.max(win(t, 53.35, 53.6, 53.6, 53.95), win(t, 60.7, 60.95, 60.95, 61.3));
  dofU.uFlash.value = flash * 0.9; dofU.uFade.value = ss(86.6, 87.14, t) * 0.0;
  C.drawFrame(); return MODE;
};
window.ready = true;
