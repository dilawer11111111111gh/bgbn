// animals.js v8 : procedural toon animals that really ACT. makeElephant (baby elephant: legs walk, ears flap/droop, trunk reaches any world point, blink, smile/frown, hops),
// makeParrot (flapping macaw), makeButterflies (flock). All meshes are toon-shaded so they match the rest of the world.
//   const E = makeElephant(); W.add(E.root);   place(E, path, t, env)  // sets E.root pos/yaw, returns pose.walk
//   E.update({t, walk, walkK, gait, sad, happy, earFlap, hop, trunkTarget:Vector3|null, reach:0..1, raise:0..1, lookAt:Vector3|null, lookK:0..1})
//   E.tipWorld  (Vector3, trunk tip after update)   E.mouthWorld()   E.headWorld()   E.faceWorld()   E.faceDir()
import * as THREE from 'three';
import * as C from './core.js';
import { loft } from './nature.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const mc = new Map(); const tm = (hex, o = {}) => { const k = hex + JSON.stringify(o); let m = mc.get(k); if (!m) { m = C.toon({ color: new THREE.Color(hex), ...o }); mc.set(k, m); } return m; };
const ell = (rx, ry, rz, mat, seg = 18) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, seg, Math.max(8, (seg * 0.7) | 0)), mat); m.scale.set(rx, ry, rz); return m; };
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const u = cl((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
export function makeElephant(o = {}) {
  const skin = o.skin || '#8fa9d6', belly = o.belly || '#bccfea', pink = o.pink || '#ff9fb8', dark = '#2a1b2c';
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const torso = ell(0.47, 0.43, 0.7, tm(skin)); torso.position.set(0, 0.64, -0.06); body.add(torso);
  const bel = ell(0.41, 0.3, 0.55, tm(belly)); bel.position.set(0, 0.5, 0.0); body.add(bel);
  const head = new THREE.Group(); head.position.set(0, 0.84, 0.5); body.add(head);
  head.add(ell(0.36, 0.34, 0.36, tm(skin)));
  const brow = ell(0.24, 0.17, 0.2, tm(skin)); brow.position.set(0, 0.2, 0.08); head.add(brow);
  const ears = [], lids = [], brows = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * 0.25, 0.1, -0.04); head.add(piv);
    const ear = ell(0.27, 0.33, 0.045, tm(skin)); ear.position.set(s * 0.22, -0.02, 0); piv.add(ear);
    const inn = ell(0.18, 0.23, 0.02, tm(pink, { noInk: 1 })); inn.position.set(s * 0.23, -0.03, 0.04); piv.add(inn); ears.push({ piv, s });
    const ey = new THREE.Group(); ey.position.set(s * 0.17, 0.09, 0.3); head.add(ey);
    const wh = ell(0.085, 0.1, 0.045, tm('#ffffff', { noInk: 1 })); ey.add(wh);
    const pu = ell(0.05, 0.062, 0.03, tm(dark, { noInk: 1 })); pu.position.set(0, -0.005, 0.03); ey.add(pu);
    const hl = ell(0.018, 0.02, 0.01, tm('#ffffff', { noInk: 1 })); hl.position.set(0.012 * s, 0.022, 0.052); ey.add(hl);
    const lid = ell(0.092, 0.108, 0.05, tm(skin)); lid.position.set(0, 0.0, 0.012); lid.scale.y = 0.001; ey.add(lid); lids.push(lid);
    const br = ell(0.085, 0.022, 0.03, tm('#6f88b8', { noInk: 1 })); br.position.set(s * 0.17, 0.21, 0.31); head.add(br); brows.push({ br, s });
    const ch = ell(0.055, 0.035, 0.012, tm(pink, { noInk: 1 })); ch.position.set(s * 0.26, -0.06, 0.24); ch.rotation.y = s * 0.7; head.add(ch);
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.011, 6, 14, Math.PI), tm(dark, { noInk: 1 })); mouth.position.set(0, -0.2, 0.27); head.add(mouth);
  const trunkMat = tm(skin), trunk = new THREE.Mesh(new THREE.BufferGeometry(), trunkMat); trunk.frustumCulled = false; head.add(trunk);
  const tip = ell(0.056, 0.05, 0.056, tm('#a9bfe4')); head.add(tip);
  const legs = [], HIP = [[-0.25, 0.32], [0.25, 0.32], [-0.25, -0.4], [0.25, -0.4]];
  for (const [x, z] of HIP) { const g = new THREE.Group(); g.position.set(x, 0.46, z); body.add(g);
    const up = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.105, 0.44, 12), tm(skin)); up.position.y = -0.22; g.add(up);
    const ft = ell(0.135, 0.065, 0.16, tm('#7d98c6')); ft.position.set(0, -0.44, 0.03); g.add(ft);
    for (let k = -1; k <= 1; k++) { const n = ell(0.03, 0.025, 0.02, tm('#fff1dc', { noInk: 1 })); n.position.set(k * 0.06, -0.45, 0.18); g.add(n); }
    legs.push(g); }
  const tailG = new THREE.Group(); tailG.position.set(0, 0.7, -0.72); body.add(tailG);
  const tl = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.012, 0.36, 6), tm(skin)); tl.position.y = -0.18; tailG.add(tl);
  const tf = ell(0.045, 0.06, 0.045, tm('#5a6f9a')); tf.position.y = -0.38; tailG.add(tf);
  const lookT = { yaw: 0, pitch: 0 };
  const REST = V(0, -0.5, 0.62), UP = V(0, 0.46, 0.55), P0 = V(0, -0.04, 0.32);
  const out = { root, tipWorld: V(), head, headWorld: () => head.localToWorld(V()), faceWorld: () => head.localToWorld(V(0, 0.02, 0.36)), faceDir: () => V(0, 0, 1).transformDirection(head.matrixWorld), mouthWorld: () => head.localToWorld(V(0, -0.14, 0.34)), bodyWorld: () => root.localToWorld(V(0, 0.65, 0)) };
  out.update = (s) => {
    const t = s.t || 0, walk = s.walk, wk = s.walkK ?? (walk == null ? 0 : 1), gait = s.gait ?? 1, sad = s.sad || 0, hap = s.happy || 0;
    root.updateWorldMatrix(true, true);
    const off = [0, 0.5, 0.5, 0]; legs.forEach((g, i) => { const ph = (walk || 0) * Math.PI * 2 + off[i] * Math.PI * 2; g.rotation.x = wk * 0.5 * Math.min(1.3, gait) * Math.sin(ph); g.position.y = 0.46 + wk * 0.04 * Math.max(0, Math.cos(ph)); });
    const hop = s.hop || 0; body.position.y = wk * 0.03 * Math.abs(Math.sin((walk || 0) * Math.PI * 2)) + hop * 0.17; body.rotation.z = wk * 0.025 * Math.sin((walk || 0) * Math.PI * 2); body.rotation.x = -hop * 0.12;
    torso.scale.y = 0.43 * (1 + 0.012 * Math.sin(t * 2.2)); legs.forEach((g, i) => { if (hop > 0.01) g.rotation.x += (i < 2 ? -1 : 1) * hop * 0.35; });
    // eyes / mood
    const bl = Math.max(0, 1 - Math.abs(((t * 0.41 + 0.7) % 3.3) - 0.1) / 0.09); const lidK = Math.max(bl, sad * 0.3 * (0.5 + 0.5 * Math.sin(t * 0.9)), hap * 0.0); lids.forEach((l) => { l.scale.y = 0.001 + 0.108 * lidK; });
    brows.forEach(({ br, s: sd }) => { br.rotation.z = sd * (sad * 0.55 - hap * 0.2); br.position.y = 0.21 + hap * 0.03 - sad * 0.01; });
    mouth.rotation.z = Math.PI * cl(0.15 + hap * 0.95 - sad * 0.15, 0, 1); mouth.position.y = -0.2 + 0.03 * hap; mouth.scale.setScalar(0.7 + 0.6 * hap);
    // ears: droop when sad, flap when happy
    const fl = s.earFlap ?? 0.12; ears.forEach(({ piv, s: sd }, i) => { piv.rotation.y = sd * (-0.25 + fl * Math.sin(t * 9 + i * 0.4)); piv.rotation.z = sd * (-sad * 0.85 + 0.12 * Math.sin(t * 1.3)); });
    // head: nod + look
    let ty = 0, tp = 0; if (s.lookAt && (s.lookK ?? 1) > 0) { const l = root.worldToLocal(s.lookAt.clone()).sub(V(0, 0.84, 0.5)); ty = cl(Math.atan2(l.x, l.z), -0.8, 0.8) * (s.lookK ?? 1); tp = cl(-Math.atan2(l.y, Math.hypot(l.x, l.z)), -0.5, 0.5) * (s.lookK ?? 1); }
    head.rotation.set(tp + sad * 0.28 - hap * 0.08 + 0.04 * Math.sin(t * 1.1), ty, 0.03 * Math.sin(t * 0.8)); head.updateWorldMatrix(true, true);
    tailG.rotation.set(0.15, 0, 0.45 * Math.sin(t * 3.1) * (0.4 + hap)); 
    // trunk
    const reach = cl(s.reach || 0, 0, 1), raise = cl(s.raise || 0, 0, 1); const rest = REST.clone().lerp(UP, raise); rest.y -= sad * 0.12; rest.x += 0.05 * Math.sin(t * 1.7);
    let tipL = rest.clone(); if (s.trunkTarget && reach > 0) { const tg = head.worldToLocal(s.trunkTarget.clone()); const d = tg.clone().sub(P0); const L = d.length(), mx = 0.92; if (L > mx) tg.copy(P0).addScaledVector(d, mx / L); tipL.lerp(tg, reach); }
    const dir = tipL.clone().sub(P0).normalize(); const P1 = P0.clone().add(V(0, -0.1 + 0.05 * raise, 0.26)), P2 = tipL.clone().addScaledVector(dir, -0.28).add(V(0, -0.16 * (1 - raise) * (1 - reach) + 0.12 * raise, 0));
    const pts = [], rad = []; const N = 14; for (let i = 0; i < N; i++) { const u = i / (N - 1), a = (1 - u) ** 3, b = 3 * (1 - u) ** 2 * u, c = 3 * (1 - u) * u * u, d3 = u ** 3; const p = V(a * P0.x + b * P1.x + c * P2.x + d3 * tipL.x, a * P0.y + b * P1.y + c * P2.y + d3 * tipL.y, a * P0.z + b * P1.z + c * P2.z + d3 * tipL.z); p.x += Math.sin(t * 2.3 + u * 4) * 0.022 * u * (1 - 0.7 * reach); p.y += Math.sin(t * 1.9 + u * 3) * 0.012 * u; pts.push(p); rad.push(0.125 * (1 - u) + 0.05 * u + (i === 0 ? 0.02 : 0)); }
    trunk.geometry.dispose(); trunk.geometry = loft(pts, rad, 10); tip.position.copy(pts[N - 1]); out.tipWorld = head.localToWorld(pts[N - 1].clone()); head.updateWorldMatrix(true, true);
  };
  return out;
}
export function makeParrot(o = {}) {
  const A = o.body || '#ee3b33', B = o.wing || '#2d6df0', Y = o.accent || '#ffd23a', root = new THREE.Group(), g = new THREE.Group(); root.add(g);
  g.add(ell(0.085, 0.095, 0.2, tm(A)));
  const hd = ell(0.07, 0.07, 0.075, tm(A)); hd.position.set(0, 0.07, 0.17); g.add(hd);
  const bk = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 8), tm('#ffefd0')); bk.rotation.x = Math.PI / 2 + 0.3; bk.position.set(0, 0.055, 0.25); g.add(bk);
  for (const s of [-1, 1]) { const e = ell(0.018, 0.02, 0.01, tm('#ffffff', { noInk: 1 })); e.position.set(s * 0.05, 0.085, 0.2); g.add(e); const p = ell(0.01, 0.012, 0.01, tm('#1b1020', { noInk: 1 })); p.position.set(s * 0.055, 0.085, 0.208); g.add(p); }
  const wings = []; for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(s * 0.07, 0.04, 0.02); g.add(piv); const w1 = ell(0.24, 0.012, 0.12, tm(B)); w1.position.x = s * 0.2; piv.add(w1); const w2 = ell(0.15, 0.014, 0.06, tm(Y, { noInk: 0.5 })); w2.position.set(s * 0.17, 0.004, -0.03); piv.add(w2); wings.push({ piv, s }); }
  [[A, 0], [B, -0.05], [Y, 0.05]].forEach(([c, x]) => { const f = ell(0.022, 0.012, 0.22, tm(c)); f.position.set(x, -0.03, -0.3); f.rotation.x = 0.1; g.add(f); });
  root.userData.update = (t, k = 1) => { const f = Math.sin(t * 15) * 0.85 * k; wings.forEach(({ piv, s }) => { piv.rotation.z = s * f; }); g.position.y = 0.025 * Math.sin(t * 15); };
  return { root, update: root.userData.update };
}
export function makeButterflies(n = 10, o = {}) {
  const grp = new THREE.Group(), cols = o.colors || ['#ffd23f', '#ff6fa5', '#7ad8ff', '#ffffff', '#ff9a3d', '#b48bff'], list = [], c0 = o.center || [0, 1, 0], R = o.radius || 6;
  for (let i = 0; i < n; i++) { const b = new THREE.Group(), col = cols[i % cols.length]; b.add(ell(0.012, 0.012, 0.05, tm('#3a2a30', { noInk: 1 }))); const ws = [];
    for (const s of [-1, 1]) { const piv = new THREE.Group(); b.add(piv); const w = ell(0.085, 0.004, 0.06, tm(col, { noInk: 1, unlit: 0.25, side: THREE.DoubleSide })); w.position.x = s * 0.08; piv.add(w); const sp = ell(0.03, 0.005, 0.022, tm('#ffffff', { noInk: 1 })); sp.position.set(s * 0.1, 0.004, 0.01); piv.add(sp); ws.push({ piv, s }); }
    grp.add(b); list.push({ b, ws, a: Math.sin(i * 12.9) * 6, ph: i * 1.7, r: R * (0.35 + 0.65 * ((i * 0.37) % 1)), sp: 0.25 + 0.2 * ((i * 0.61) % 1) }); }
  const pos = (it, t) => V(c0[0] + Math.cos(t * it.sp + it.a) * it.r, c0[1] + 0.5 + 0.35 * Math.sin(t * 0.9 + it.ph) + 0.3 * Math.sin(t * 0.37 + it.a), c0[2] + Math.sin(t * it.sp * 0.8 + it.a * 1.3) * it.r * 0.8);
  return { root: grp, update: (t) => { for (const it of list) { const p = pos(it, t), q = pos(it, t + 0.1); it.b.position.copy(p); it.b.rotation.y = Math.atan2(q.x - p.x, q.z - p.z); const f = Math.sin(t * 17 + it.ph) * 0.95; it.ws.forEach(({ piv, s }) => { piv.rotation.z = s * f; }); } } };
}
