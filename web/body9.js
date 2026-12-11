// body9.js : HUMAN ANATOMY for Person.  upgradeBody(P, b) replaces the tube torso/limbs with lofted, shaped geometry (shoulders, chest, waist, hips, bust, belly, muscle bulges, calf, neck)
// WITHOUT changing the IK segment lengths (arm 0.29/0.27, leg 0.44/0.44), so every pose/gesture/QA still works.
//   b = { sex:'m'|'f', build:'avg'|'slim'|'athletic'|'stocky'|'heavy'|'elder'|'kid', shoulder, chest, waist, hip, bust, belly, muscle, neck, arm, leg }   (numbers override the preset; ~1 = normal)
import * as THREE from 'three';
export const BUILDS = {
  //            shoulder chest waist hip  bust belly muscle neck arm   leg
  avg:      { shoulder: 1.00, chest: 1.00, waist: 1.00, hip: 1.00, bust: 0, belly: 0.00, muscle: 0.35, neck: 1.00, arm: 1.00, leg: 1.00 },
  slim:     { shoulder: 0.92, chest: 0.88, waist: 0.86, hip: 0.92, bust: 0, belly: 0.00, muscle: 0.10, neck: 0.90, arm: 0.84, leg: 0.88 },
  athletic: { shoulder: 1.10, chest: 1.10, waist: 0.92, hip: 0.98, bust: 0, belly: 0.00, muscle: 0.85, neck: 1.10, arm: 1.12, leg: 1.08 },
  stocky:   { shoulder: 1.08, chest: 1.12, waist: 1.14, hip: 1.08, bust: 0, belly: 0.25, muscle: 0.6,  neck: 1.18, arm: 1.12, leg: 1.1 },
  heavy:    { shoulder: 1.05, chest: 1.14, waist: 1.34, hip: 1.2,  bust: 0, belly: 0.75, muscle: 0.15, neck: 1.2,  arm: 1.2,  leg: 1.2 },
  elder:    { shoulder: 0.94, chest: 0.94, waist: 1.04, hip: 0.98, bust: 0, belly: 0.30, muscle: 0.05, neck: 0.92, arm: 0.88, leg: 0.88 },
  kid:      { shoulder: 0.86, chest: 0.92, waist: 1.08, hip: 0.96, bust: 0, belly: 0.20, muscle: 0.00, neck: 0.85, arm: 0.86, leg: 0.84 },
};
const SEX = { m: { sh: 0.196, ch: 0.185, wa: 0.150, hi: 0.160, bust: 0, neck: 0.082, shLS: 1.00, hipK: 1.0 }, f: { sh: 0.168, ch: 0.158, wa: 0.126, hi: 0.176, bust: 1, neck: 0.064, shLS: 0.86, hipK: 1.08 } };
const gcache = new Map();
// ---- torso: rings (y, half-width, front depth, back depth, superellipse exponent), lofted into one smooth closed surface ----
export const loftGeo = (rings, N = 36, zdiv = 0.68) => loft(rings, N, zdiv);
function loft(rings, N = 36, zdiv = 0.68) {
  const pos = [], idx = [];
  for (const r of rings) for (let j = 0; j < N; j++) { const a = (j / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 2 / (r.e || 2.4); const x = r.hw * Math.sign(c) * Math.pow(Math.abs(c), e), z = (s >= 0 ? r.f : r.b) * Math.sign(s) * Math.pow(Math.abs(s), e) / zdiv; pos.push(x, r.y, z + (r.cz || 0) / zdiv); }
  const R = rings.length; for (let i = 0; i < R - 1; i++) for (let j = 0; j < N; j++) { const a = i * N + j, b = i * N + (j + 1) % N, c = (i + 1) * N + j, d = (i + 1) * N + (j + 1) % N; idx.push(a, c, b, b, c, d); }
  const bc = pos.length / 3; pos.push(0, rings[0].y - 0.004, 0); const tc = bc + 1; pos.push(0, rings[R - 1].y + 0.004, 0);
  for (let j = 0; j < N; j++) { idx.push(bc, j, (j + 1) % N); idx.push(tc, (R - 1) * N + (j + 1) % N, (R - 1) * N + j); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function torsoRings(P) {
  const k = P.b9, S = SEX[k.sex], bl = k.belly;
  const sh = S.sh * k.shoulder, ch = S.ch * k.chest, wa = S.wa * k.waist, hi = S.hi * k.hip, M = k.muscle, f = k.sex === 'f';
  const depthC = 0.106 * (0.9 + 0.2 * k.chest), depthB = 0.098;
  return [
    { y: -0.06, hw: hi * 0.93, f: 0.095, b: 0.100, e: 2.2 },
    { y: 0.00,  hw: hi * 1.00, f: 0.100 + 0.2 * bl * 0.1, b: 0.112 * (f ? 1.1 : 1), e: 2.3, cz: -0.003 },
    { y: 0.10,  hw: (hi + wa) / 2 * 1.03, f: 0.102 + bl * 0.05, b: 0.100, e: 2.3 },
    { y: 0.20,  hw: wa, f: 0.098 + bl * 0.085, b: 0.090, e: 2.25 },
    { y: 0.30,  hw: (wa + ch) / 2 * 1.02, f: 0.100 + bl * 0.06 + (f ? 0.004 : 0), b: 0.092, e: 2.3 },
    { y: 0.40,  hw: ch * 0.98, f: depthC * (f ? 0.98 : 1.0) + bl * 0.02, b: depthB, e: 2.35 + 0.15 * M },
    { y: 0.47,  hw: ch * 1.04 + 0.01 * M, f: depthC * 0.96, b: depthB * 1.0, e: 2.45 + 0.3 * M },
    { y: 0.53,  hw: sh * 1.04, f: depthC * 0.84, b: depthB * 0.95, e: 2.6 + 0.35 * M },
    { y: 0.575, hw: sh * 1.0, f: 0.090, b: 0.086, e: 2.5 },
    { y: 0.603, hw: sh * 0.86, f: 0.08, b: 0.075, e: 2.4 },
    { y: 0.622, hw: 0.09 + 0.03 * k.neck, f: 0.062, b: 0.058, e: 2.2 },
    { y: 0.636, hw: 0.068 * k.neck + 0.012, f: 0.056, b: 0.052, e: 2.0 },
    { y: 0.648, hw: 0.060 * k.neck + 0.008, f: 0.052, b: 0.048, e: 2.0 },
  ];
}
// ---- limbs: unit-height, centred, +y = distal. profile(u) with u=0 at the PROXIMAL end. Lathe, so every segment has real muscle bulges instead of straight tubes ----
function limbGeo(prox, belly, dist, at, key) {
  const k = [prox, belly, dist, at].map((v) => v.toFixed(4)).join('_') + key; let g = gcache.get(k); if (g) return g;
  const n = 14, pts = []; for (let i = 0; i <= n; i++) { const u = i / n; const lin = prox + (dist - prox) * u; const bump = (belly - lin) * Math.exp(-Math.pow((u - at) / 0.26, 2)); pts.push(new THREE.Vector2(Math.max(0.01, lin + Math.max(0, bump)), u - 0.5)); }
  pts[0].x = Math.max(0.012, prox * 0.96); pts[n].x = Math.max(0.012, dist * 0.96);
  // LatheGeometry: y axis = height. Radius profile bottom (proximal,-0.5) -> top (distal,+0.5)
  g = new THREE.LatheGeometry(pts, 16); gcache.set(k, g); return g;
}
export const SEXES = ['m', 'f'];
export function upgradeBody(P, b = {}) {
  const sex = b.sex || 'm', base = BUILDS[b.build || 'avg'] || BUILDS.avg, k = { ...base, ...b, sex }; if (sex === 'f' && b.bust == null) k.bust = 0.9 + 0.3 * (b.build === 'heavy' ? 1 : 0); P.b9 = k; const S = SEX[sex], M = k.muscle, f = sex === 'f', A = k.arm, L = k.leg, bd = P.bd;
  // torso
  const old = P.tm.geometry; P.tm.geometry = loft(torsoRings(P)); old.dispose(); P.tm.scale.set(bd.w, 1, 0.68 * bd.d);
  // trousers come up over the hips (no shirt-coloured 'nappy' bulge under the shirt): a slightly larger hip loft in the BOTTOM material
  if (!P.sp.kameez && !P.sp.skirt && !(P.sp.coat && !P.sp.jacket && !P.sp.coatLen) && P.pelvisBlock) {
    const R = torsoRings(P).filter((r) => r.y <= 0.2).map((r) => ({ ...r, y: r.y >= 0.2 ? 0.19 : r.y, hw: r.hw * 1.03, f: r.f * 1.05, b: r.b * 1.05 }));
    R.unshift({ ...R[0], y: -0.1, hw: R[0].hw * 0.9, f: R[0].f * 0.9, b: R[0].b * 0.9 });
    if (P.hipWear) P.hipWear.removeFromParent(); const hm = P.pelvisBlock.material.clone(); hm.side = THREE.DoubleSide; if (globalThis.location && location.search.includes("dbgHip")) hm.uniforms.uColor.value = new THREE.Color("#ff00ff"); P.hipWear = new THREE.Mesh(loft(R), hm); P.hipWear.scale.set(bd.w, 1, 0.68 * bd.d); P.hipWear.frustumCulled = false; P.torso.add(P.hipWear);
  }
  // shoulders sit at the true shoulder line, narrower for women
  P.LS = (0.2 * bd.shoulder * bd.w) * S.shLS * (0.9 + 0.1 * k.shoulder);
  // trapezius lumps are replaced by the loft: hide them
  for (const t of P.trap) t.visible = false;
  // neck: slimmer for women, thick for strong men; slight forward carriage
  if (P.neckMesh) { P.neckMesh.scale.set(k.neck * (f ? 0.86 : 1), 1, k.neck * (f ? 0.86 : 1)); }
  // pelvis = a lofted hip block (clean seam under the shirt hem), belt/coat-band = thin loft bands that follow the torso rings (and its breathing scale)
  const R = torsoRings(P), at = (y) => { let i = 0; while (i < R.length - 2 && R[i + 1].y < y) i++; const a = R[i], b2 = R[i + 1], u = Math.max(0, Math.min(1, (y - a.y) / (b2.y - a.y))), l = (x, z) => x + (z - x) * u; return { y, hw: l(a.hw, b2.hw), f: l(a.f, b2.f), b: l(a.b, b2.b), e: l(a.e, b2.e), cz: 0 }; };
  const band = (mesh, y0, y1, mx, mz) => { if (!mesh) return; const r0 = at(y0), r1 = at(y1); for (const r of [r0, r1]) { r.hw *= mx; r.f *= mz; r.b *= mz; } mesh.geometry = loft([r0, r1]); mesh.scale.copy(P.tm.scale); mesh.position.set(0, 0, 0); mesh.rotation.set(0, 0, 0); };
  if (P.pelvisBlock) { const h0 = R[0].hw, f0 = R[0].f, b0 = R[0].b, bg = 1 + 0.25 * k.belly; P.pelvisBlock.geometry = loft([
      { y: -0.20, hw: h0 * 0.80, f: f0 * 0.74, b: b0 * 0.80, e: 2.2 }, { y: -0.13, hw: h0 * 0.96, f: f0 * 0.93 * bg, b: b0 * 1.02, e: 2.3 }, { y: -0.075, hw: h0 * 0.985, f: f0 * 0.97 * bg, b: b0 * 1.02, e: 2.3 }, { y: -0.04, hw: h0 * 0.955, f: f0 * 0.955 * bg, b: b0 * 0.985, e: 2.3 }]);
    P.pelvisBlock.scale.set(bd.w * 0.985, 1, 0.68 * bd.d); P.pelvisBlock.position.set(0, 0, 0); }
  band(P.beltMesh, 0.145, 0.205, 1.04, 1.12); band(P.coatBand, 0.145, 0.225, 1.12, 1.2);
  if (P.waistcoatMesh) { const ys = [0.12, 0.22, 0.32, 0.42, 0.5, 0.56], rs = ys.map((y) => { const r = at(y); r.hw *= 1.045; r.f *= 1.09; r.b *= 1.09; return r; }); P.waistcoatMesh.geometry = loft(rs); P.waistcoatMesh.scale.copy(P.tm.scale); P.waistcoatMesh.position.set(0, 0, 0); P.waistcoatMesh.rotation.set(0, 0, 0); P.waistcoatFollow = true; }
  P.panelW = (P.panels.length ? (f ? 1.15 : 1.05) * Math.max(1, k.hip) : 1); P.panelD = P.panels.length ? 1.12 * (1 + 0.35 * k.belly) : 1;
  // bust (women, and a little for heavy men) and pecs
  if (k.bust > 0.05 || M > 0.55) for (const s of [-1, 1]) { const bu = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), P.upperMat); bu.frustumCulled = false; const r = f ? 0.05 + 0.016 * k.bust : 0.05 + 0.012 * M; bu.scale.set(r, r * (f ? 0.95 : 0.7), r * 0.72); bu.position.set(s * (f ? 0.064 : 0.075) * bd.w, f ? 0.4 : 0.45, (f ? 0.088 : 0.088) * bd.d); P.torso.add(bu); (P.bustMeshes = P.bustMeshes || []).push(bu); }
  // limbs
  const lm = P.limb, kid = b.build === 'kid';
  const set = (n, g) => { if (lm[n]) lm[n].geometry = g; };
  const armUp = 0.056 * A * (f ? 0.86 : 1), armBel = (0.056 + 0.014 * M) * A * (f ? 0.9 : 1), armEl = 0.043 * A * (f ? 0.88 : 1), foreW = 0.044 * A * (f ? 0.86 : 1), foreBel = (0.045 + 0.007 * M) * A * (f ? 0.88 : 1), wrist = 0.029 * (f ? 0.9 : 1) * (0.9 + 0.1 * A);
  for (const s of ['L', 'R']) { set('a' + s, limbGeo(armUp, armBel, armEl, 0.3, 'a')); set('f' + s, limbGeo(foreW, foreBel, wrist, 0.22, 'f')); }
  const thP = 0.088 * L * (f ? 1.04 : 1), thB = (0.09 + 0.012 * M) * L * (f ? 1.06 : 1), kn = 0.058 * L, shP = 0.056 * L, calf = (0.062 + 0.008 * M) * L * (f ? 0.94 : 1), ank = 0.038 * (0.9 + 0.1 * L);
  const baggy = P.sp.baggy ? 1.28 : 1;
  for (const s of ['L', 'R']) { set('t' + s, limbGeo(thP * baggy, thB * baggy, kn * baggy, 0.22, 't' + (P.sp.baggy ? 'b' : ''))); set('s' + s, limbGeo(shP * baggy, calf * baggy, (P.limb['k' + s] ? 0.05 : ank) * baggy, 0.28, 's' + (P.sp.baggy ? 'b' : ''))); }
  // joints
  for (const s of ['L', 'R']) { P.jt['sh' + s].scale.setScalar(0.056 * A * (f ? 0.9 : 1) * (1 + 0.15 * M)); P.jt['el' + s].scale.setScalar(0.044 * A * (f ? 0.9 : 1)); P.jt['kn' + s].scale.setScalar(0.062 * L * baggy); P.jt['hp' + s].scale.setScalar(0.086 * L * baggy * (f ? 1.05 : 1)); }
  P.update({ t: 0 }); return P;
}
