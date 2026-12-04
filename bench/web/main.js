// BENCHMARK (4.8 s): "The defender just pokes him. Boop. Down he goes, taking five friends with him."
// Acting Rig v2 characters (boned, profile views, smears, holds/snaps/overshoot) on a straight castle staircase seen from the side.
import * as THREE from 'three';
import { R as REN, scene, cam, sun, hemi, V, std, mesh, sky, ready, makeComposer, Burst } from '../../web/realkit.js';
import { makeRenderer } from '../../web/studio.js';
import { Rig2, keys, faceAt, EASE, CW, CH, GROUND } from '../../web/rig2.js';
import { TEX } from '../../web/oldtown.js';
export const T0 = 21.6, DURATION = 4.8;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k, sstep = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const RUN = 0.34, RISE = 0.2, NST = 12;
const stepTop = (i) => (i + 1) * RISE, stepX = (i) => (i + 0.5) * RUN;
const slopeY = (x) => (x <= 0 ? 0 : Math.min(NST * RISE, (x / RUN) * RISE + RISE * 0.5));   // smooth line along the step noses
const SLOPE = Math.atan2(RISE, RUN) * 180 / Math.PI;

// ---------------- the set ----------------
const cvTex = (w, h, fn, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
let s0 = 5; const rnd = () => { s0 = (s0 * 16807) % 2147483647; return s0 / 2147483647; };
const stone = (base, rows, cols, rep) => cvTex(1024, 1024, (g, w, h) => { g.fillStyle = '#4a4238'; g.fillRect(0, 0, w, h); const bh = h / rows, bw = w / cols;
  for (let r = 0; r < rows; r++) for (let c = -1; c <= cols; c++) { const x = c * bw + (r % 2) * bw / 2 + rnd() * 6, y = r * bh; const col = new THREE.Color(base).multiplyScalar(0.82 + rnd() * 0.3);
    g.fillStyle = '#' + col.getHexString(); g.beginPath(); g.roundRect(x + 5, y + 5, bw - 10, bh - 10, 12); g.fill(); g.fillStyle = 'rgba(255,250,235,0.15)'; g.beginPath(); g.roundRect(x + 10, y + 8, bw - 26, 10, 5); g.fill(); g.fillStyle = 'rgba(0,0,0,0.14)'; g.beginPath(); g.roundRect(x + 10, y + bh - 20, bw - 20, 8, 4); g.fill(); } }, rep);
let TORCH = [];
function buildSet() {
  const wall = mesh(new THREE.PlaneGeometry(14, 8), new THREE.MeshStandardMaterial({ map: stone('#b0a28a', 9, 5, [3.5, 2]), roughness: 0.95 }), 1.5, 3.2, -0.9, false); scene.add(wall);
  const floor = mesh(new THREE.PlaneGeometry(14, 4), new THREE.MeshStandardMaterial({ map: stone('#8a7e6c', 4, 4, [4, 1.2]), roughness: 0.95 }), 0, 0, 0.6, false); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const top = new THREE.MeshStandardMaterial({ map: stone('#c8baa0', 1, 2, [1, 1]), roughness: 0.9 }), face = std(0x8a7a64, { r: 0.95 });
  for (let i = 0; i < NST; i++) { const h = stepTop(i); const b = mesh(new THREE.BoxGeometry(RUN + 0.02, h, 1.0), [face, face, top, face, face, face], stepX(i), h / 2, -0.38); scene.add(b);
    scene.add(mesh(new THREE.BoxGeometry(RUN + 0.03, 0.03, 1.02), std(0x6a5c4a, { r: 0.9 }), stepX(i), h - 0.015, -0.38)); }
  scene.add(mesh(new THREE.BoxGeometry(2.0, NST * RISE, 1.0), [face, face, top, face, face, face], RUN * NST + 1.0, NST * RISE / 2, -0.38));   // landing at the top
  // arched window with daylight, torches with flames + warm lights, a banner
  const winTex = cvTex(256, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6aa8e8'); gr.addColorStop(1, '#cfe6f6'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; for (const [x, y, r] of [[70, 300, 40], [110, 285, 50], [160, 300, 36], [190, 320, 26]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.fillStyle = '#3a2a1e'; g.fillRect(w / 2 - 8, 0, 16, h); g.fillRect(0, h * 0.45, w, 14); g.strokeStyle = '#5a4634'; g.lineWidth = 26; g.strokeRect(0, 0, w, h); });
  const win = mesh(new THREE.PlaneGeometry(0.7, 1.4), new THREE.MeshBasicMaterial({ map: winTex, toneMapped: false }), 2.4, 3.4, -0.88, false); scene.add(win);
  const flame = cvTex(128, 256, (g) => { const gr = g.createRadialGradient(64, 170, 4, 64, 150, 90); gr.addColorStop(0, 'rgba(255,250,210,1)'); gr.addColorStop(0.35, 'rgba(255,190,70,0.95)'); gr.addColorStop(0.7, 'rgba(230,90,20,0.6)'); gr.addColorStop(1, 'rgba(200,40,0,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(64, 10); g.bezierCurveTo(120, 120, 110, 230, 64, 240); g.bezierCurveTo(18, 230, 8, 120, 64, 10); g.fill(); });
  for (const [x, y] of [[0.4, 1.9], [3.4, 3.4]]) { scene.add(mesh(new THREE.BoxGeometry(0.06, 0.3, 0.06), std(0x2a2620, { m: 0.5 }), x, y, -0.84)); const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: flame, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); f.scale.set(0.2, 0.38, 1); f.position.set(x, y + 0.32, -0.8); scene.add(f);
    const L = new THREE.PointLight(0xffa850, 5, 6, 1.5); L.position.set(x, y + 0.35, -0.4); scene.add(L); TORCH.push({ f, L }); }
  const ban = mesh(new THREE.PlaneGeometry(0.6, 1.3), new THREE.MeshStandardMaterial({ map: cvTex(128, 280, (g, w, h) => { g.fillStyle = '#1e4a8a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8d8a8'; g.beginPath(); g.moveTo(w / 2, 60); g.lineTo(w / 2 + 34, 120); g.lineTo(w / 2, 180); g.lineTo(w / 2 - 34, 120); g.closePath(); g.fill(); g.fillStyle = '#e8d8a8'; g.fillRect(0, h - 16, w, 16); }), roughness: 0.9 }), 1.4, 3.0, -0.86, false); scene.add(ban);
}

// ---------------- the cast (Rig2 cards) ----------------
const CARD_W = 2.6, CARD_H = CARD_W * CH / CW, PIV = (CH - GROUND) / CH;
class Card { constructor(o) { this.rig = new Rig2(o); this.tex = new THREE.CanvasTexture(this.rig.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const g = new THREE.PlaneGeometry(CARD_W, CARD_H); g.translate(0, CARD_H / 2 - PIV * CARD_H, 0); this.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, alphaTest: 0.3, toneMapped: false, color: 0xf4ece0 })); this.m.frustumCulled = false; scene.add(this.m); this.prev = null; }
  set(x, y, z, pose) { this.m.position.set(x, y, z); this.rig.draw(pose, this.prev); this.prev = pose; this.tex.needsUpdate = true; } }
const ATT = new Card({ coat: '#8a2a1a', mustache: true, hatCol: '#8a8f9a' });
const DEF = new Card({ coat: '#1e4a8a', plume: '#f6f2ea', hatCol: '#b8bec8', hair: '#c8642a' });
const FR = ['#7a2418', '#962e1e', '#802816', '#8e2c1c', '#742214'].map((c, i) => new Card({ coat: c, mustache: i % 2 === 0, hatCol: ['#7f848e', '#8a8f9a', '#767b84', '#868b95', '#7c818b'][i] }));
const DUST = new Burst({ n: 18, dur: 0.05, life: 0.6, speed: [0.6, 1.8], dir: [0, 0.6, 0], spread: 1.2, g: -1.5, size: [0.12, 0.3], grow: 1.2, tex: 'smoke', opacity: 0.5, seed: 4 });
const HELM = mesh(new THREE.SphereGeometry(0.11, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), std(0x8a8f9a, { m: 0.6, r: 0.35 }), 0, -9, 0); HELM.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 24), std(0x8a8f9a, { m: 0.6, r: 0.35 }), 0, 0, 0)); scene.add(HELM);

