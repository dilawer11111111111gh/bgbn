// jungle.js v8 : waterfall + rainbow + fruit helpers + jungle look. waterfall(W,{x,z,w,h}) returns {update(t)}.
import * as THREE from 'three';
import * as C from './core.js';
import { mkLook } from './looks.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const mc = new Map(); const tm = (hex, o = {}) => { const k = hex + JSON.stringify(o); let m = mc.get(k); if (!m) { m = C.toon({ color: new THREE.Color(hex), ...o }); mc.set(k, m); } return m; };
export const JUNGLE_LOOK = mkLook({ sun: [0.5, 0.78, 0.4], lit: '#fff1c4', litK: 1.08, shade: '#7aa6e8', ambSky: '#e6f6ff', ambGnd: '#c4f0a0', rim: '#ffefb8', fog: '#cdeee2', fogR: [30, 150], sky: ['#2b95f2', '#79c8f8', '#d4f4ff', '#ffffff'], contrast: 1.0, vig: 0, glow: 0.5, grain: 0, sat: 1.42, lo: '#fff6ec', hi: '#fffbe0', exposure: 1.05, shadow: 0.55, lift: 0.05 });
export function waterfall(W, o = {}) {
  const x = o.x ?? 0, z = o.z ?? 0, w = o.w ?? 3.4, h = o.h ?? 9, g = new THREE.Group(); W.add(g);
  const rock = (px, py, pz, s, c) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), tm(c, { spec: 0.05 })); m.scale.set(s * 1.3, s, s * 1.1); m.position.set(px, py, pz); m.rotation.set(px, py, pz); g.add(m); return m; };
  for (let i = -5; i <= 5; i++) for (let j = 0; j < 4; j++) { const hh = j * (h / 3.2) + Math.sin(i * 2.1) * 0.8; if (Math.abs(i) <= 1 && hh > 0.5 && j < 4) { if (j > 0) continue; } rock(x + i * 2.1 + Math.sin(j * 3 + i) * 0.5, hh, z - 1.6 - j * 0.35, 1.9 + 0.5 * Math.sin(i + j), (i + j) % 2 ? '#7d8f8a' : '#6c807c'); }
  for (let i = -6; i <= 6; i++) { const m = rock(x + i * 1.9, h + 1.0 + Math.sin(i) * 0.6, z - 2.2, 1.7, '#3fae52'); m.scale.y *= 0.7; }
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(w, h + 0.8), tm('#8fe3ff', { unlit: 0.55, spec: 0.4, noInk: 0.8, side: THREE.DoubleSide })); sheet.position.set(x, (h + 0.8) / 2, z - 0.8); g.add(sheet);
  const streaks = []; for (let i = 0; i < 22; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.06 + 0.04 * ((i * 7) % 3), 0.9, 0.05), tm('#ffffff', { unlit: 1, noInk: 1 })); streaks.push([s, (i / 22 - 0.5) * (w * 0.92), (i * 0.37) % 1, 1.6 + (i % 4) * 0.35]); g.add(s); }
  const foam = []; for (let i = 0; i < 12; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), tm('#ffffff', { unlit: 0.8, noInk: 1 })); f.position.set(x + (i / 11 - 0.5) * w * 1.1, 0.25, z - 0.5 + (i % 3) * 0.2); foam.push(f); g.add(f); }
  if (o.rainbow !== false) { const cols = ['#ff4d4d', '#ff9a3d', '#ffe03f', '#4fd35a', '#3fb6ff', '#6a5cff', '#b46bff']; cols.forEach((c, i) => { const r = 11 - i * 0.42; const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.2, 6, 60, Math.PI), tm(c, { unlit: 0.9, noInk: 1 })); t.position.set(x + 7, -1.5, z - 9); t.rotation.set(0, -0.35, 0); g.add(t); }); }
  return { group: g, update: (t) => { for (const [s, px, ph, sp] of streaks) { const u = (t * sp / h + ph) % 1; s.position.set(x + px, (h + 0.4) * (1 - u) + 0.1, z - 0.74); } foam.forEach((f, i) => { const k = 1 + 0.25 * Math.sin(t * 3 + i); f.scale.set(k * 1.2, k * 0.8, k); }); } };
}
export function mangoTreeFruit(N, W, o = {}) {   // hanging mangoes on a branch: returns world point of the juiciest one
  const x = o.x ?? 0, y = o.y ?? 2.6, z = o.z ?? 0, g = new THREE.Group(); W.add(g);
  const br = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 2.2, 8), tm('#7a4a2a')); br.rotation.z = Math.PI / 2 - 0.12; br.rotation.y = o.yaw ?? 0; br.position.set(x, y + 0.7, z); g.add(br);
  const pts = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), tm(i % 2 ? '#ffb02e' : '#ff8a2a', { spec: 0.3 })); m.scale.set(0.11, 0.14, 0.11); const px = x + (i - 2.5) * 0.28, py = y + 0.15 - (i % 3) * 0.12, pz = z + Math.sin(i) * 0.15; m.position.set(px, py, pz); g.add(m); const lf = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 6), tm('#2fae48')); lf.position.set(px, py + 0.22, pz); g.add(lf); pts.push(V(px, py, pz)); }
  return { group: g, pts };
}
