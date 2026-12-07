// DEMO (7.3 s): "One castle lord took it even further. His whole family was left-handed, so he built his staircase the other way. Surprise!"
// The user's OWN characters (their art, cut by tools/cut_cast.py) animated with the sprite rig: snappy poses, hops, head pops, new expressions.
import * as THREE from 'three';
import { R as REN, scene, cam, sun, hemi, V, std, mesh, sky, ready, makeComposer } from '../../web/realkit.js';
import { makeRenderer } from '../../web/studio.js';
import { CharRig, keys, faceAt, EASE, RW, RH, CX, FY } from '../../web/crig.js';
import { ENERGY } from '../../stairs/web/energy.js';
export const T0 = 33.3, DURATION = 7.3;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k, sstep = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const pop = (t, list) => { let tilt = 0, nod = 0; for (const [t0, d = 1, k = 1] of list) { const u = t - t0; if (u < 0 || u > 0.7) continue; const s = Math.exp(-u * 7) * Math.sin(u * 18 + 0.3) * k; tilt += d * 9 * s; nod -= 10 * s; } return { headTilt: tilt, headNod: nod }; };
const blink = (t, seed) => ((t * 0.37 + seed) % 1) < 0.035;

// ---------------- the set: stone hall + a staircase that can flip ----------------
const cvTex = (w, h, fn, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
let s0 = 5; const rnd = () => { s0 = (s0 * 16807) % 2147483647; return s0 / 2147483647; };
const stone = (base, rows, cols, rep) => cvTex(1024, 1024, (g, w, h) => { g.fillStyle = '#4a4238'; g.fillRect(0, 0, w, h); const bh = h / rows, bw = w / cols;
  for (let r = 0; r < rows; r++) for (let c = -1; c <= cols; c++) { const x = c * bw + (r % 2) * bw / 2 + rnd() * 6, y = r * bh; const col = new THREE.Color(base).multiplyScalar(0.84 + rnd() * 0.28);
    g.fillStyle = '#' + col.getHexString(); g.beginPath(); g.roundRect(x + 5, y + 5, bw - 10, bh - 10, 12); g.fill(); g.fillStyle = 'rgba(255,250,235,0.15)'; g.beginPath(); g.roundRect(x + 10, y + 8, bw - 26, 10, 5); g.fill(); } }, rep);
let STAIRS, TORCH = [];
function buildSet() {
  scene.add(mesh(new THREE.PlaneGeometry(16, 9), new THREE.MeshStandardMaterial({ map: stone('#b0a28a', 9, 5, [4, 2.2]), roughness: 0.95 }), 0.5, 3.5, -1.2, false));
  const fl = mesh(new THREE.PlaneGeometry(16, 6), new THREE.MeshStandardMaterial({ map: stone('#8a7e6c', 4, 4, [5, 2]), roughness: 0.95 }), 0.5, 0, 1.5, false); fl.rotation.x = -Math.PI / 2; scene.add(fl);
  STAIRS = new THREE.Group(); STAIRS.position.set(2.6, 0, -0.75); scene.add(STAIRS);
  const top = new THREE.MeshStandardMaterial({ map: stone('#c8baa0', 1, 2, [1, 1]), roughness: 0.9 }), face = std(0x8a7a64, { r: 0.95 });
  for (let i = 0; i < 11; i++) { const h = (i + 1) * 0.2; STAIRS.add(mesh(new THREE.BoxGeometry(0.34, h, 0.8), [face, face, top, face, face, face], -1.7 + i * 0.34, h / 2, 0)); STAIRS.add(mesh(new THREE.BoxGeometry(0.35, 0.03, 0.82), std(0x6a5c4a), -1.7 + i * 0.34, h - 0.015, 0)); }
  STAIRS.add(mesh(new THREE.BoxGeometry(0.06, 2.4, 0.06), std(0x5a3a22), -1.75, 1.2, 0.42)); const rail = mesh(new THREE.BoxGeometry(4.0, 0.06, 0.06), std(0x5a3a22), 0.0, 2.15, 0.42); rail.rotation.z = Math.atan2(0.2, 0.34); rail.position.y = 1.7; STAIRS.add(rail);
  const win = mesh(new THREE.PlaneGeometry(0.8, 1.4), new THREE.MeshBasicMaterial({ map: cvTex(256, 448, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6aa8e8'); gr.addColorStop(1, '#cfe6f6'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; for (const [x, y, r] of [[70, 280, 40], [110, 265, 50], [160, 280, 36]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.fillStyle = '#3a2a1e'; g.fillRect(w / 2 - 8, 0, 16, h); g.fillRect(0, h * 0.45, w, 14); g.strokeStyle = '#5a4634'; g.lineWidth = 26; g.strokeRect(0, 0, w, h); }), toneMapped: false }), -1.3, 3.0, -1.18, false); scene.add(win);
  const ban = (x, col) => scene.add(mesh(new THREE.PlaneGeometry(0.7, 1.5), new THREE.MeshStandardMaterial({ map: cvTex(128, 280, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); g.fillStyle = '#e8c860'; g.beginPath(); g.moveTo(w / 2, 50); g.lineTo(w / 2 + 34, 110); g.lineTo(w / 2, 170); g.lineTo(w / 2 - 34, 110); g.closePath(); g.fill(); g.fillRect(0, h - 16, w, 16); }), roughness: 0.9 }), x, 3.3, -1.16, false));
  ban(-2.6, '#a8282a'); ban(0.2, '#a8282a');
  const flame = cvTex(128, 256, (g) => { const gr = g.createRadialGradient(64, 170, 4, 64, 150, 90); gr.addColorStop(0, 'rgba(255,250,210,1)'); gr.addColorStop(0.35, 'rgba(255,190,70,0.95)'); gr.addColorStop(0.7, 'rgba(230,90,20,0.6)'); gr.addColorStop(1, 'rgba(200,40,0,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(64, 10); g.bezierCurveTo(120, 120, 110, 230, 64, 240); g.bezierCurveTo(18, 230, 8, 120, 64, 10); g.fill(); });
  for (const x of [-2.0, 1.2]) { scene.add(mesh(new THREE.BoxGeometry(0.06, 0.3, 0.06), std(0x2a2620, { m: 0.5 }), x, 2.2, -1.14)); const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: flame, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); f.scale.set(0.2, 0.38, 1); f.position.set(x, 2.52, -1.1); scene.add(f); const L = new THREE.PointLight(0xffa850, 5, 6, 1.5); L.position.set(x, 2.55, -0.7); scene.add(L); TORCH.push({ f, L }); }
}

// ---------------- the cast (the user's characters on cards) ----------------
const K = 1.85 / 900;   // metres per source pixel
class Card { constructor(rig) { this.rig = rig; this.tex = new THREE.CanvasTexture(rig.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const geo = new THREE.PlaneGeometry(RW * K, RH * K); geo.translate(0, (FY - RH / 2) * K, 0);   // feet (canvas y = FY) at y = 0
    this.m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, alphaTest: 0.3, toneMapped: false, color: 0xf6f1ea })); this.m.frustumCulled = false; scene.add(this.m); }
  set(x, z, pose) { this.m.position.set(x, 0, z); this.rig.draw(pose); this.tex.needsUpdate = true; } }
let KING, VIZ, TINK, FARM;

// ---------------- performance (t = story time) ----------------
const E = (t) => ENERGY[Math.min(ENERGY.length - 1, Math.max(0, Math.round(t * 30)))] || 0;
function setup(t) {
  TORCH.forEach((o, i) => { const f = 1 + 0.12 * Math.sin(t * 13 + i * 2); o.f.scale.set(0.2 * f, 0.38 * (2 - f), 1); o.L.intensity = 5 * f; });
  // the staircase flips on "the other way" (snap of the fingers)
  { const u = clamp((t - 38.78) / 0.32, 0, 1); STAIRS.scale.x = Math.cos(Math.PI * EASE.io(u)); STAIRS.position.y = 0.25 * Math.sin(Math.PI * u); }
  // ======== the castle lord (the king) ========
  { const walk = t < 33.9 ? 1 : 0, ph = t * 15, xk = lerp(2.6, 0.55, EASE.out(clamp((t - 33.25) / 0.6, 0, 1)));
    const p = keys(t, [
      [33.2, { armL: [25, 20], armR: [25, 20], lean: -3 }],
      [33.9, { armL: [40, -125], armR: [40, -125], lean: -6, sy: 1.04 }, 0.12, 'back'],                // plants: hands on hips, chest out
      [34.3, { crouch: 0.25, armR: [60, -60], sy: 0.96 }, 0.1, 'io'],                                    // anticipation
      [34.42, { crouch: 0, armR: [172, 2], hop: 26, sy: 1.06 }, 0.07, 'snap'],                          // "took it" — finger UP
      [34.6, { hop: 0, sy: 1 }, 0.12, 'back'],
      [34.74, { armR: [150, -10], lean: 8 }, 0.1, 'back'], [34.96, { armR: [165, 5], lean: 10 }, 0.1, 'back'],   // "even further"
      [35.4, { armR: [40, -125], armL: [40, -125], lean: 0 }, 0.18, 'io'],
      [36.3, { crouch: 0.2 }, 0.1, 'io'], [36.42, { crouch: 0, armL: [168, -8], hop: 30 }, 0.07, 'snap'], [36.62, { hop: 0 }, 0.12, 'back'],   // LEFT hand up
      [37.12, { armL: [40, -125], armR: [92, 0], lean: 8 }, 0.14, 'back'],                             // "so he built" — points at the stairs
      [37.66, { armR: [70, -95], armL: [70, -95], lean: 4 }, 0.12, 'back'],                            // rubs his hands
      [38.36, { armR: [125, -70], armL: [40, -125] }, 0.1, 'io'], [38.46, { armR: [105, -20], sy: 1.03 }, 0.05, 'snap'],   // SNAP
      [39.0, { armR: [40, -125], sy: 1 }, 0.25, 'io'],
      [39.62, { crouch: 0.3, armL: [60, -40], armR: [60, -40], sy: 0.94 }, 0.1, 'io'],                 // anticipation…
      [39.76, { crouch: 0, armL: [135, -25], armR: [135, 25], hop: 40, sy: 1.08 }, 0.07, 'snap'],     // SURPRISE! jazz hands
      [40.05, { hop: 0, sy: 1 }, 0.14, 'back'],
    ]);
    if (walk) { p.legL = [22 * Math.sin(ph), 12]; p.legR = [-22 * Math.sin(ph), 12]; p.hop = (p.hop || 0) + 10 * Math.abs(Math.sin(ph)); }
    if (t > 39.76) { const j = Math.sin(t * 34) * 9; p.armL = [p.armL[0] + j, p.armL[1]]; p.armR = [p.armR[0] - j, p.armR[1]]; }
    const talk = t > 39.7 && t < 40.45;
    let face = faceAt(t, [[33.2, null], [33.9, { eye: 'lid', mouth: 'smirk', brow: 0.3 }], [34.4, { eye: 'dot', mouth: 'smile', brow: 0.9 }], [35.4, { eye: 'lid', mouth: 'smirk', brow: 0.4 }],
      [36.42, { eye: 'happy', mouth: 'grin', brow: 0.6 }], [37.12, { eye: 'lid', look: [1, 0], mouth: 'smirk', brow: -0.4 }], [37.66, { eye: 'lid', mouth: 'grin', brow: -0.8 }], [38.46, { eye: 'happy', mouth: 'smirk', brow: 0.5 }],
      [39.62, { eye: 'wide', mouth: 'o', mo: 0.3, brow: 0.8 }], [39.76, { eye: 'happy', mouth: 'grin', brow: 1 }]]);
    if (talk) face = { eye: 'happy', mouth: 'talk', mo: clamp(E(t) * 1.6, 0.15, 1), brow: 1 };
    if (face && face.eye !== 'happy' && blink(t, 0.1)) face = { ...face, eye: 'closed' };
    KING.set(xk, 0.3, { ...p, face, ...pop(t, [[33.9, 1, 0.8], [34.42, -1, 1.2], [36.42, 1, 1], [37.12, -1, 0.7], [38.46, 1, 1], [39.76, -1, 1.4]]) }); }
  // ======== his whole family: they hop in one by one, all LEFT-handed ========
  [[VIZ, 35.48, -0.12, 0.1, 0.33], [TINK, 35.62, -0.72, -0.05, 0.71], [FARM, 35.86, -1.3, 0.0, 0.52]].forEach(([C, tin, x, z, sd], i) => {
    const u = clamp((t - (tin - 0.28)) / 0.28, 0, 1), inX = lerp(-3.6, x, EASE.out(u)), hopIn = Math.sin(Math.PI * u) * 60;
    const p = keys(t, [
      [tin - 0.3, { armL: [150, -20], armR: [150, 20], lean: -6 }],
      [tin + 0.02, { armL: [40, -125], armR: [25, 15], lean: 0, sy: 0.94 }, 0.06, 'snap'], [tin + 0.2, { sy: 1 }, 0.12, 'back'],
      [36.3 + i * 0.02, { crouch: 0.2 }, 0.1, 'io'], [36.42 + i * 0.03, { crouch: 0, armL: [168, -8], hop: 26 }, 0.07, 'snap'], [36.62 + i * 0.03, { hop: 0 }, 0.12, 'back'],
      [37.12, { armL: [40, -125], armR: [25, 15] }, 0.2, 'io'],
      [38.86 + i * 0.05, { armL: [120, -40], armR: [120, 40], lean: -10, sy: 1.06, hop: 14 }, 0.07, 'snap'], [39.1, { hop: 0, sy: 1 }, 0.12, 'back'],   // the stairs flip — shock
      [39.8, { armL: [150, -20], armR: [150, 20], lean: 0, hop: 20 }, 0.08, 'snap'], [40.05, { hop: 0 }, 0.12, 'back'],                                // cheer on "Surprise"
    ]);
    if (t > 36.42 && t < 37.0) p.armL = [p.armL[0] + 12 * Math.sin(t * 22 + i), p.armL[1] + 14 * Math.sin(t * 22 + i)];   // waving the left hand
    let face = faceAt(t, [[0, null], [tin, { eye: 'dot', mouth: 'smile', brow: 0.4 }], [36.42, { eye: 'happy', mouth: 'grin', brow: 0.6 }], [37.12, null], [38.86, { eye: 'wide', look: [1, 0], mouth: 'o', mo: 0.5, brow: 1.2 }], [39.8, { eye: 'happy', mouth: 'grin', brow: 0.8 }]]);
    if (face && face.eye === 'dot' && blink(t, sd)) face = { ...face, eye: 'closed' };
    C.set(inX, z, { ...p, hop: (p.hop || 0) + (u < 1 ? hopIn : 0), face, ...pop(t, [[tin, 1, 1], [36.42 + i * 0.03, -1, 1], [38.86, 1, 1.3]]) }); });
}

// ---------------- camera ----------------
const CAM = [
  [33.3, V(1.2, 1.5, 7.4), V(1.0, 1.25, 0), 34],
  [34.3, V(0.9, 1.45, 6.0), V(0.8, 1.3, 0), 32],
  [35.4, V(-0.35, 1.5, 8.4), V(-0.35, 1.25, 0), 38],     // the family hops in
  [36.9, V(-0.35, 1.5, 8.2), V(-0.35, 1.25, 0), 38],
  [37.8, V(0.05, 1.7, 9.6), V(0.05, 1.5, 0), 40],        // the family + the staircase
  [39.2, V(0.05, 1.6, 9.4), V(0.05, 1.4, 0), 40],
  [39.75, V(0.6, 1.55, 4.3), V(0.55, 1.5, 0), 34],     // SURPRISE close
  [40.6, V(0.6, 1.55, 4.0), V(0.55, 1.5, 0), 34],
];
function camAt(t) { let i = 0; while (i < CAM.length - 2 && t >= CAM[i + 1][0]) i++; const [a, P0, L0, f0] = CAM[i], [b, P1, L1, f1] = CAM[i + 1]; const u = clamp((t - a) / (b - a), 0, 1), k = i === 5 ? EASE.in(u) : EASE.io(u);
  const pos = P0.clone().lerp(P1, k), look = L0.clone().lerp(L1, k); for (const h of [34.42, 38.8, 39.76]) { const d = t - h; if (d > 0 && d < 0.3) { const am = 0.03 * Math.exp(-d * 12); pos.x += am * Math.sin(d * 80); pos.y += am * Math.cos(d * 70); } }
  return { pos: pos.toArray(), look: look.toArray(), fov: lerp(f0, f1, k), roll: 0 }; }
const composer = makeComposer({ sat: 1.2, con: 1.06, bloom: 0.12 });
const look = () => { sun.intensity = 1.3; sun.color.set(0xfff0d8); hemi.intensity = 1.0; hemi.color.set(0xeadfcc); hemi.groundColor.set(0x5a4a3a); REN.toneMapping = THREE.NeutralToneMapping; REN.toneMappingExposure = 1.0; composer.grade.uniforms.uTint.value.set(1.03, 1.0, 0.95); };
makeRenderer({ CINE: { shots: [{ t0: 0 }] }, camOf: (i, tr) => camAt(tr + T0), setup: (tr) => setup(tr + T0), fx: () => {}, look, composer, DURATION, minY: -5, dis: 0.01, dissolveZoom: 0 });
window.__camAt = (f) => ({ ...camAt(f / 30 + T0), shot: 0 });
(async () => {
  KING = new Card(new CharRig({ body: 'tunic', col: '#b52a32', hat: 'crown', hatCol: '#e0a632', goatee: 1, collar: '#e0a632', face0: { eye: 'lid', mouth: 'flat', brow: -0.3 } }));
  VIZ = new Card(new CharRig({ body: 'tunic', col: '#6a3e66', sash: '#c8a048', hat: 'turban', hatCol: '#86587e', goatee: 1, face0: { eye: 'lid', mouth: 'smirk', brow: 0.2 } }));
  TINK = new Card(new CharRig({ body: 'vest', col: '#6a8a5a', shirt: '#f2ead8', buttons: '#e0b040', hat: 'bowler', hatCol: '#8a5a32', band: '#5a3a22', glasses: 1, stache: 'small', face0: { eye: 'dot', mouth: 'flat' } }));
  FARM = new Card(new CharRig({ body: 'overalls', col: '#2e5a7e', shirt: '#f2e6c8', hat: 'flatcap', hatCol: '#d8743a', hair: 'bangs', face0: { eye: 'dot', mouth: 'smile' } }));
  await sky('kloofendal_48d_partly_cloudy_puresky', { env: 0.3 }); buildSet(); await ready(); window.ready = true; })();