// ---------------- performance ----------------
const T = { boop: 1.68, down: 2.26, tip: 2.44, land: 2.74, hit: [3.0, 3.14, 3.28, 3.42, 3.56], pile: 3.95, helm: 4.3 };
function slideX(x0, t, t0, v0 = 4.2) { if (t < t0) return x0; const u = t - t0; return Math.max(0.05, x0 - v0 * u + 1.2 * u * u); }
function setup(tt) {
  const t = tt; TORCH.forEach((o, i) => { const f = 1 + 0.12 * Math.sin(t * 13 + i * 2); o.f.scale.set(0.2 * f, 0.38 * (2 - f), 1); o.L.intensity = 5 * f; });
  // ======== THE ATTACKER (step 6, facing right, still dazed from 'Wall.') ========
  { const i0 = 6; let x = stepX(i0), y = stepTop(i0), pose;
    const base = keys(t, [
      [0, { yaw: 0.92, aN: [20, 25], aF: [14, 20], lean: 2, headTilt: 4 }],
      [1.0, { yaw: 0.92, headTilt: -6, lean: -2 }, 0.4, 'io'],                                  // watches the tip coming… leans away a hair
      [T.boop + 0.04, { headTilt: -26, lean: -10, sy: 0.95, hatOff: 34, hatRot: -14 }, 0.05, 'snap'],   // BOOP — head snaps back
      [T.boop + 0.3, { headTilt: 2, lean: 0, sy: 1, hatOff: -6, hatRot: 10 }, 0.22, 'back'],   // overshoot, helmet lands crooked over the eyes
      [1.98, { yaw: 0.25 }, 0.08, 'snap'],                                                     // turns to US (beat)
      [T.down, { yaw: 0.9, aN: [2, 0], aF: [2, 0], sy: 1.06, hop: 10, headTilt: -4 }, 0.08, 'back'],     // stiff as a plank
      [T.tip, { rot: -6, hop: 0 }, 0.12, 'io'],
      [T.land, { rot: -(90 + SLOPE), sy: 1 }, 0.3, 'in'],                                      // TIMBER — falls backward
      [T.land + 0.12, { sx: 1.08, sy: 0.9 }, 0.04, 'snap'], [T.land + 0.3, { sx: 1, sy: 1 }, 0.16, 'back'],
      [T.pile, { rot: -90 }, 0.2, 'io'],
    ]);
    const face = faceAt(t, [[0, { eye: 'half', look: [0.4, -0.2], mouth: 'line', brow: 0 }], [0.9, { eye: 'cross', mouth: 'line', brow: 0.4 }], [T.boop, { eye: 'wide', mouth: 'o', mo: 0.4, brow: 1.2, shock: true }],
      [T.boop + 0.3, { eye: 'cross', mouth: 'wavy', brow: 0.8 }], [1.98, { eye: 'half', look: [0, 0], mouth: 'line', brow: 0.1 }], [T.down, { eye: 'tiny', mouth: 'line', brow: 1.5 }],
      [T.land, { eye: 'x', mouth: 'o', mo: 0.6, brow: 1 }], [T.pile, { eye: 'spiral', mouth: 'wavy', brow: 0.6 }]]);
    if (t >= T.land) { x = slideX(stepX(i0), t, T.land + 0.06); const lie = Math.min(1, (x - -1.6) / 0.6); y = x > 0 ? slopeY(x) + 0.02 * Math.abs(Math.sin(x * 18)) : 0; if (t > T.pile) { x = 0.05; y = 0.1 + 5 * 0.13 + 0.05; } }
    pose = { ...base, face: { ...face }, t, hatOff: t > T.land ? 4000 : base.hatOff };   // helmet flies off on the landing (3D helmet takes over)
    ATT.set(x, y, 0.05, pose); }
  // ======== THE DEFENDER (step 9, facing left, smug) ========
  { const i0 = 9; const p = keys(t, [
      [0, { dir: -1, yaw: 0.85, aN: [40, -110], aF: [20, 20], prop: 'sword', propAng: 0, lean: -4 }],
      [0.2, { yaw: 0.35, headTilt: 6 }, 0.12, 'back'],                                              // "The defender" — a smug look to camera
      [0.5, { yaw: 0.85, aN: [60, -40], lean: -8 }, 0.18, 'back'],                                 // "just" — winds up a tiny bit
      [T.boop - 0.06, { aN: [92, -2], lean: 16, headTilt: 10 }, 0.9, 'in'],                       // "pokes him" — slooow reach…
      [T.boop, { aN: [96, 0], lean: 20 }, 0.04, 'snap'],                                           // BOOP
      [T.boop + 0.25, { aN: [70, -20], lean: 4, headTilt: 0 }, 0.2, 'back'],
      [T.down + 0.1, { yaw: 0.3, aN: [40, -110] }, 0.15, 'back'],                                 // watches, to camera
      [4.25, { aF: [160, 20] }, 0.12, 'back'],
    ]);
    const wave = t > 4.25 ? { aF: [150 + 18 * Math.sin(t * 16), 25 * Math.sin(t * 16)] } : {};
    const face = faceAt(t, [[0, { eye: 'half', look: [0.6, 0.2], mouth: 'smirk', brow: 0.5 }], [0.2, { eye: 'half', mouth: 'smirk', brow: 0.8 }], [0.5, { eye: 'open', look: [1, 0.3], mouth: 'smirk', brow: 0.4 }],
      [T.boop, { eye: 'happy', mouth: 'smile', brow: 0.6 }], [T.down + 0.1, { eye: 'open', look: [0, 0], mouth: 'o', mo: 0.2, brow: 1 }], [T.land, { eye: 'closed', mouth: 'teeth', brow: 1 }], [3.6, { eye: 'happy', mouth: 'grin', brow: 0.8 }]]);
    DEF.set(stepX(i0), stepTop(i0), 0.0, { ...p, ...wave, face, t }); }
  // ======== FIVE FRIENDS (steps 5..1), eager, then knocked down one by one ========
  FR.forEach((C, k) => { const i0 = 5 - k, th = T.hit[k]; let x = stepX(i0) - 0.04, y = stepTop(i0);
    const p = keys(t, [
      [0, { dir: 1, yaw: 0.85, aN: [150, -20], aF: [120, -30], prop: k % 2 ? null : 'sword', lean: 4 + k }],
      [T.boop + 0.1 + k * 0.03, { yaw: 0.5, aN: [100, -40], hop: 8 }, 0.08, 'back'], [T.boop + 0.3, { hop: 0 }, 0.12, 'io'],
      [th - 0.16, { yaw: 0.9, aN: [150, 30], aF: [150, -30], lean: -8, sy: 1.05 }, 0.08, 'back'],      // sees it coming — arms up
      [th + 0.22, { rot: -(90 + SLOPE), sy: 1 }, 0.22, 'in'],
      [T.pile + 0.08 * k, { rot: -90 }, 0.2, 'io'],
    ]);
    const face = faceAt(t, [[0, { eye: 'open', look: [1, -0.6], mouth: 'teeth', brow: -0.8 }], [T.boop + 0.1, { eye: 'wide', look: [1, -0.6], mouth: 'o', mo: 0.3, brow: 1 }], [th - 0.16, { eye: 'tiny', mouth: 'scream', mo: 0.7, brow: 1.6, shock: true }], [th + 0.2, { eye: 'x', mouth: 'o', brow: 1 }], [T.pile + 0.3, { eye: k % 2 ? 'spiral' : 'x', mouth: 'wavy' }]]);
    if (t >= th) { x = slideX(stepX(i0), t, th + 0.08, 3.6); y = x > 0 ? slopeY(x) : 0; if (t > T.pile + 0.05 * k) { x = 0.05 + 0.03 * k; y = 0.1 + k * 0.13; } }
    C.set(x, y, 0.2 + k * 0.05, { ...p, face, t }); });
  // the attacker lands on TOP of the pile at the end
  if (t > T.pile) ATT.m.position.z = 0.6;
  // ======== the helmet: flies off on the landing, spins, lands on the pile top (clang) ========
  { const a = V(stepX(6) - 0.5, stepTop(6) + 0.3, 0.3), b = V(-0.75, 0.1 + 6 * 0.13 + 0.3, 0.7); if (t >= T.land) { const u = clamp((t - T.land) / (T.helm - T.land), 0, 1); HELM.position.copy(a.clone().lerp(b, u).add(V(0, Math.sin(Math.PI * u) * 1.4, 0))); HELM.rotation.set(u * 9, 0, u * 14 * (1 - u)); if (u >= 1) { const bb = Math.exp(-(t - T.helm) * 9) * Math.abs(Math.sin((t - T.helm) * 30)) * 0.08; HELM.position.y += bb; HELM.rotation.set(0, 0, 0.3); } } else HELM.position.y = -9; }
  DUST.update(t, T.land, () => V(stepX(5), stepTop(5) + 0.05, 0.4), 0, t > T.land && t < T.land + 0.8);
}

