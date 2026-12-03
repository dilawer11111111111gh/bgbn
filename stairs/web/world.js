// CASTLE STAIRS — a stone spiral staircase (clockwise going up), central newel post, curved outer wall with arrow slits,
// iron torch brackets (flame sprites + warm point lights). Step k sits at angle A(k) and height k * RISE.
import * as THREE from 'three';
import { scene, V, std, mesh } from '../../web/realkit.js';
import { TEX } from '../../web/oldtown.js';
export const RISE = 0.24, STEP_DEG = 20, R_IN = 0.42, R_OUT = 3.3, NSTEPS = 34;
export const A = (k) => -((k * STEP_DEG) * Math.PI) / 180;   // clockwise seen from above as it rises
export const stepPos = (k, r = 1.35, dy = 0) => V(Math.cos(A(k)) * r, (Math.floor(k) + 1) * RISE + dy, Math.sin(A(k)) * r);
export const tangentUp = (k) => V(Math.sin(A(k)), 0, -Math.cos(A(k)));   // direction of climbing at step k
const cvTex = (w, h, fn, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
export const canvasTex = cvTex;
let _s = 7; const rnd = () => { _s = (_s * 16807) % 2147483647; return _s / 2147483647; };
const stoneTex = (base, rows, cols, rep) => cvTex(1024, 1024, (g, w, h) => { g.fillStyle = '#5a5248'; g.fillRect(0, 0, w, h); const bh = h / rows, bw = w / cols;
  for (let r = 0; r < rows; r++) for (let c = -1; c <= cols; c++) { const x = c * bw + (r % 2) * bw / 2 + rnd() * 6, y = r * bh; const k = 0.82 + rnd() * 0.3; const col = new THREE.Color(base).multiplyScalar(k);
    g.fillStyle = '#' + col.getHexString(); g.beginPath(); g.roundRect(x + 4, y + 4, bw - 8, bh - 8, 10); g.fill(); g.fillStyle = 'rgba(255,250,235,0.16)'; g.beginPath(); g.roundRect(x + 8, y + 7, bw - 22, 10, 5); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.roundRect(x + 8, y + bh - 18, bw - 16, 8, 4); g.fill();
    for (let k2 = 0; k2 < 5; k2++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,240'},0.06)`; g.beginPath(); g.ellipse(x + rnd() * bw, y + rnd() * bh, 8 + rnd() * 20, 5 + rnd() * 10, rnd() * 3, 0, 7); g.fill(); } } }, rep);

export function buildWorld() {
  const W = {}; const before = new Set(scene.children);
  const wallMat = new THREE.MeshStandardMaterial({ map: stoneTex('#a89e8c', 10, 6, [6, 4]), roughness: 0.95, side: THREE.BackSide });
  const newelMat = new THREE.MeshStandardMaterial({ map: stoneTex('#b4aa96', 10, 3, [1, 6]), roughness: 0.9 });
  const stepTop = new THREE.MeshStandardMaterial({ map: stoneTex('#c4b8a0', 2, 3, [1, 1]), roughness: 0.9 }), stepFace = std(0x8a8070, { r: 0.95 });
  const H = NSTEPS * RISE + 3;
  // outer curved wall (seen from inside), floor below, ceiling cap
  const wall = mesh(new THREE.CylinderGeometry(R_OUT + 0.05, R_OUT + 0.05, H + 2, 48, 1, true), wallMat, 0, H / 2 - 1, 0); scene.add(wall);
  scene.add(mesh(new THREE.CylinderGeometry(R_IN, R_IN, H + 2, 28), newelMat, 0, H / 2 - 1, 0));
  for (let y = 0.6; y < H; y += 1.6) scene.add(mesh(new THREE.TorusGeometry(R_IN + 0.02, 0.035, 8, 28).rotateX(Math.PI / 2), std(0x9a9080, { r: 0.9 }), 0, y, 0));   // newel bands
  { const f = mesh(new THREE.CircleGeometry(R_OUT + 0.1, 48), stepTop, 0, 0.0, 0, false); f.rotation.x = -Math.PI / 2; scene.add(f); }
  // the steps: stone wedges, every one a slightly different height (the 'uneven steps' gag), front lip darker
  W.steps = [];
  for (let k = 0; k < NSTEPS; k++) { const a0 = A(k) + (STEP_DEG * Math.PI) / 360, a1 = A(k) - (STEP_DEG * Math.PI) / 360, y = (k + 1) * RISE;
    const sh = new THREE.Shape(); sh.moveTo(Math.cos(a0) * R_IN, Math.sin(a0) * R_IN); sh.lineTo(Math.cos(a0) * R_OUT, Math.sin(a0) * R_OUT); sh.absarc(0, 0, R_OUT, a0, a1, true); sh.lineTo(Math.cos(a1) * R_IN, Math.sin(a1) * R_IN); sh.absarc(0, 0, R_IN, a1, a0, false);
    const g = new THREE.ExtrudeGeometry(sh, { depth: RISE + 0.02, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1, curveSegments: 6 }); g.rotateX(Math.PI / 2); g.translate(0, y, 0);
    // ExtrudeGeometry's shape is in x/y, rotated so the shape's y becomes -z: mirror z so angles match A()
    g.scale(1, 1, -1); const m = mesh(g, [stepTop, stepFace], 0, 0, 0); scene.add(m); W.steps.push(m); }
  // arrow slits in the outer wall (light comes in), iron torch brackets with flames
  W.torches = []; const iron = std(0x2a2620, { r: 0.6, m: 0.5 });
  const flameTex = cvTex(128, 256, (g, w, h) => { const gr = g.createRadialGradient(64, 170, 4, 64, 150, 90); gr.addColorStop(0, 'rgba(255,250,210,1)'); gr.addColorStop(0.35, 'rgba(255,190,70,0.95)'); gr.addColorStop(0.7, 'rgba(230,90,20,0.6)'); gr.addColorStop(1, 'rgba(200,40,0,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(64, 10); g.bezierCurveTo(120, 120, 110, 230, 64, 240); g.bezierCurveTo(18, 230, 8, 120, 64, 10); g.fill(); });
  for (const k of [3, 9, 15, 21, 27]) { const a = A(k + 0.5), p = V(Math.cos(a) * (R_OUT - 0.06), (k + 1) * RISE + 1.75, Math.sin(a) * (R_OUT - 0.06)); const T = new THREE.Group(); T.position.copy(p); T.lookAt(0, p.y, 0); scene.add(T);
    T.add(mesh(new THREE.BoxGeometry(0.06, 0.06, 0.28), iron, 0, 0, 0.12)); T.add(mesh(new THREE.CylinderGeometry(0.06, 0.035, 0.12, 10), iron, 0, 0.06, 0.26)); const st = mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.34, 8), std(0x5a3a22), 0, 0.2, 0.26); T.add(st);
    const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); fl.scale.set(0.22, 0.42, 1); fl.position.set(0, 0.52, 0.26); T.add(fl);
    const L = new THREE.PointLight(0xffa850, 6, 7, 1.6); L.position.set(0, 0.5, 0.45); T.add(L); W.torches.push({ T, fl, L, world: p.clone().add(V(-Math.cos(a) * 0.45, 0.5, -Math.sin(a) * 0.45)) }); }
  for (const k of [6, 12, 18, 24]) { const a = A(k), y = (k + 1) * RISE + 1.6; const S = mesh(new THREE.PlaneGeometry(0.16, 0.9), new THREE.MeshBasicMaterial({ color: 0xfff2d0, toneMapped: false }), Math.cos(a) * (R_OUT - 0.02), y, Math.sin(a) * (R_OUT - 0.02), false); S.lookAt(0, y, 0); scene.add(S); }
  // the dent the attacker's sword leaves in the newel (appears on the first CLANG)
  W.dent = new THREE.Group(); scene.add(W.dent);
  const DYN = new Set(); const addDyn = (o) => o && o.traverse((c) => DYN.add(c)); addDyn(W.dent); W.torches.forEach((t) => { addDyn(t.fl); addDyn(t.L); });
  W.bakeable = []; for (const o of scene.children) { if (before.has(o)) continue; o.traverse((c) => { if (c.isMesh && !c.isInstancedMesh && !DYN.has(c)) W.bakeable.push(c); }); }
  return W;
}
