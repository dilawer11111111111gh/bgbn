// wardrobe.js v9 : headgear, hair add-ons, face accessories, torso/neck accessories, hand tools.  Pure ADD-ONS built on top of Person (nothing in person.js needs to know).
//   dress(P, { head:'turban', headColor:'#c0392b', hair:'braid', hairColor:'#1a1210', face:['glasses'], neck:['stethoscope'], torso:['toolbelt'], color:'#...' })
//   KINDS lists every key by group (catalog/WARDROBE.md is generated from it).   makeTool(kind) -> prop with grips (use handOnProp / propInHand from props.js)
import * as THREE from 'three';
import { M, shade } from './person.js';
import { torsoRings, loftGeo } from './body9.js';
const sph = new THREE.SphereGeometry(1, 20, 14), box = new THREE.BoxGeometry(1, 1, 1);
const mesh = (g, m, parent, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.position.set(x, y, z); o.scale.set(sx, sy, sz); parent.add(o); return o; };
const S = (p, m, r, x, y, z, sx = 1, sy = 1, sz = 1) => mesh(sph, m, p, x, y, z, r * sx, r * sy, r * sz), B = (p, m, w, h, d, x, y, z) => mesh(box, m, p, x, y, z, w, h, d);
const cyl = (p, m, r1, r2, h, x, y, z, seg = 18) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m); o.frustumCulled = false; o.position.set(x, y, z); p.add(o); return o; };
const tor = (p, m, R, r, x, y, z, rx = Math.PI / 2, arc = Math.PI * 2) => { const o = new THREE.Mesh(new THREE.TorusGeometry(R, r, 8, 28, arc), m); o.frustumCulled = false; o.position.set(x, y, z); o.rotation.x = rx; p.add(o); return o; };
const dome = (p, m, rx, ry, rz, x, y, z, th = 0.5) => { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI * th), m); o.frustumCulled = false; o.scale.set(rx, ry, rz); o.position.set(x, y, z); p.add(o); return o; };
// ------------------------------------------------------------------ HEAD (hs = head scale; head origin is the skull centre, top at ~+0.2*hs, face front at ~+0.17*hs)
export const HEAD = {
  turban(P, hs, c) { const m = M(c), H = P.head; dome(H, m, 0.205 * hs, 0.17 * hs, 0.215 * hs, 0, 0.05 * hs, -0.01, 0.62); for (let i = 0; i < 4; i++) { const t = tor(H, M(i % 2 ? shade(c, 0.88) : c), (0.19 - i * 0.012) * hs, 0.034 * hs, 0, (0.07 + i * 0.045) * hs, -0.01, Math.PI / 2 + 0.16 - i * 0.07); t.scale.set(1, 1.08, 1); } S(H, m, 0.07 * hs, 0.05 * hs, 0.23 * hs, -0.02, 1.2, 0.8, 1); },
  pagri(P, hs, c) { HEAD.turban(P, hs, c); const H = P.head; B(H, M('#d8b04a'), 0.1 * hs, 0.012, 0.012, 0, 0.12 * hs, 0.2 * hs); },
  cap(P, hs, c) { const m = M(c), H = P.head; dome(H, m, 0.19 * hs, 0.2 * hs, 0.2 * hs, 0, 0.02 * hs, -0.008, 0.55); const v = cyl(H, shade(c, 1) && M(shade(c, 0.85)), 0.15 * hs, 0.15 * hs, 0.012, 0, 0.085 * hs, 0.17 * hs); v.scale.z = 0.8; v.rotation.x = 0.12; S(H, m, 0.016 * hs, 0, 0.215 * hs, -0.008); },
  hardhat(P, hs, c) { const m = M(c || '#f2c230'), H = P.head; dome(H, m, 0.205 * hs, 0.21 * hs, 0.215 * hs, 0, 0.03 * hs, -0.008, 0.55); const b = cyl(H, m, 0.24 * hs, 0.24 * hs, 0.014, 0, 0.115 * hs, 0.01); b.scale.z = 1.05; B(H, M(shade(c || '#f2c230', 0.85)), 0.04 * hs, 0.02, 0.36 * hs, 0, 0.225 * hs, 0); },
  chef(P, hs, c) { const m = M(c || '#f4f1ea'), H = P.head; cyl(H, m, 0.17 * hs, 0.17 * hs, 0.05 * hs, 0, 0.1 * hs, 0); cyl(H, m, 0.185 * hs, 0.17 * hs, 0.22 * hs, 0, 0.21 * hs, 0); S(H, m, 0.2 * hs, 0, 0.36 * hs, 0, 1, 0.55, 1); },
  police(P, hs, c) { const m = M(c || '#2a3a5a'), H = P.head; cyl(H, m, 0.2 * hs, 0.19 * hs, 0.09 * hs, 0, 0.12 * hs, -0.005); const top = cyl(H, m, 0.215 * hs, 0.2 * hs, 0.03, 0, 0.18 * hs, 0.01); top.scale.z = 1.08; const v = cyl(H, M('#141414'), 0.15 * hs, 0.15 * hs, 0.012, 0, 0.082 * hs, 0.17 * hs); v.scale.z = 0.8; S(H, M('#d6b04a'), 0.02 * hs, 0, 0.13 * hs, 0.2 * hs, 1, 1, 0.4); },
  military(P, hs, c) { const m = M(c || '#4a5a3a'), H = P.head; dome(H, m, 0.205 * hs, 0.22 * hs, 0.22 * hs, 0, 0.02 * hs, -0.01, 0.58); tor(H, shade(c || '#4a5a3a', 0.7) && M(shade(c || '#4a5a3a', 0.7)), 0.2 * hs, 0.012, 0, 0.09 * hs, -0.01); },
  beret(P, hs, c) { const m = M(c || '#5a2a2a'), H = P.head; const b = S(H, m, 0.21 * hs, 0.03, 0.13 * hs, -0.01, 1, 0.45, 1.05); b.rotation.z = -0.22; S(H, m, 0.012, 0.03 * hs, 0.235 * hs, 0.01); },
  fez(P, hs, c) { const m = M(c || '#b02a2a'), H = P.head; cyl(H, m, 0.12 * hs, 0.15 * hs, 0.17 * hs, 0, 0.17 * hs, -0.005); B(H, M('#141414'), 0.012, 0.09, 0.012, 0.05 * hs, 0.2 * hs, 0.0).rotation.z = 0.2; },
  topi(P, hs, c) { const m = M(c || '#efe8d2'), H = P.head; dome(H, m, 0.185 * hs, 0.2 * hs, 0.19 * hs, 0, 0.03 * hs, -0.01, 0.4); const r = cyl(H, M(shade(c || '#efe8d2', 0.9)), 0.185 * hs, 0.185 * hs, 0.03, 0, 0.045 * hs, -0.01); },
  crown(P, hs, c) { const m = M(c || '#e0b830', { emis: 0.1 }), H = P.head; cyl(H, m, 0.15 * hs, 0.14 * hs, 0.06 * hs, 0, 0.19 * hs, -0.01); for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; const sp = new THREE.Mesh(new THREE.ConeGeometry(0.025 * hs, 0.08 * hs, 6), m); sp.position.set(Math.sin(a) * 0.145 * hs, 0.26 * hs, Math.cos(a) * 0.145 * hs - 0.01); H.add(sp); S(H, M(i % 2 ? '#c03030' : '#3050c0'), 0.012 * hs, Math.sin(a) * 0.145 * hs, 0.21 * hs, Math.cos(a) * 0.145 * hs - 0.01); } },
  grad(P, hs, c) { const m = M(c || '#1c1c26'), H = P.head; cyl(H, m, 0.17 * hs, 0.17 * hs, 0.06 * hs, 0, 0.12 * hs, -0.01); B(H, m, 0.42 * hs, 0.012, 0.42 * hs, 0, 0.165 * hs, -0.01); S(H, M('#d8b030'), 0.014 * hs, 0.1 * hs, 0.17 * hs, 0.1 * hs); },
  wizard(P, hs, c) { const m = M(c || '#3a2a7a'), H = P.head; cyl(H, m, 0.27 * hs, 0.27 * hs, 0.012, 0, 0.13 * hs, 0); const cn = new THREE.Mesh(new THREE.ConeGeometry(0.17 * hs, 0.45 * hs, 20), m); cn.position.set(0, 0.35 * hs, 0); cn.rotation.z = -0.15; H.add(cn); },
  hood(P, hs, c) { const m = M(c || '#555a62'), H = P.head; dome(H, m, 0.215 * hs, 0.22 * hs, 0.235 * hs, 0, 0.0, -0.025, 0.62); S(H, m, 0.17 * hs, 0, -0.1 * hs, -0.15 * hs, 1.1, 1.0, 0.7); },
  hijab(P, hs, c) { const m = M(c || '#e8e0d8'), H = P.head; dome(H, m, 0.205 * hs, 0.215 * hs, 0.222 * hs, 0, 0.0, -0.012, 0.62); S(H, m, 0.19 * hs, 0, -0.14 * hs, -0.06 * hs, 1.0, 1.25, 0.9); for (const s of [-1, 1]) S(H, m, 0.07 * hs, s * 0.16 * hs, -0.02 * hs, 0.01, 0.8, 3.2, 1.7); },
  dupatta(P, hs, c) { const m = M(c || '#c0507a'), H = P.head; dome(H, m, 0.2 * hs, 0.17 * hs, 0.215 * hs, 0, 0.045 * hs, -0.02, 0.5); for (const s of [-1, 1]) { const w = B(H, m, 0.03, 0.55, 0.05, s * 0.19 * hs, -0.25, 0.0); w.rotation.z = s * 0.07; } },
  bandana(P, hs, c) { const m = M(c || '#b02a2a'), H = P.head; tor(H, m, 0.2 * hs, 0.022 * hs, 0, 0.1 * hs, -0.005, Math.PI / 2 - 0.08).scale.y = 1.1; S(H, m, 0.03 * hs, -0.04, 0.095 * hs, -0.2 * hs, 1.5, 1, 0.6); },
  headband(P, hs, c) { const m = M(c || '#d03030'), H = P.head; tor(H, m, 0.185 * hs, 0.012 * hs, 0, 0.115 * hs, -0.006, Math.PI / 2 - 0.12); },
  cowboy(P, hs, c) { const m = M(c || '#7a5a30'), H = P.head; dome(H, m, 0.17 * hs, 0.2 * hs, 0.18 * hs, 0, 0.1 * hs, -0.01, 0.55); const br = cyl(H, m, 0.3 * hs, 0.3 * hs, 0.012, 0, 0.115 * hs, 0.0); br.scale.z = 0.95; tor(H, M(shade(c || '#7a5a30', 0.6)), 0.175 * hs, 0.012, 0, 0.14 * hs, -0.01); },
  straw(P, hs, c) { const m = M(c || '#d8c070'), H = P.head; dome(H, m, 0.17 * hs, 0.17 * hs, 0.18 * hs, 0, 0.1 * hs, -0.01, 0.5); const br = cyl(H, m, 0.31 * hs, 0.31 * hs, 0.01, 0, 0.11 * hs, 0.0); tor(H, M('#b03030'), 0.175 * hs, 0.01, 0, 0.125 * hs, -0.01); },
  nurse(P, hs, c) { const m = M(c || '#f4f4f4'), H = P.head; B(H, m, 0.26 * hs, 0.07 * hs, 0.12 * hs, 0, 0.19 * hs, 0.06 * hs); B(H, M('#c03030'), 0.025 * hs, 0.05 * hs, 0.005, 0, 0.19 * hs, 0.123 * hs); },
  helmet(P, hs, c) { const m = M(c || '#d8d8e0'), H = P.head; dome(H, m, 0.215 * hs, 0.23 * hs, 0.235 * hs, 0, 0.0, -0.01, 0.62); B(H, M(shade(c || '#d8d8e0', 0.8)), 0.04 * hs, 0.02, 0.32 * hs, 0, 0.225 * hs, 0); },
  tikka(P, hs, c) { S(P.faceRoot, M(c || '#c03020', { noInk: 1 }), 0.012 * hs, 0, 0.085, 0.185 * hs, 1, 1, 0.4); },
};
// hair extras (long hair, braids, ponytail, afro, topknot ...). The BASE cap comes from Person hairStyle (use 'crop'/'side'/'short'/'bun'/'bob'/'curly'/'gray'/'none').
export const HAIR = {
  long(P, hs, c) { const m = M(c, { spec: 0.22, shin: 30 }), H = P.head; S(H, m, 0.19 * hs, 0, -0.17 * hs, -0.07 * hs, 1.0, 2.1, 0.62); for (const s of [-1, 1]) S(H, m, 0.05 * hs, s * 0.165 * hs, -0.12 * hs, 0.0, 0.8, 4.5, 1.6); },
  braid(P, hs, c) { const m = M(c, { spec: 0.22, shin: 30 }), H = P.head; for (let i = 0; i < 9; i++) S(H, m, (0.048 - i * 0.0022) * hs, 0.004 * Math.sin(i * 2), (-0.1 - i * 0.075) * hs, (-0.14 - i * 0.012) * hs, 1.0, 0.95, 1.0); S(H, M('#c03030'), 0.02 * hs, 0, -0.8 * hs, -0.25 * hs); },
  ponytail(P, hs, c) { const m = M(c, { spec: 0.22, shin: 30 }), H = P.head; for (let i = 0; i < 5; i++) S(H, m, (0.065 - i * 0.008) * hs, 0, (0.06 - i * 0.07) * hs, (-0.19 - i * 0.03) * hs, 1, 1.1, 1); S(H, M('#c03030'), 0.02 * hs, 0, 0.1 * hs, -0.18 * hs); },
  pigtails(P, hs, c) { const m = M(c, { spec: 0.22, shin: 30 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) S(P.head, m, (0.06 - i * 0.008) * hs, s * (0.2 + i * 0.012) * hs, (0.0 - i * 0.07) * hs, -0.03, 1, 1.1, 1); },
  afro(P, hs, c) { const m = M(c, { spec: 0.12, shin: 20 }); S(P.head, m, 0.27 * hs, 0, 0.07 * hs, -0.03 * hs, 1.05, 0.95, 1.0); },
  topknot(P, hs, c) { const m = M(c, { spec: 0.22, shin: 30 }); S(P.head, m, 0.065 * hs, 0, 0.245 * hs, -0.02); S(P.head, m, 0.03 * hs, 0, 0.215 * hs, -0.02, 1.2, 0.6, 1.2); },
  mop(P, hs, c) { const m = M(c, { spec: 0.22, shin: 30 }); for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; S(P.head, m, 0.06 * hs, Math.sin(a) * 0.17 * hs, 0.1 * hs + 0.04 * Math.cos(i * 3), Math.cos(a) * 0.15 * hs - 0.02, 1, 1.2, 1); } },
  sidelock(P, hs, c) { const m = M(c, { spec: 0.22, shin: 30 }); S(P.head, m, 0.05 * hs, 0.16 * hs, -0.06 * hs, 0.06 * hs, 0.9, 3.0, 0.9); },
  bald() {},
};
// face accessories (attach to the face root so they follow the jaw-less upper face; z uses the head front)
export const FACE = {
  glasses(P, hs, c) { const m = M(c || '#1a1a1a', { noInk: 0.3 }), R = P.faceRoot, F = P.F, g = F.eyeGap || 0.098, y = 0.015 + (F.eyeY || 0); for (const s of [-1, 1]) { tor(R, m, 0.044, 0.0042, s * g, y, 0.168, 0).scale.set(1, 0.85, 1); } B(R, m, 0.03, 0.005, 0.005, 0, y + 0.01, 0.168); for (const s of [-1, 1]) B(R, m, 0.005, 0.005, 0.15, s * (g + 0.044), y + 0.002, 0.09); },
  sunglasses(P, hs, c) { const m = M(c || '#0a0a0e', { noInk: 0.3 }), R = P.faceRoot, F = P.F, g = F.eyeGap || 0.098, y = 0.015 + (F.eyeY || 0); for (const s of [-1, 1]) S(R, m, 0.048, s * g, y, 0.165, 1, 0.75, 0.25); B(R, m, 0.04, 0.006, 0.006, 0, y + 0.01, 0.168); for (const s of [-1, 1]) B(R, m, 0.006, 0.006, 0.15, s * (g + 0.05), y + 0.002, 0.09); },
  bindi(P, hs, c) { S(P.faceRoot, M(c || '#c01818', { noInk: 1 }), 0.011, 0, 0.062 + (P.F.eyeY || 0), 0.19, 1, 1, 0.4); },
  earrings(P, hs, c) { const m = M(c || '#e0b830', { emis: 0.1 }); for (const s of [-1, 1]) { S(P.head, m, 0.013 * hs, s * 0.172 * hs, -0.045 * hs, 0.0); S(P.head, m, 0.02 * hs, s * 0.172 * hs, -0.085 * hs, 0.0, 0.8, 1.1, 0.5); } },
  nosering(P, hs, c) { tor(P.faceRoot, M(c || '#e0b830', { emis: 0.1 }), 0.012, 0.0022, 0.03, -0.045 + (P.F.eyeY || 0), 0.19, 0); },
  mask(P, hs, c) { const m = M(c || '#b8d8e8'), R = P.faceRoot; const k = B(R, m, 0.17, 0.085, 0.05, 0, -0.1, 0.12); k.rotation.x = -0.15; for (const s of [-1, 1]) B(R, m, 0.004, 0.004, 0.14, s * 0.088, -0.07, 0.03); },
  eyepatch(P, hs, c) { S(P.faceRoot, M('#101010'), 0.042, 0.098, 0.015 + (P.F.eyeY || 0), 0.17, 1, 0.9, 0.3); B(P.faceRoot, M('#101010'), 0.4, 0.004, 0.004, 0, 0.06, 0.14); },
  freckles(P, hs, c) { if (P.sp && P.sp.pixar) return; const m = M(c || '#8a5a3a', { noInk: 1 }); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) S(P.faceRoot, m, 0.0045, s * (0.05 + 0.015 * (i % 3)), -0.01 - 0.012 * (i >> 1), 0.175, 1, 1, 0.3); },
  scar(P, hs, c) { const o = B(P.faceRoot, M('#a0524a', { noInk: 1 }), 0.005, 0.07, 0.004, -0.07, 0.0, 0.17); o.rotation.z = 0.35; },
};
// neck / torso accessories (torso group origin = pelvis-top, shoulders at y=0.55, neck 0.62)
export const BODY = {
  stethoscope(P, c) { const m = M(c || '#2a2a2e'); tor(P.torso, m, 0.075, 0.007, 0, 0.58, 0.04, Math.PI / 2 + 0.55); cyl(P.torso, m, 0.003, 0.003, 0.22, 0.0, 0.46, 0.115).rotation.x = 0; S(P.torso, M('#c0c0c8'), 0.02, 0, 0.35, 0.13, 1, 1, 0.5); },
  scarf(P, c) { const m = M(c || '#b04030'); tor(P.torso, m, 0.1, 0.03, 0, 0.62, 0.0, Math.PI / 2 - 0.05).scale.set(1, 0.85, 1); const t = B(P.torso, m, 0.07, 0.3, 0.03, 0.05, 0.47, 0.115); t.rotation.z = 0.08; },
  shawl(P, c) { const m = M(c || '#8a6a4a'); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.3, 24, 1, true, Math.PI * 0.62, Math.PI * 1.4), new THREE.MeshBasicMaterial()); s.material = m; m.side = THREE.DoubleSide; s.frustumCulled = false; s.position.set(0, 0.49, 0); s.scale.set(1.18, 1, 0.9); P.torso.add(s); },
  dupatta(P, c) { const m = M(c || '#c0507a', { side: THREE.DoubleSide }); tor(P.torso, m, 0.15, 0.022, 0, 0.55, 0.045, Math.PI / 2 - 0.35, Math.PI * 1.2).rotation.z = 0.3; const t = B(P.torso, m, 0.11, 0.55, 0.02, -0.12, 0.3, -0.12); t.rotation.z = 0.05; },
  saree(P, c) { const m = M(c || '#a02848', { side: THREE.DoubleSide }); const sh = B(P.torso, m, 0.08, 0.5, 0.26, -0.12, 0.42, 0.0); sh.rotation.z = -0.35; B(P.torso, M(shade(c || '#a02848', 0.7)), 0.06, 0.55, 0.01, -0.17, 0.3, -0.13); },
  toolbelt(P, c) { const m = M(c || '#6a4a2a'); B(P.torso, m, 0.37, 0.03, 0.25, 0, 0.12, 0); for (const s of [-1, 1]) { B(P.torso, M(shade(c || '#6a4a2a', 0.8)), 0.07, 0.09, 0.04, s * 0.16, 0.07, 0.1); B(P.torso, M('#8a8a92'), 0.012, 0.1, 0.012, s * 0.16, 0.14, 0.11); } },
  backpack(P, c) { const m = M(c || '#3a5aa0'); B(P.torso, m, 0.27, 0.34, 0.12, 0, 0.32, -0.15); B(P.torso, M(shade(c || '#3a5aa0', 0.8)), 0.2, 0.15, 0.04, 0, 0.26, -0.225); for (const s of [-1, 1]) { const st = B(P.torso, m, 0.025, 0.4, 0.02, s * 0.1, 0.4, 0.105); st.rotation.x = -0.1; } },
  cape(P, c) { const m = M(c || '#a02020', { side: THREE.DoubleSide }); const k = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.3, 0.8, 20, 1, true, Math.PI * 0.55, Math.PI * 0.9), m); k.frustumCulled = false; k.position.set(0, 0.2, -0.05); k.scale.z = 0.7; P.torso.add(k); },
  necklace(P, c) { const m = M(c || '#e0b830', { emis: 0.1 }); tor(P.torso, m, 0.09, 0.006, 0, 0.57, 0.05, Math.PI / 2 + 0.7); S(P.torso, M('#c03030'), 0.016, 0, 0.5, 0.125); },
  garland(P, c) { for (let i = 0; i < 14; i++) { const a = (i / 13) * Math.PI - Math.PI / 2 + Math.PI; S(P.torso, M(i % 2 ? '#e8a020' : '#e86030'), 0.022, Math.sin(a) * 0.13, 0.43 - Math.abs(Math.sin(a)) * 0.0 + Math.cos(a) * 0.12 * 0 + 0.1 * Math.abs(Math.cos(a)) - 0.07, 0.1 + 0.03 * Math.abs(Math.cos(a))); } },
  vest(P, c) { const R = torsoRings(P), m = M(c || '#e8a020'), yl = (y) => { let i = 0; while (i < R.length - 2 && R[i + 1].y < y) i++; const a = R[i], b = R[i + 1], u = Math.max(0, Math.min(1, (y - a.y) / (b.y - a.y))), l = (p, q) => p + (q - p) * u; return { y, hw: l(a.hw, b.hw) * 1.07, f: l(a.f, b.f) * 1.12, b: l(a.b, b.b) * 1.12, e: l(a.e, b.e), cz: 0 }; };
    const o = new THREE.Mesh(loftGeo([yl(0.05), yl(0.2), yl(0.35), yl(0.47), yl(0.54)]), m); o.frustumCulled = false; o.scale.copy(P.tm.scale); P.torso.add(o); P.torso.userData.vest = o; B(P.torso, M('#e8e8e0', { emis: 0.2 }), 0.3, 0.025, 0.24, 0, 0.3, 0).scale.copy(new THREE.Vector3(0.3, 0.025, 0.24).multiply(new THREE.Vector3(P.bd.w, 1, P.bd.d))); },
  sash(P, c) { const m = M(c || '#c0a030'); const s = B(P.torso, m, 0.05, 0.62, 0.012, 0.03, 0.32, 0.125); s.rotation.z = 0.55; },
  badge(P, c) { S(P.torso, M(c || '#d8b030', { emis: 0.15 }), 0.025, 0.08, 0.45, 0.13, 1, 1.1, 0.35); },
  medal(P, c) { S(P.torso, M(c || '#d8b030', { emis: 0.2 }), 0.026, -0.08, 0.42, 0.13, 1, 1, 0.3); B(P.torso, M('#2a4a9a'), 0.022, 0.07, 0.006, -0.08, 0.48, 0.128); },
  towel(P, c) { B(P.torso, M(c || '#e8e8e0'), 0.1, 0.12, 0.05, 0.16, 0.6, 0.0); },
  gamchha(P, c) { const m = M(c || '#d8a030'); B(P.torso, m, 0.09, 0.28, 0.03, 0.16, 0.5, 0.0); },
  tie(P, c) { B(P.torso, M(c || '#8a2a30'), 0.032, 0.18, 0.012, 0, 0.46, 0.133); },
  bowtie(P, c) { const m = M(c || '#222'); for (const s of [-1, 1]) S(P.torso, m, 0.024, s * 0.026, 0.58, 0.115, 1, 0.8, 0.5); },
  camera(P, c) { B(P.torso, M('#1a1a1e'), 0.11, 0.07, 0.06, 0.0, 0.32, 0.17); cyl(P.torso, M('#2a2a30'), 0.03, 0.03, 0.05, 0, 0.32, 0.22).rotation.x = Math.PI / 2; },
};
// ---- v9.1 fit pass: hats are built from the SAME tilted skull ellipsoid the hair caps use, so the front rim sits on the hairline (never over the eyes) ----
function skullDome(P, hs, m, { grow = 1.12, th = 0.44, tilt = -0.34, up = 0 } = {}) {
  const fw = Math.max(1, P.F.w) * 1.045, fz = 1.07, g = new THREE.Group(); g.position.set(0, 0.004 + up, -0.006); g.rotation.x = tilt; P.head.add(g);
  const rx = 0.178 * hs * fw * grow, ry = 0.206 * hs * grow, rz = 0.184 * hs * fz * grow;
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 30, 16, 0, Math.PI * 2, 0, Math.PI * (th + 0.02)), m); o.frustumCulled = false; o.scale.set(rx, ry, rz); g.add(o);
  g.userData = { rx, ry, rz }; return g;
}
const wrapRings = (g, mats, phis, tube) => { const { rx, ry, rz } = g.userData; phis.forEach((ph, i) => { const t = new THREE.Mesh(new THREE.TorusGeometry(1, tube, 8, 36), mats[i % mats.length]); t.frustumCulled = false; t.rotation.x = Math.PI / 2; const r = Math.sin(ph); t.scale.set(rx * r, rz * r, 1); t.position.y = ry * Math.cos(ph); g.add(t); }); };
Object.assign(HEAD, {
  turban(P, hs, c = '#c0392b') { const g = skullDome(P, hs, M(c), { grow: 1.3, th: 0.44 }); wrapRings(g, [M(c), M(shade(c, 0.86))], [0.28, 0.5, 0.7, 0.9, 1.08, 1.26], 0.034 * hs); const { rx, ry } = g.userData; S(g, M(c), 0.07 * hs, 0.0, ry * 1.0, 0.0, 1.5, 0.7, 1.4); },
  pagri(P, hs, c = '#e8e0d0') { HEAD.turban(P, hs, c); B(P.head, M(shade(c, 0.9)), 0.12 * hs, 0.5 * hs, 0.02, 0.0, -0.2 * hs, -0.2 * hs); B(P.head, M('#d8b04a'), 0.1 * hs, 0.012, 0.012, 0, 0.13 * hs, 0.205 * hs); },
  cap(P, hs, c = '#2a5a9a') { const g = skullDome(P, hs, M(c), { grow: 1.13, th: 0.42 }); const v = cyl(P.head, M(shade(c, 0.8)), 0.15 * hs, 0.15 * hs, 0.012, 0, 0.118 * hs, 0.19 * hs); v.scale.z = 0.85; v.rotation.x = 0.1; S(g, M(c), 0.016 * hs, 0, g.userData.ry, 0); },
  hardhat(P, hs, c = '#f2c230') { const m = M(c), g = skullDome(P, hs, m, { grow: 1.2, th: 0.5, tilt: -0.2 }); const b = cyl(P.head, m, 0.255 * hs, 0.255 * hs, 0.014, 0, 0.1 * hs, 0.015); b.scale.z = 1.08; B(g, M(shade(c, 0.85)), 0.04 * hs, 0.02, 0.4 * hs, 0, g.userData.ry * 0.98, 0); },
  chef(P, hs, c = '#f4f1ea') { const m = M(c); cyl(P.head, m, 0.17 * hs, 0.17 * hs, 0.07 * hs, 0, 0.125 * hs, -0.01); cyl(P.head, m, 0.18 * hs, 0.16 * hs, 0.16 * hs, 0, 0.23 * hs, -0.01); S(P.head, m, 0.19 * hs, 0, 0.33 * hs, -0.01, 1, 0.6, 1); },
  military(P, hs, c = '#4a5a3a') { const g = skullDome(P, hs, M(c), { grow: 1.2, th: 0.5, tilt: -0.25 }); wrapRings(g, [M(shade(c, 0.7))], [1.35], 0.016); },
  topi(P, hs, c = '#efe8d2') { const g = skullDome(P, hs, M(c), { grow: 1.1, th: 0.36, tilt: -0.28 }); wrapRings(g, [M(shade(c, 0.88))], [1.0], 0.022 * hs); },
  helmet(P, hs, c = '#d8d8e0') { const g = skullDome(P, hs, M(c), { grow: 1.24, th: 0.5, tilt: -0.22 }); B(g, M(shade(c, 0.8)), 0.04 * hs, 0.02, 0.4 * hs, 0, g.userData.ry * 0.98, 0); },
  hood(P, hs, c = '#555a62') { const m = M(c), g = skullDome(P, hs, m, { grow: 1.28, th: 0.5 }); S(P.head, m, 0.2 * hs, 0, -0.08 * hs, -0.12 * hs, 1.0, 1.2, 0.8); for (const s of [-1, 1]) S(P.head, m, 0.075 * hs, s * 0.19 * hs, -0.08 * hs, 0.0, 0.8, 2.6, 1.8); },
  hijab(P, hs, c = '#e8e0d8') { const m = M(c), g = skullDome(P, hs, m, { grow: 1.24, th: 0.46, tilt: -0.3 }); S(P.head, m, 0.2 * hs, 0, -0.15 * hs, -0.06 * hs, 1.0, 1.35, 0.9); for (const s of [-1, 1]) S(P.head, m, 0.08 * hs, s * 0.172 * hs, -0.07 * hs, 0.0, 0.85, 3.0, 1.9); S(P.head, m, 0.15 * hs, 0, -0.205 * hs, 0.03 * hs, 1.0, 0.45, 0.85); },
  dupatta(P, hs, c = '#c0507a') { const m = M(c), g = skullDome(P, hs, m, { grow: 1.17, th: 0.42 }); for (const s of [-1, 1]) { const w = B(P.head, m, 0.035, 0.6, 0.06, s * 0.2 * hs, -0.3, -0.01); w.rotation.z = s * 0.06; } },
  nurse(P, hs, c = '#f4f4f4') { B(P.head, M(c), 0.25 * hs, 0.06 * hs, 0.1 * hs, 0, 0.145 * hs, 0.055 * hs).rotation.x = -0.3; B(P.head, M('#c03030'), 0.025 * hs, 0.04 * hs, 0.005, 0, 0.15 * hs, 0.108 * hs); },
});
Object.assign(FACE, {
  mask(P, hs, c = '#b8d8e8') { const m = M(c), R = P.faceRoot, y = (P.mouthY0 ?? -0.09) + 0.05; const k = B(R, m, 0.17, 0.125, 0.05, 0, y, 0.115); k.rotation.x = -0.12; for (const s of [-1, 1]) B(R, m, 0.004, 0.004, 0.14, s * 0.09, y + 0.01, 0.03); B(R, M(shade(c, 0.88)), 0.14, 0.004, 0.006, 0, y + 0.02, 0.142); },
  eyepatch(P, hs) { S(P.faceRoot, M('#101010'), 0.042, 0.098, 0.015 + (P.F.eyeY || 0), 0.17, 1, 0.9, 0.3); const t = B(P.faceRoot, M('#101010'), 0.3, 0.006, 0.006, 0.0, 0.07, 0.13); t.rotation.z = -0.25; },
});
Object.assign(BODY, {
  stethoscope(P, c = '#2a2a2e') { const m = M(c); tor(P.torso, m, 0.085, 0.011, 0, 0.585, 0.045, Math.PI / 2 + 0.5); for (const s of [-1, 1]) cyl(P.torso, m, 0.008, 0.008, 0.26, s * 0.045, 0.46, 0.118, 8).rotation.z = -s * 0.06; S(P.torso, M('#c8c8d0', { spec: 0.4 }), 0.032, 0, 0.32, 0.128, 1, 1, 0.45); },
  shawl(P, c = '#8a6a4a') { const R = torsoRings(P), yl = (y) => { let i = 0; while (i < R.length - 2 && R[i + 1].y < y) i++; const a = R[i], b = R[i + 1], u = Math.max(0, Math.min(1, (y - a.y) / (b.y - a.y))), l = (p2, q) => p2 + (q - p2) * u; return { y, hw: l(a.hw, b.hw) * 1.1, f: l(a.f, b.f) * 1.16, b: l(a.b, b.b) * 1.16, e: 2.2, cz: 0 }; };
    const o = new THREE.Mesh(loftGeo([yl(0.22), yl(0.32), yl(0.43), yl(0.52), yl(0.58), yl(0.615)]), M(c)); o.frustumCulled = false; o.scale.copy(P.tm.scale); P.torso.add(o); },
});
// ------------------------------------------------------------------ TOOLS (hand props with grips; design for the RIGHT-hand key 'L', same convention as props.js)
const grip = (y, r, curl = 0.95) => ({ p: [r, y, 0], dir: [0, 0, 1], pn: [-1, 0, 0], curl, thumb: 0.9 });
export const TOOLS = {
  mic(o) { const g = new THREE.Group(), m = M('#2a2a30'); cyl(g, m, 0.012, 0.012, 0.15, 0, 0.0, 0, 10); S(g, M('#8a8a92'), 0.03, 0, 0.1, 0); return { group: g, size: 0.012, grips: { hold: grip(0.0, 0.012) } }; },
  phone(o) { const g = new THREE.Group(); B(g, M('#16161a'), 0.07, 0.14, 0.01, 0, 0.0, 0); B(g, M('#5a8ad0', { emis: 0.4 }), 0.062, 0.12, 0.002, 0, 0.0, 0.006); return { group: g, size: 0.01, grips: { hold: { p: [0, 0, -0.005], dir: [0, 1, 0], pn: [0, 0, 1], curl: 0.5, thumb: 0.5 } } }; },
  clipboard(o) { const g = new THREE.Group(); B(g, M('#8a6a3a'), 0.2, 0.28, 0.012, 0, 0, 0); B(g, M('#f0eee6'), 0.17, 0.24, 0.004, 0, 0, 0.007); B(g, M('#9a9aa2'), 0.06, 0.02, 0.016, 0, 0.13, 0); return { group: g, size: 0.01, grips: { hold: { p: [-0.1, 0, 0], dir: [0, 0, 1], pn: [1, 0, 0], curl: 0.6, thumb: 0.6 } } }; },
  hammer(o) { const g = new THREE.Group(); cyl(g, M('#7a5a32'), 0.012, 0.014, 0.3, 0, 0.1, 0, 10); B(g, M('#6a6a72'), 0.1, 0.045, 0.045, 0, 0.26, 0); return { group: g, size: 0.013, grips: { hold: grip(0.04, 0.013) } }; },
  spanner(o) { const g = new THREE.Group(), m = M('#8a8a94'); B(g, m, 0.022, 0.26, 0.008, 0, 0.1, 0); tor(g, m, 0.026, 0.008, 0, 0.25, 0, 0); return { group: g, size: 0.011, grips: { hold: grip(0.05, 0.011) } }; },
  broom(o) { const g = new THREE.Group(); cyl(g, M('#7a5a32'), 0.012, 0.012, 1.1, 0, 0.45, 0, 8); const b = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.25, 12), M('#c0a050')); b.position.set(0, -0.2, 0); b.rotation.x = Math.PI; g.add(b); return { group: g, size: 0.012, grips: { top: grip(0.7, 0.012), mid: grip(0.4, 0.012) } }; },
  ladle(o) { const g = new THREE.Group(), m = M('#9a9aa2'); cyl(g, m, 0.008, 0.008, 0.32, 0, 0.1, 0, 8); S(g, m, 0.04, 0, -0.07, 0, 1, 0.7, 1); return { group: g, size: 0.009, grips: { hold: grip(0.12, 0.009) } }; },
  pen(o) { const g = new THREE.Group(); cyl(g, M('#2a3a8a'), 0.005, 0.004, 0.13, 0, 0, 0, 8); return { group: g, size: 0.005, grips: { pinch: { p: [0.004, 0.01, 0], dir: [0, 0, 1], pn: [-1, 0, 0], curl: 0.5, thumb: 0.85 } } }; },
  brush(o) { const g = new THREE.Group(); cyl(g, M('#7a5a32'), 0.007, 0.007, 0.26, 0, 0.1, 0, 8); S(g, M(o.color || '#c03030'), 0.02, 0, -0.04, 0, 1, 1.6, 1); return { group: g, size: 0.008, grips: { hold: grip(0.12, 0.008, 0.8) } }; },
  tray(o) { const g = new THREE.Group(); cyl(g, M('#b0b0b8'), 0.17, 0.17, 0.012, 0, 0, 0); cyl(g, M('#e8e0d0'), 0.05, 0.04, 0.07, 0.05, 0.04, 0.03); return { group: g, size: 0.01, grips: { under: { p: [0, -0.01, 0], dir: [0, 0, 1], pn: [0, 1, 0], curl: 0.15, thumb: 0.2 } } }; },
  torch(o) { const g = new THREE.Group(); cyl(g, M('#2a2a30'), 0.018, 0.022, 0.16, 0, 0.0, 0, 10); S(g, M('#fff2a0', { emis: 1, unlit: 1 }), 0.03, 0, 0.1, 0); return { group: g, size: 0.02, grips: { hold: grip(-0.02, 0.02) } }; },
  sword(o) { const g = new THREE.Group(); B(g, M('#c0c8d0', { spec: 0.4 }), 0.03, 0.7, 0.008, 0, 0.45, 0); B(g, M('#6a4a22'), 0.12, 0.02, 0.025, 0, 0.1, 0); cyl(g, M('#3a2a1a'), 0.012, 0.012, 0.12, 0, 0.03, 0, 8); return { group: g, size: 0.013, grips: { hold: grip(0.03, 0.013) } }; },
  flag(o) { const g = new THREE.Group(); cyl(g, M('#7a5a32'), 0.01, 0.01, 1.2, 0, 0.5, 0, 8); B(g, M(o.color || '#2a8a4a'), 0.35, 0.22, 0.006, 0.18, 1.0, 0); return { group: g, size: 0.01, grips: { hold: grip(0.5, 0.01) } }; },
  flute(o) { const g = new THREE.Group(); cyl(g, M('#c0a060'), 0.01, 0.01, 0.4, 0, 0, 0, 8).rotation.z = Math.PI / 2; return { group: g, size: 0.01, grips: { hold: { p: [0, 0.01, 0], dir: [0, 0, 1], pn: [0, -1, 0], curl: 0.6, thumb: 0.5 } } }; },
  fan(o) { const g = new THREE.Group(); cyl(g, M(o.color || '#d8c070'), 0.1, 0.1, 0.006, 0, 0.1, 0, 5).rotation.x = Math.PI / 2; cyl(g, M('#7a5a32'), 0.008, 0.008, 0.1, 0, 0, 0, 6); return { group: g, size: 0.008, grips: { hold: grip(0.0, 0.008, 0.8) } }; },
  scales(o) { const g = new THREE.Group(), m = M('#c0a030'); cyl(g, m, 0.01, 0.01, 0.16, 0, 0, 0, 8); B(g, m, 0.28, 0.008, 0.008, 0, 0.08, 0); for (const s of [-1, 1]) cyl(g, m, 0.05, 0.03, 0.02, s * 0.14, -0.02, 0); return { group: g, size: 0.01, grips: { hold: grip(0.0, 0.01) } }; },
  newspaper(o) { const g = new THREE.Group(); B(g, M('#e8e4d8'), 0.22, 0.01, 0.3, 0, 0, 0); return { group: g, size: 0.01, grips: { hold: { p: [-0.11, 0, 0], dir: [0, 0, 1], pn: [1, 0, 0], curl: 0.5, thumb: 0.5 } } }; },
  basket(o) { const g = new THREE.Group(); cyl(g, M('#a0804a'), 0.12, 0.09, 0.12, 0, 0, 0); const h = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.008, 6, 16, Math.PI), M('#7a5a32')); h.position.y = 0.06; g.add(h); return { group: g, size: 0.01, grips: { handle: { p: [0, 0.16, 0], dir: [1, 0, 0], pn: [0, -1, 0], curl: 0.9, thumb: 0.15 } } }; },
  guitar(o) { const g = new THREE.Group(), m = M(o.color || '#a0622a'); S(g, m, 0.12, 0, 0, 0, 1, 1.2, 0.35); S(g, m, 0.09, 0, 0.17, 0, 1, 1, 0.33); cyl(g, M('#2a1a10'), 0.014, 0.014, 0.5, 0, 0.5, 0, 8); B(g, M('#2a1a10'), 0.05, 0.1, 0.02, 0, 0.78, 0); g.rotation.z = 0.0; return { group: g, size: 0.02, grips: { neck: { p: [0.014, 0.42, 0], dir: [0, 0, 1], pn: [-1, 0, 0], curl: 0.9, thumb: 0.9 } } }; },
  dholak(o) { const g = new THREE.Group(); cyl(g, M('#8a4a22'), 0.09, 0.09, 0.3, 0, 0, 0, 16).rotation.z = Math.PI / 2; for (const s of [-1, 1]) cyl(g, M('#e8e0c8'), 0.09, 0.09, 0.01, s * 0.15, 0, 0, 16).rotation.z = Math.PI / 2; return { group: g, size: 0.01, grips: { hold: { p: [0, 0.09, 0], dir: [1, 0, 0], pn: [0, -1, 0], curl: 0.3, thumb: 0.3 } } }; },
  cricketbat(o) { const g = new THREE.Group(); B(g, M('#d8b878'), 0.09, 0.5, 0.025, 0, 0.0, 0); cyl(g, M('#2a2a2a'), 0.014, 0.014, 0.2, 0, 0.35, 0, 8); return { group: g, size: 0.014, grips: { hold: grip(0.34, 0.014) } }; },
  rolling(o) { const g = new THREE.Group(); cyl(g, M('#d8b878'), 0.03, 0.03, 0.3, 0, 0, 0, 12).rotation.z = Math.PI / 2; return { group: g, size: 0.03, grips: { hold: { p: [0, 0.03, 0], dir: [1, 0, 0], pn: [0, -1, 0], curl: 0.85, thumb: 0.9 } } }; },
  syringe(o) { const g = new THREE.Group(); cyl(g, M('#e8f0f4'), 0.012, 0.012, 0.1, 0, 0, 0, 8); cyl(g, M('#a0a0a8'), 0.002, 0.002, 0.05, 0, 0.075, 0, 4); return { group: g, size: 0.012, grips: { hold: grip(-0.02, 0.012) } }; },
  wrench: null,
};
TOOLS.wrench = TOOLS.spanner;
export const makeTool = (kind, o = {}) => (TOOLS[kind] || TOOLS.pen)(o);
export const KINDS = { head: Object.keys(HEAD), hair: Object.keys(HAIR), face: Object.keys(FACE), body: Object.keys(BODY), tool: Object.keys(TOOLS) };
// ------------------------------------------------------------------ dress()
export function dress(P, w = {}) {
  const hs = P.sp.headScale || 1, items = [];
  if (w.hair && HAIR[w.hair]) { HAIR[w.hair](P, hs, w.hairColor || P.sp.hair || '#1a1210'); items.push('hair:' + w.hair); }
  if (w.head && HEAD[w.head]) { HEAD[w.head](P, hs, w.headColor); items.push('head:' + w.head); }
  for (const f of [].concat(w.face || [])) { const [k, c] = Array.isArray(f) ? f : [f]; if (FACE[k]) { FACE[k](P, hs, c); items.push('face:' + k); } }
  for (const f of [].concat(w.body || [])) { const [k, c] = Array.isArray(f) ? f : [f]; if (BODY[k]) { BODY[k](P, c); items.push('body:' + k); } }
  P.wear = items; return P;
}