// ---------------- camera ----------------
const Kc = (t0, pos, look, fov) => ({ t0, pos, look, fov });
const CAM = [
  Kc(0.0, V(2.7, 2.3, 6.2), V(2.7, 2.3, 0), 30),                       // two-shot: the defender above, the attacker below
  Kc(1.45, V(2.75, 2.45, 4.6), V(2.75, 2.45, 0), 30),                  // creeping in for the poke
  Kc(T.boop + 0.02, V(2.75, 2.55, 3.7), V(2.75, 2.55, 0), 30),         // BOOP close
  Kc(T.tip + 0.05, V(2.4, 2.3, 4.6), V(2.4, 2.2, 0), 32),              // he stiffens… TIMBER
  Kc(3.3, V(1.1, 1.3, 6.4), V(1.1, 1.2, 0), 40),                       // the dominoes
  Kc(T.pile, V(-0.4, 0.95, 5.2), V(-0.4, 0.85, 0), 40),                 // the pile at the bottom
  Kc(4.8, V(-0.3, 1.05, 5.8), V(-0.3, 0.95, 0), 40),
];
function camAt(t) { let i = 0; while (i < CAM.length - 1 && t >= CAM[i + 1].t0) i++; const A = CAM[i], B = CAM[Math.min(CAM.length - 1, i + 1)];
  const u = B === A ? 0 : clamp((t - A.t0) / (B.t0 - A.t0), 0, 1), fast = i === 1 ? EASE.in(u) : i === 2 ? EASE.out(u) : EASE.io(u);
  const pos = A.pos.clone().lerp(B.pos, fast), look = A.look.clone().lerp(B.look, fast);
  for (const h of [T.boop, T.land, T.pile]) { const d = t - h; if (d > 0 && d < 0.35) { const a = 0.035 * Math.exp(-d * 12); pos.x += a * Math.sin(d * 80); pos.y += a * Math.cos(d * 70); } }
  return { pos: pos.toArray(), look: look.toArray(), fov: lerp(A.fov, B.fov, fast), roll: 0 }; }
const composer = makeComposer({ sat: 1.28, con: 1.1, bloom: 0.15 });
const look = () => { sun.intensity = 1.4; sun.color.set(0xfff0d8); hemi.intensity = 0.9; hemi.color.set(0xe8dcc8); hemi.groundColor.set(0x5a4a3a); REN.toneMapping = THREE.NeutralToneMapping; REN.toneMappingExposure = 1.0; composer.grade.uniforms.uTint.value.set(1.04, 0.99, 0.93); };
makeRenderer({ CINE: { shots: [{ t0: 0 }] }, camOf: (i, t) => camAt(t), setup: (t) => setup(t), fx: () => {}, look, composer, DURATION, minY: -5, dis: 0.01, dissolveZoom: 0 });
window.__camAt = (f) => ({ ...camAt(f / 30), shot: 0 });
(async () => { await sky('kloofendal_48d_partly_cloudy_puresky', { env: 0.3 }); buildSet(); await ready(); window.ready = true; })();
