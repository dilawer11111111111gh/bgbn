// THE BRIDGE (Grumbleton, 46 s) — golf-v6 method on the user's own voice: every line gets its action, the camera picks the
// shot size the beat needs (drone / wide / low / medium / close / extreme close), characters act with big "psycho" energy,
// the dialogue words ("boom, boom", "left, right", "stop marching! everybody walk badly!") are lip-synced by the speaker.
import * as THREE from 'three';
import { R, scene, cam, sun, V, std, mesh, sky, ready, Burst, PT, makeComposer, loadModels } from '../../web/realkit.js';
import { Cine } from '../../web/cine.js';
import { Flat2D } from '../../web/flat2d.js';
import { POSE } from '../../web/roles.js';
import { sstep, clamp, lerp } from '../../web/motion.js';
import { installActing, keys, faceK, makeSky, dynamicCam, makeRenderer, makeAccents, withAccent, makeLip, EZ } from '../../web/studio.js';
import { WORDS } from './words.js';
import { ENERGY } from './energy.js';
import { RIVER, HALF, buildWorld, banner } from './world.js';
import { KING_O, CAPTAIN_O, DRUMMER_O, SOLDIER_O, FARMER_O, TOWN_O } from './cast.js';
export const DURATION = 46.26;
const W = (t, a, b) => t >= a && t < b;
const P = (k) => (typeof POSE[k] === 'function' ? POSE[k](Flat2D.T || 0) : POSE[k]);
const LIP = makeLip(ENERGY);
const swingK = (t, t0, per) => { const u = (((t - t0) / per) % 1 + 1) % 1; return u < 0.72 ? EZ.out(u / 0.72) : 1 - ((u - 0.72) / 0.28) ** 2; };   // 1 = top of the swing, 0 = the hit (hits at t0 + n*per)
// the march: one stomp every BEAT seconds, locked to the voice ("Left" 11.58, "right" 12.32, "left" 13.16, "right" 14.0)
const BEAT = 0.81, B0 = 11.58, beatPh = (t) => (t - B0) / BEAT, onBeat = (t, w = 0.09) => { const f = beatPh(t) - Math.floor(beatPh(t)); return f < w / BEAT; };
// bridge bounce amplitude (metres at mid-span): builds with the march, peaks, dies when the army waddles
const AMP = (t) => t < 11.4 ? 0 : t < 25.0 ? 0.03 + 0.12 * sstep(11.6, 14.7, t) + 0.33 * sstep(14.7, 16.4, t) + 0.25 * sstep(16.4, 18.0, t) + 0.3 * sstep(18.0, 22.0, t) : t < 30.0 ? 1.03 * Math.exp(-(t - 25.0) * 1.15) * (1 - sstep(29.4, 29.9, t)) : W(t, 38.78, 41.4) ? 0.15 + 0.75 * sstep(38.9, 41.2, t) : W(t, 41.38, 42.18) ? 0.9 : W(t, 31.62, 32.98) ? 0.12 : 0;
const deckNow = (t) => -AMP(t) * Math.cos(2 * Math.PI * beatPh(t));

// =================== CAST ===================
installActing();
const K = { scene, res: 2.4, wide: true, headroom: 420 }, K2 = { scene, res: 1.5, wide: true, headroom: 420 };
const KING = new Flat2D({ ...K, ...KING_O }), CAPT = new Flat2D({ ...K, ...CAPTAIN_O }), DRUM = new Flat2D({ ...K, ...DRUMMER_O });
const ACC = makeAccents(WORDS, ENERGY); [KING, CAPT, DRUM].forEach((C, i) => { const u0 = C.update.bind(C); C.update = (pose, c) => u0(pose.noAcc !== false ? pose : withAccent(pose, ACC(Flat2D.T || 0, pose.acc ?? 1, i)), c); });
const FARM = [0, 1, 2].map((k) => new Flat2D({ ...K2, ...FARMER_O(k) }));
const TOWN = Array.from({ length: 10 }, (_, k) => new Flat2D({ ...K2, ...TOWN_O(k) }));
const FERRYMAN = new Flat2D({ ...K2, ...TOWN_O(3), hat: 'flat', hatCol: '#5a4a3a' });
const PEOPLE = [KING, CAPT, DRUM, ...FARM, ...TOWN, FERRYMAN];
const hide = (c) => { c.mesh.visible = false; c.mesh.rotation.z = 0; if (c.shadow) { c.shadow.visible = false; c.shadow.scale.set(1, 1, 1); } };
const toCam = (C, d, camPos) => { const v = V(camPos.x - C.pos.x, 0, camPos.z - C.pos.z).normalize().multiplyScalar(d); C.mesh.position.add(v); };
const toCamObj = (o, d, camPos) => { const v = V(camPos.x - o.position.x, 0, camPos.z - o.position.z).normalize().multiplyScalar(d); o.position.add(v); };
const lip = (t, f) => ({ ...f, mouth: LIP(t), lip: true });

// ---- the army: 200 soldiers = 4 drawn soldier "templates" shared by instanced cards (in step they ARE identical) ----
const NS = 200, NT = 4, TPL = Array.from({ length: NT }, (_, k) => new Flat2D({ ...K2, ...SOLDIER_O(k) }));
let ARMY = [], ASH;
function buildArmy() {
  ARMY = TPL.map((T) => { const im = new THREE.InstancedMesh(T.mesh.geometry, T.mesh.material, NS / NT); im.frustumCulled = false; im.count = 0; scene.add(im); return im; });
  ASH = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.8, 0.34).rotateX(-Math.PI / 2), TPL[0].shadow.material, NS); ASH.renderOrder = -5; ASH.frustumCulled = false; ASH.count = 0; scene.add(ASH);
}
const AM = new THREE.Matrix4(), AQ = new THREE.Quaternion(), AE = new THREE.Euler(0, 0, 0, 'YXZ'), AS = V(1, 1, 1), AP = V();
// place(i) -> { x, z, y, tilt } or null; pose(k) -> pose for template k
function army(t, camPos, place, pose) {
  TPL.forEach((T, k) => { T.place(0, -50, 0); T.update({ e: 0, noIdle: true, noAcc: true, ...pose(k) }, camPos); hide(T); });
  const cnt = new Array(NT).fill(0); let ns = 0;
  for (let i = 0; i < NS; i++) { const p = place(i); if (!p) continue; const k = i % NT, im = ARMY[k]; AE.set(0, Math.atan2(camPos.x - p.x, camPos.z - p.z), p.tilt || 0); AQ.setFromEuler(AE); AP.set(p.x, p.y, p.z); AM.compose(AP, AQ, AS); im.setMatrixAt(cnt[k]++, AM);
    if (p.shadow !== false) { AP.set(p.x, p.ground ?? p.y, p.z).add(V(0, 0.015, 0)); AM.compose(AP, new THREE.Quaternion(), V(1 - Math.min(0.5, (p.y - (p.ground ?? p.y)) * 0.6), 1, 1)); ASH.setMatrixAt(ns++, AM); } }
  ARMY.forEach((im, k) => { im.count = cnt[k]; im.instanceMatrix.needsUpdate = true; }); ASH.count = ns; ASH.instanceMatrix.needsUpdate = true;
}
const armyOff = () => { ARMY.forEach((im) => (im.count = 0)); ASH.count = 0; };
// column formation: rows of 4 behind the leaders; front(t) = x of the captain
const ROWZ = [-1.35, -0.45, 0.45, 1.35];
const front = (t) => (t < 9.84 ? -21 : t < 14.72 ? -21 + 1.75 * (t - 9.84) : 1.6 + 0.48 * (t - 14.72));
const colPos = (i, fx) => ({ x: fx - 1.5 - Math.floor(i / 4) * 0.85, z: ROWZ[i % 4] });

// =================== WORLD + PROPS ===================
let PBOX, Wd, DRUMG, STICKS = [], RINGS = [], PENG, LEAF, DOTS, STOMPS = [], RESO, CANNONS = [];
function build() {
  Wd = buildWorld(); buildArmy();
  DRUMG = new THREE.Group(); { const body = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.36, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0xc8202a, roughness: 0.45, side: THREE.DoubleSide }));
    DRUMG.add(body); for (const y of [-0.18, 0.18]) { DRUMG.add(mesh(new THREE.TorusGeometry(0.3, 0.025, 8, 32), std(0xdfe4ea, { m: 0.8, r: 0.3 }), 0, y, 0).rotateX(Math.PI / 2)); }
    const skin = mesh(new THREE.CircleGeometry(0.29, 28), std(0xf6f0e0, { r: 0.6 }), 0, 0.181, 0); skin.rotation.x = -Math.PI / 2; DRUMG.add(skin);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, b = a + Math.PI / 8; const z = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 4), std(0xf6f0e0), Math.cos(a) * 0.305, 0, Math.sin(a) * 0.305); z.rotation.set(0.6 * Math.cos(b), 0, 0.6 * Math.sin(b)); DRUMG.add(z); } } scene.add(DRUMG);
  for (let i = 0; i < 2; i++) { const s = new THREE.Group(); s.add(mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.42, 8), std(0xd8b080), 0, -0.21, 0)); s.add(mesh(new THREE.SphereGeometry(0.03, 10, 8), std(0xf6f0e0), 0, -0.42, 0)); scene.add(s); STICKS.push(s); }
  for (let i = 0; i < 3; i++) { const r = mesh(new THREE.RingGeometry(0.9, 1.0, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }), 0, 0, 0, false); r.renderOrder = 8; scene.add(r); RINGS.push(r); }
  { const c = document.createElement('canvas'); c.width = 128; c.height = 160; const g = c.getContext('2d'); g.lineWidth = 5; g.strokeStyle = '#1a1410';
    g.fillStyle = '#1e2228'; g.beginPath(); g.ellipse(64, 86, 42, 62, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#f6f4ee'; g.beginPath(); g.ellipse(64, 98, 28, 48, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; for (const x of [52, 76]) { g.beginPath(); g.arc(x, 52, 9, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#111'; g.beginPath(); g.arc(x + 2, 53, 4, 0, 7); g.fill(); g.fillStyle = '#fff'; }
    g.fillStyle = '#f2a02a'; g.beginPath(); g.moveTo(56, 64); g.lineTo(72, 64); g.lineTo(64, 76); g.closePath(); g.fill(); g.stroke(); for (const x of [46, 82]) { g.beginPath(); g.ellipse(x, 150, 14, 6, 0, 0, 7); g.fill(); g.stroke(); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; PENG = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true })); PENG.center.set(0.5, 0); PENG.scale.set(0.75, 0.95, 1); scene.add(PENG); }
  { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#e8862a'; g.strokeStyle = '#6a3a1a'; g.lineWidth = 3; g.beginPath(); g.ellipse(32, 32, 26, 14, 0.6, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(12, 46); g.lineTo(52, 18); g.stroke();
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; LEAF = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true })); LEAF.scale.set(0.3, 0.3, 1); scene.add(LEAF); }
  DOTS = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: 0x5ae0ff, transparent: true, opacity: 0.95, depthTest: false }), 48); DOTS.renderOrder = 9; DOTS.frustumCulled = false; scene.add(DOTS);
  for (let i = 0; i < 6; i++) { const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color: 0x2a8aff, transparent: true, depthTest: false }); g.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 1, 10), m, 0, 0.5, 0, false)); g.add(mesh(new THREE.ConeGeometry(0.24, 0.42, 14), m, 0, -0.1, 0, false).rotateX(Math.PI)); g.children.forEach((c) => (c.renderOrder = 9)); scene.add(g); STOMPS.push(g); }
  RESO = banner('RESONANCE', 7.4, 1.4, '#2a5ab8', '#ffffff', null, '#f6f0e0'); scene.add(RESO);
  PBOX = new THREE.Group(); { PBOX.add(mesh(new THREE.BoxGeometry(1.0, 0.62, 0.62), std(0xc8302a, { r: 0.5 }))); const lb = banner('PARADE!', 0.92, 0.36, '#f6d84a', '#c8202a', null, '#2a1810'); lb.position.z = 0.32; PBOX.add(lb); PBOX.add(mesh(new THREE.BoxGeometry(1.02, 0.1, 0.64), std(0xf6d84a), 0, 0, 0)); PBOX.add(mesh(new THREE.BoxGeometry(0.1, 0.64, 0.64), std(0xf6d84a), 0, 0, 0)); } scene.add(PBOX);
  for (const s of [-1, 1]) { const c = new THREE.Group(); c.add(mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.2, 14), std(0x3a3e46, { m: 0.8, r: 0.35 }), 0, 0.6, 0).rotateZ(-0.6)); c.add(mesh(new THREE.BoxGeometry(0.8, 0.3, 0.6), std(0x8a5a32), 0, 0.15, 0)); c.position.set(-19.6 + s * 0.6, 0, s * 2.4); scene.add(c); CANNONS.push(c); }
}

// =================== FX ===================
const B = {
  confetti: new Burst({ n: 140, dur: 0.15, life: 2.4, speed: [1.5, 4], dir: [0, 1, 0], spread: 1.4, g: -2.5, size: [0.1, 0.16], tex: 'confetti', seed: 17 }),
  confetti2: new Burst({ n: 140, dur: 0.15, life: 2.4, speed: [1.5, 4], dir: [0, 1, 0], spread: 1.4, g: -2.5, size: [0.1, 0.16], tex: 'confetti', seed: 18 }),
  dust: new Burst({ n: 40, dur: 0.06, life: 0.55, speed: [0.6, 1.6], dir: [0, 0.4, 0], spread: 1.6, g: -1, size: [0.18, 0.4], grow: 1.3, tex: 'smoke', opacity: 0.55, seed: 6 }),
  dust3: new Burst({ n: 40, dur: 0.06, life: 0.55, speed: [0.6, 1.6], dir: [0, 0.4, 0], spread: 1.6, g: -1, size: [0.18, 0.4], grow: 1.3, tex: 'smoke', opacity: 0.55, seed: 31 }),
  shine: new Burst({ n: 10, dur: 0.1, life: 0.6, speed: [0.1, 0.5], dir: [0, 1, 0], spread: 1, g: 0, size: [0.06, 0.16], grow: 1.4, tex: 'star', add: true, seed: 19 }),
  poke: new Burst({ n: 10, dur: 0.05, life: 0.5, speed: [0.6, 1.4], dir: [0, 1, 0], spread: 1.2, g: 0, size: [0.06, 0.14], tex: 'star', add: true, seed: 23 }),
  stars: new Burst({ n: 14, dur: 0.05, life: 0.5, speed: [1.5, 3], dir: [0, 1, 0], spread: 1.2, g: -6, size: [0.06, 0.14], tex: 'star', add: true, seed: 20 }),
  sweat: new Burst({ n: 10, dur: 0.5, life: 0.5, speed: [1, 2.2], dir: [0, 1, 0], spread: 1, g: -8, size: [0.05, 0.09], tex: 'bubble', seed: 21 }),
};

// =================== SETUP per frame ===================
function setup(t, camPos) {
  Flat2D.T = t; Flat2D.E = 0; Flat2D.ON = 0; for (const c of PEOPLE) hide(c); armyOff();
  for (const o of [PBOX, DRUMG, ...STICKS, PENG, LEAF, RESO, ...STOMPS]) o.visible = false; RINGS.forEach((r) => (r.visible = false)); DOTS.visible = false;
  Wd.carts.forEach((c) => (c.visible = false)); Wd.ferry.visible = false; Wd.breakSign.visible = t > 42.18; Wd.parade.forEach((f) => (f.visible = t > 6.9 && f.position.distanceTo(camPos) > 1.6)); CANNONS.forEach((c) => (c.visible = false));
  Wd.sails.rotation.z = t * 0.6;
  // the bridge deck: the story's bounce
  const amp = AMP(t), ph = 2 * Math.PI * beatPh(t); const jd = t > 2.0 && t < 3.4 ? 0.5 * Math.exp(-(t - 2.0) * 3.2) * Math.sin((t - 2.0) * 13) : 0; Wd.deck = (x) => -amp * Math.cos(ph) + jd; Wd.roll = (x) => 0.05 * amp * Math.sin(ph + x * 0.2); Wd.updateBridge();
  const dk = (x, z = 0) => Wd.deckY(x, z) + (Math.abs(x) <= HALF + 0.75 ? 0 : 0);
  const bounceUp = (x) => 1.3 * Math.max(0, amp - 0.38) * Math.max(0, -Math.cos(ph)) * (Math.abs(x) < HALF ? Math.sin(Math.PI * (x + HALF) / (2 * HALF)) : 0);
  const cr = (pose) => ({ e: 0.7, noIdle: true, ...pose });
  Wd.bucket.position.set(-1.5, dk(-1.5, -1.75), -1.75); Wd.bucket.rotation.x = Wd.roll(-1.5); { const slosh = clamp(amp * 1.2, 0, 1); Wd.bucketWater.rotation.set(-Math.PI / 2 + slosh * 0.35 * Math.sin(ph), slosh * 0.3 * Math.cos(ph * 1.3), 0); Wd.ripple.scale.setScalar(1 + ((t * 3) % 1) * 2.5 * slosh); Wd.ripple.material.opacity = 0.8 * slosh * (1 - ((t * 3) % 1)); }

  // ======== 0 - 1.92  "Ten haycarts couldn't SHAKE this bridge": carts roll, a big farmer jumps and belly-flops — not a wobble ========
  const jolt = t > 2.0 && t < 3.2 ? Math.exp(-(t - 2.0) * 3.2) * Math.abs(Math.sin((t - 2.0) * 13)) : 0;   // "A drum did." — one BOOM throws the carts in the air
  if (t < 6.6) { Wd.carts.forEach((c, i) => { const x = -14 + 3.4 * i + 1.6 * t; c.visible = true; c.position.set(x, dk(x, 1.1) + 0.9 * jolt * (0.6 + 0.4 * Math.sin(i * 2.3)), 1.1); c.rotation.set(Wd.roll(x) + 0.25 * jolt * Math.sin(i), 0, 0.3 * jolt * Math.sin(i * 1.7)); c.userData.wheels.forEach((w) => (w.rotation.y = -x / 0.42)); });
    FARM.forEach((f, i) => { const x = -14 + 3.4 * (i * 3 + 1) + 1.6 * t - 1.95; let y = dk(x, 1.1), pose = { grip: true, armR: [100, -10], lean: -16, bend: -16, walk: t * 7 + i, amp: 18 }, face = 'calm';
      if (i === 1 && W(t, 0.9, 1.92)) { const u = clamp((t - 0.95) / 0.42, 0, 1); y += Math.sin(u * Math.PI) * 0.9; pose = u < 1 ? { armL: [165, 20], armR: [165, 20], legOut: 28, squash: -0.06 } : { armL: [40, -60], armR: [40, -60], kneel: 0.25 * Math.exp(-(t - 1.37) * 6), squash: 0.1 * Math.exp(-(t - 1.37) * 8) }; face = u < 1 ? { eyes: 'stare', mouth: 'teeth', brow: -0.9 } : { eyes: 'lid', lid: 0.2, mouth: 'line', brow: 1.0, look: [Math.sin(t * 9) * 0.9, 0.6] }; }
      if (jolt > 0.05) { y += 0.7 * jolt; face = { eyes: 'tiny', mouth: 'o', brow: 1.5 }; pose = { ...pose, hatOff: 120 * jolt, legOut: 25 }; }
      f.place(x, y, 1.1); f.update(cr({ ...pose, face }), camPos); }); }
  // ======== 1.92 - 2.58  "A drum did.": the drummer at the bridgehead — ONE hit — BOOM ========
  if (W(t, 1.92, 2.58)) drummer(t, camPos, V(-19.5, 0, -0.6), { hit: [2.0], hatPop: true, face: t < 2.0 ? { eyes: 'lid', lid: 0.45, mouth: 'smirk1', brow: -0.5, look: [0.6, 0.4] } : { eyes: 'squeeze', mouth: 'teeth', brow: -0.8 } });
  // ======== spectators at the bridgehead (closed-mouth smiles; they cheer only when the parade starts) ========
  if (W(t, 6.6, 11.58)) TOWN.forEach((c, i) => { const s = i % 2 ? 1 : -1, x = -20.5 - (i >> 1) * 1.6, z = s * (2.7 + (i % 3) * 0.55); c.place(x, 0, z); c.update(cr({ ...(t > 6.95 ? P('cheer') : P('hips')), face: t > 6.95 ? 'grin' : 'calm', hop: (t > 6.95 ? P('cheer').hop : 0) * (0.5 + (i % 3) * 0.2) }), camPos); });
  // ======== 3.24 - 4.76  "the king BUILDS a bridge SO STRONG": he hammers the last nail, stands, flexes — sparkle — smug wink ========
  if (W(t, 3.24, 4.76)) { KING.place(1.6, dk(1.6, -1.2), -1.2); const ham = t < 4.1; const sw = ham ? swingK(t, 3.34, 0.36) : 1;
    const pose = ham ? { kneel: 0.45, lean: 14, armR: [lerp(60, 150, sw), lerp(10, 20, sw)], armL: [60, -20], prop: 'hammer', propHand: 'R', propFront: true } : keys(t, [[4.1, { armL: [40, -125], armR: [40, -125], kneel: 0.2 }], [4.28, { armL: [105, -155], armR: [105, -155], squash: -0.09, hop: 8, lean: -6 }, 0.12, 'back']]);
    KING.update({ e: 1, ...pose, noAcc: true, face: ham ? (sw < 0.3 ? { eyes: 'squeeze', mouth: 'teeth', brow: -0.8 } : { eyes: 'stare', mouth: 'smirk1', brow: -0.6, look: [0.5, 0.8] }) : t < 4.4 ? { eyes: 'lid', lid: 0.3, mouth: 'grin', brow: 0.8, look: [0.4, -0.3] } : { eyes: 'lid', lidL: 0.05, lidR: 0.95, mouth: 'grin', brow: 0.9 } }, camPos); }
  // ======== 4.76 - 6.28 "ten loaded haycarts cross WITHOUT A CREAK": the king leans on the rail, cups his ear… silence ========
  if (W(t, 4.76, 6.28)) { KING.place(-0.5, dk(-0.5, -1.0), -1.0); KING.update({ e: 1, handHead: 'R', armL: [40, -125], tilt: 14, lean: 6, noAcc: true, face: t < 5.6 ? { eyes: 'closed', mouth: 'smirk1', brow: 0.5 } : { eyes: 'lid', lid: 0.45, mouth: 'smirk1', brow: 0.9, look: [0.8, -0.2] } }, camPos); }
  // ======== 6.6 - 7.8 "So he THROWS a parade": the king hurls a box marked PARADE — it bursts into confetti and bunting ========
  if (W(t, 6.6, 7.8)) { KING.place(-20, 0, 0.3); const thrown = t > 6.95;
    KING.update({ e: 1, ...keys(t, [[6.6, { armL: [150, 10], armR: [150, 10], lean: 6 }], [6.82, { armL: [170, 40], armR: [170, 40], lean: -14, bend: -18, squash: -0.05 }, 0.14], [6.95, { armL: [120, -20], armR: [120, -20], lean: 16, bend: 20, hop: 8 }, 0.07, 'out'], [7.2, { armL: [150, 10], armR: [150, 10], hop: 14, squash: -0.08 }, 0.12, 'back']]), noAcc: true,
      face: faceK(t, [[6.6, { eyes: 'lid', lid: 0.3, mouth: 'grin', brow: 0.5 }], [6.82, { eyes: 'stare', mouth: 'teeth', brow: -0.8 }], [7.2, { eyes: 'happy', mouth: 'laugh', brow: 0.9 }]]) }, camPos); toCam(KING, 0.2, camPos);
    if (t < 7.18) { PBOX.visible = true; if (!thrown) { PBOX.position.copy(KING.headWorld()).add(V(0, 0.75 + (t > 6.82 ? -0.15 : 0), 0)); PBOX.rotation.set(0, 0, 0); } else { const u = (t - 6.95) / 0.23; PBOX.position.set(lerp(-20, -18.4, u), 2.7 + 1.2 * u - 0.6 * u * u, lerp(0.3, -0.2, u)); PBOX.rotation.set(u * 2, u * 5, u * 1.5); } PBOX.lookAt(camPos); PBOX.rotateZ(thrown ? (t - 6.95) * 9 : 0); } }
  // ======== 7.8 - 9.84 "The drummer starts. Boom. Boom.": cracks his neck, sticks up… BOOM (hat pops) … BOOM (bigger) ========
  if (W(t, 7.8, 9.84)) drummer(t, camPos, V(-18.2, 0, 0.9), { hit: [8.54, 9.18], hatPop: true, neck: W(t, 7.8, 8.4), face: t < 8.4 ? { eyes: 'closed', mouth: 'smirk1', brow: -0.4 } : t < 8.54 ? { eyes: 'stare', mouth: 'smirk1', brow: -1.0, look: [0.4, 0.6] } : { eyes: 'squeeze', mouth: 'teeth', brow: -0.9 } });
  // ======== 9.84 - 30.76  THE PARADE ========
  if (W(t, 9.84, 30.76)) {
    const fx = front(Math.min(t, 29.28)), marching = t < 23.84, confused = W(t, 23.84, 26.1), wad = W(t, 26.1, 29.28), still = t >= 29.28;
    army(t, camPos, (i) => { const c = colPos(i, fx); if (c.x < -60 || (i === 23 && t >= 26.1)) return null; const g = dk(c.x, c.z); let y = g + bounceUp(c.x), tilt = 0;
      if (wad || still) { const phs = i * 1.73, tt = still ? 29.28 : t; tilt = 0.24 * Math.sin(tt * 7.5 + phs); y += 0.05 * Math.abs(Math.sin(tt * 7.5 + phs)); return { x: c.x + 0.25 * Math.sin(i * 2.1), z: c.z + 0.12 * Math.sin(i * 3.3), y, ground: g, tilt }; }
      if (confused) tilt = 0.05 * Math.sin(t * 3 + i); return { x: c.x, z: c.z, y, ground: g, tilt }; },
      (k) => still ? { armL: [70, 0], armR: [70, 0], legL: [-30 + k * 15, -40], legR: [10, 0], prop: null, face: { eyes: 'wide', mouth: 'line', brow: 1.0, look: [k % 2 ? 0.7 : -0.7, 0.6] } }
        : wad ? { armL: [38 + 14 * Math.sin(t * 15 + k), -10], armR: [38 + 14 * Math.sin(t * 15 + k + 1), -10], walk: t * 7.5 + k * 1.6, amp: 9, prop: null, face: k % 2 ? { eyes: 'lid', lid: 0.35, mouth: 'smirk1', brow: 0.6, look: [k % 3 - 1, 0] } : { eyes: 'happy', mouth: 'smile', brow: 0.6 } }
        : confused ? { armL: [20, 0], armR: [38, -38], prop: 'spear', propHand: 'R', mark: k % 2 === 0 && t > 24.3 ? '?' : undefined, face: { eyes: 'wide', mouth: 'line', brow: 1.2, look: [Math.sin(t * 4 + k) * 0.8, 0] } }
        : { walk: Math.PI * beatPh(t), amp: 26, armL: [22 + 18 * Math.sin(Math.PI * beatPh(t)), 10], armR: [38, -38], prop: 'spear', propHand: 'R', hatOff: t > 16.5 ? 70 * Math.max(0, -Math.cos(2 * Math.PI * beatPh(t))) * clamp((amp - 0.35) * 2, 0, 1) : 0,
            face: t < 16.5 ? { eyes: 'stare', mouth: 'smirk1', brow: -0.7, look: [0.7, 0] } : { eyes: 'wide', mouth: 'smallO', brow: 1.3, look: [0, -0.5] } });
    // the king marches at the head; "the king's CROWN bounces": it pops off and his eyes follow it up and down
    { const kx = fx + 0.45, g = dk(kx, -1.25); KING.place(kx, g + bounceUp(kx), -1.25); const up = t > 17.6 ? Math.max(0, -Math.cos(ph)) * clamp(amp, 0, 1) : 0;
      KING.update({ e: 1, ...(t < 23.84 ? { walk: Math.PI * beatPh(t), amp: 24, armR: [150, -110], armL: [24 + 16 * Math.sin(Math.PI * beatPh(t)), 10] } : { armL: [40, -125], armR: [40, -125] }), lean: -6, hatOff: 160 * up, noAcc: true,
        face: t < 17.92 ? { eyes: 'lid', lid: 0.35, mouth: 'smirk1', brow: 0.5, look: [0.7, 0] } : t < 23.84 ? { eyes: 'wide', mouth: up > 0.3 ? 'smallO' : 'line', brow: 1.2, look: [0, -0.95 * Math.min(1, up * 1.6) + 0.35] } : { eyes: 'lid', lid: 0.2, mouth: 'line', brow: 1.0, look: [0.8, 0] } }, camPos); }
    // the captain: leads, CHANTS "Left, right, left, right" (lip-sync, it is his line), panics (sweat, darting eyes, chattering teeth), SCREAMS his line, helmet blasts off
    { const g = dk(fx, 0); CAPT.place(fx, g + bounceUp(fx), 0); const chant = W(t, 11.5, 14.6), scream = W(t, 23.84, 26.2);
      const pose = t < 22.16 ? { walk: Math.PI * beatPh(t), amp: 28, armR: [150 + 10 * Math.sin(Math.PI * beatPh(t)), 10], armL: [30, -40], prop: 'sword', propHand: 'R', propFront: true, lean: -4 }
        : t < 23.84 ? { armR: [60, -40], armL: [60, -40], prop: 'sword', propHand: 'R', lean: t > 23.55 ? -14 : 4, squash: t > 23.55 ? -0.08 : 0, tilt: 3 * Math.sin(t * 40), sweat: t * 3 }
        : t < 24.72 ? { armR: [165, 10], armL: [165, 10], lean: 10, squash: 0.06, hatOff: 260 * sstep(23.86, 24.1, t) } : { ...P('flail'), hop: Math.abs(Math.sin(t * 9)) * 10, prop: null, hatOff: 400 };
      const face = chant ? lip(t, { eyes: 'stare', brow: -0.9, look: [0.6, 0] }) : t < 22.16 ? { eyes: 'stare', mouth: 'smirk1', brow: -0.9, look: [0.6, 0] }
        : t < 23.84 ? { eyes: 'tiny', mouth: 'wobble', brow: 1.6, look: [Math.sign(Math.sin(t * 11)) * 0.9, 0] } : scream ? lip(t, { eyes: 'tiny', brow: 1.7 }) : { eyes: 'lid', lid: 0.2, mouth: 'line', brow: 1.0 };
      CAPT.update({ e: 1, ...pose, noAcc: true, face }, camPos); }
    // the drummer: "the drummer BOUNCES" — launched high, still drumming; "still perfectly on beat" — eyes shut, blissful
    { const dx = fx - 0.2, g = dk(dx, 1.25), air = bounceUp(dx) * (W(t, 19.3, 22.16) ? 2.6 : 1); drummer(t, camPos, V(dx, g + air, 1.25), { beat: t < 23.84, airborne: air > 0.15,
        face: t < 19.52 ? { eyes: 'stare', mouth: 'smirk1', brow: -0.6, look: [0.5, 0.3] } : t < 20.88 ? { eyes: 'wide', mouth: 'smallO', brow: 1.2 } : t < 23.84 ? { eyes: 'closed', mouth: 'smile', brow: 0.6 } : { eyes: 'wide', mouth: 'line', brow: 1.1 } }); }
    // "LIKE PENGUINS": a real penguin waddles in the line
    if (t >= 26.1) { PENG.visible = true; const c = colPos(23, fx); PENG.position.set(c.x, dk(c.x, c.z), c.z); PENG.material.rotation = t < 29.28 ? 0.22 * Math.sin(t * 7.5) : 0.15; toCamObj(PENG, 0.3, camPos); }
    // "DEAD STILL": frozen mid-waddle; one leaf drifts down in front of them
    if (t >= 29.28) { LEAF.visible = true; const u = sstep(29.3, 30.7, t), lx = fx - 3.2; LEAF.position.set(lx + 0.4 * Math.sin(t * 3), lerp(3.2, dk(lx) + 0.35, u), 1.9); LEAF.material.rotation = Math.sin(t * 4) * 0.8; } }
  // ======== 30.76 - 32.98 "Here's why. Every bridge has a HIDDEN RHYTHM": the empty bridge shows its glowing wave ========
  if (W(t, 30.76, 32.98)) { DOTS.visible = true; const m = new THREE.Matrix4(); for (let i = 0; i < 48; i++) { const x = -HALF + i * (2 * HALF) / 47; m.makeTranslation(x, dk(x) + 1.6 + 0.7 * Math.sin(Math.PI * (x + HALF) / (2 * HALF)) * Math.sin(2 * Math.PI * (t - 30.76) / 0.81), 0); DOTS.setMatrixAt(i, m); } DOTS.instanceMatrix.needsUpdate = true; }
  // ======== 32.98 - 38.78 the swing ========
  if (W(t, 32.98, 38.78)) swingScene(t, camPos);
  // ======== 38.78 - 42.18 "Two hundred boots in perfect step were HITTING THAT RHYTHM" · "That's RESONANCE." ========
  if (W(t, 38.78, 42.18)) { DOTS.visible = true; const m = new THREE.Matrix4(); for (let i = 0; i < 48; i++) { const x = -HALF + i * (2 * HALF) / 47; m.makeTranslation(x, dk(x) + 1.4, 0); DOTS.setMatrixAt(i, m); } DOTS.instanceMatrix.needsUpdate = true;
    const fx2 = 12; army(t, camPos, (i) => { const c = colPos(i, fx2 + 0.5 * (t - 38.78)); if (c.x < -40) return null; const g = dk(c.x, c.z); return { x: c.x, z: c.z, y: g + bounceUp(c.x), ground: g }; },
      () => ({ walk: Math.PI * beatPh(t), amp: 26, armL: [22 + 18 * Math.sin(Math.PI * beatPh(t)), 10], armR: [38, -38], prop: 'spear', propHand: 'R', face: { eyes: 'stare', mouth: 'smirk1', brow: -0.6, look: [0.7, 0] } }));
    const f = beatPh(t) - Math.floor(beatPh(t)); STOMPS.forEach((a, i) => { a.visible = true; const x = -12 + i * 4.8; a.position.set(x, dk(x) + 2.2 + (1 - Math.min(1, f * 4)) * -0.4, 0); a.scale.set(1, 1.2, 1); a.children.forEach((c) => (c.material.opacity = 0.35 + 0.65 * Math.max(0, 1 - f * 3))); });
    if (t >= 41.38) { RESO.visible = true; const u = EZ.back(clamp((t - 41.45) / 0.3, 0, 1)); RESO.position.set(HALF - 3.5, 7.0, 3.2); RESO.lookAt(camPos); RESO.scale.set(Math.max(0.01, u), Math.max(0.01, u), 1); } }
  // ======== 42.18 - 44.48 "soldiers still BREAK STEP on bridges": every soldier crosses in his own silly walk ========
  if (W(t, 42.18, 44.48)) { const fx2 = -14 + 0.9 * (t - 42.18); army(t, camPos, (i) => { const c = colPos(i, fx2); if (c.x < -48 || c.x > HALF + 6) return null; const k = i % 4, g = dk(c.x, c.z);
      const hopY = k === 1 ? 0.35 * Math.abs(Math.sin(t * 6 + i)) : 0; return { x: c.x + 0.2 * Math.sin(i * 1.7), z: c.z + 0.15 * Math.sin(i * 2.9), y: g + hopY, ground: g, tilt: k === 3 ? 0.12 * Math.sin(t * 9 + i) : 0 }; },
      (k) => [{ armL: [155, 30], armR: [155, 30], walk: t * 14, amp: 8, prop: null, face: { eyes: 'closed', mouth: 'smile', brow: 0.6 } },
        { armL: [60, -20], armR: [60, -20], legOut: 22, prop: null, face: { eyes: 'happy', mouth: 'smile', brow: 0.5 } },
        { armL: [90, 0], armR: [90, 0], walk: -t * 6, amp: 20, prop: 'spear', propHand: 'R', flip: true, face: { eyes: 'lid', lid: 0.3, mouth: 'smirk1', brow: 0.7, look: [-0.8, 0] } },
        { armL: [30, -120], armR: [30, -120], walk: t * 5, amp: 30, prop: null, face: { eyes: 'lid', lid: 0.4, mouth: 'smallO', brow: 0.4, look: [0, -0.6] } }][k]); }
  // ======== 44.48 - 46.26 "and why the drummer now takes the FERRY": sulking; one tiny tap on the drum — the ferryman glares ========
  if (t >= 44.48) { Wd.ferry.visible = true; const fxp = 0.5 + 0.9 * (t - 44.48); Wd.ferry.position.set(fxp, RIVER + 0.25 + Math.sin(t * 2) * 0.04, 12); Wd.ferry.rotation.z = Math.sin(t * 1.7) * 0.03; Wd.ferry.updateMatrixWorld(true);
    const seat = Wd.ferry.localToWorld(V(0.55, 0.3, 0)); drummer(t, camPos, seat, { sulk: t < 45.5, hit: t >= 45.5 ? [45.62] : [], face: faceK(t, [[44.48, { eyes: 'lid', lid: 0.55, lidTilt: 0.4, mouth: 'frown', brow: 1.0, look: [0, 0.5] }], [45.5, { eyes: 'lid', lid: 0.3, mouth: 'smirk1', brow: -0.4, look: [0.6, 0.6] }], [45.8, { eyes: 'tiny', mouth: 'line', brow: 1.4, look: [-0.9, 0] }]]) });
    const fm = Wd.ferry.localToWorld(V(-1.3, 0.3, 0)); FERRYMAN.place(fm.x, fm.y, fm.z); FERRYMAN.update(cr({ ...(t < 45.62 ? P('row') : { armL: [40, -125], armR: [40, -125] }), face: t < 45.62 ? 'calm' : { eyes: 'lid', lid: 0.45, lidTilt: -0.45, mouth: 'flat', brow: -1.4, look: [0.9, 0] } }), camPos); if (FERRYMAN.shadow) FERRYMAN.shadow.visible = false; }
}
// ---- the drummer with his 3D drum + sticks: hits land on the beat (or on given times), shock rings on each BOOM ----
function drummer(t, camPos, at, o = {}) {
  DRUM.place(at.x, at.y, at.z); const hits = o.hit || []; let k = 1, lastHit = -9;
  if (o.beat) { const f = beatPh(t) - Math.floor(beatPh(t)); k = f < 0.25 ? EZ.out(f / 0.25) : 1; lastHit = B0 + Math.floor(beatPh(t)) * BEAT; }
  for (const h of hits) if (t >= h - 0.12) { const d = t - h; k = d < 0 ? 1 - EZ.in(-d / 0.12) * 0 - (1 - (-d / 0.12)) : Math.min(1, d / 0.3); if (d >= 0) lastHit = h; }
  if (o.twirl) k = 1; const up = clamp(k, 0, 1);
  const pose = o.sulk ? { armL: [30, -60], armR: [30, -60], lean: 8, tilt: -6 } : o.airborne ? { armL: [lerp(40, 85, up), -70], armR: [lerp(40, 85, up), -70], legL: [-40, -60], legR: [40, 60], squash: -0.04 } : { armL: [lerp(42, 95, up), -70], armR: [lerp(42, 95, up), -70], lean: lerp(4, -4, up), squash: lerp(0.05, -0.03, up) };
  const face = o.face || 'smirk1', hAge = t - lastHit, hat = o.hatPop && hAge >= 0 && hAge < 0.6 ? 110 * Math.exp(-hAge * 6) * (lastHit > 9 ? 1.5 : 1) : 0, neck = o.neck ? 14 * Math.sign(Math.sin((t - 7.8) * 9)) * (Math.abs(Math.sin((t - 7.8) * 9)) > 0.7 ? 1 : 0) : 0;
  DRUM.update({ e: 1, noIdle: true, noAcc: true, ...pose, hatOff: hat, headLag: neck, tilt: neck * 0.5, face }, camPos);
  // drum at the belly, sticks from the hands toward the drum head
  DRUMG.visible = true; const body = DRUM.pos.clone().add(V(0, 0.72, 0)); DRUMG.position.copy(body); toCamObj(DRUMG, 0.32, camPos); DRUMG.rotation.set(0.45, Math.atan2(camPos.x - body.x, camPos.z - body.z), 0, 'YXZ');
  if (DRUM.handL && DRUM.handR) [DRUM.handL, DRUM.handR].forEach((h, i) => { const s = STICKS[i]; s.visible = true; s.position.copy(DRUM.toWorld(h)); toCamObj(s, 0.36, camPos); const tip = DRUMG.position.clone().add(V((i ? 0.08 : -0.08), 0.18 + 0.25 * up, 0)); const d = tip.sub(s.position); s.quaternion.setFromUnitVectors(V(0, -1, 0), d.normalize()); });
  // shock ring after every hit
  const age = t - lastHit; if (age >= 0 && age < 0.45 && !o.sulk && (W(t, 1.92, 2.58) || W(t, 8.54, 9.84) || W(t, 19.52, 22.16))) { const r = RINGS[0]; r.visible = true; r.position.copy(DRUMG.position).add(V(0, 0.2, 0)); r.lookAt(camPos); const s = 0.3 + age * 4.5; r.scale.setScalar(s); r.material.opacity = 0.9 * (1 - age / 0.45); }
}
// ---- the swing: the captain rides, the king pushes on the beat of the swing ----
const SWP = 1.6;   // swing period (s)
const swingAmp = (t) => t < 33.72 ? 0.28 : Math.min(1.22, 0.28 + 0.2 * Math.floor((t - 33.72) / SWP + 0.5) + (t > 36.46 ? 0.6 * sstep(36.6, 37.6, t) : 0));
function swingTheta(t) { if (t < 33.72) return 0.28 * Math.sin(2 * Math.PI * (t - 30.76) / SWP); const amp = swingAmp(t);
  return amp * Math.sin(2 * Math.PI * (t - 30.76) / SWP); }
function swingScene(t, camPos) {
  const th = swingTheta(t); Wd.swing.rotation.x = th; Wd.oak.updateMatrixWorld(true);
  const seat = Wd.swing.localToWorld(V(0, -4.55, 0)); CAPT.place(seat.x, seat.y - 0.62, seat.z + 0.05); const big = Math.abs(th) > 1.0;
  CAPT.update({ e: 1, sit: 1, armL: [150, 10], armR: [150, 10], legOut: 20 * Math.sin(th), hop: 0, hatOff: t > 37.6 ? 300 : 0, face: big ? { eyes: 'tiny', mouth: 'scream', brow: 1.6 } : Math.abs(th) > 0.6 ? { eyes: 'wide', mouth: 'o', brow: 1.2 } : { eyes: 'happy', mouth: 'bigsmile', brow: 0.5 }, noAcc: true }, camPos);
  CAPT.mesh.rotation.z = th * 0.5; if (CAPT.shadow) CAPT.shadow.visible = false;
  // the king stands behind the swing (on the -x side) and pushes when it swings back to him
  if (t >= 32.98) { const kx = Wd.oak.position.x + 5.8, kz = Wd.oak.position.z + 4.55 * Math.sin(swingAmp(t)) + 0.8; KING.place(kx, 0, kz); const back = Math.max(0, -Math.sin(2 * Math.PI * (t - 30.76) / SWP)), push = t > 33.72 && back > 0.85;
    const tiny = W(t, 36.46, 37.3); KING.update({ e: 1, armL: tiny ? [40, -125] : [push ? 95 : 60, push ? -5 : -30], armR: [push || tiny ? 95 : 60, push || tiny ? -5 : -30], lean: push ? 16 : 2, bend: push ? 14 : 0, noAcc: true,
      face: tiny ? { eyes: 'lid', lid: 0.5, mouth: 'smirk1', brow: 0.6, look: [0.8, 0] } : push ? { eyes: 'stare', mouth: 'psycho', brow: -0.8, look: [0.8, 0] } : { eyes: 'lid', lid: 0.3, mouth: 'grin', brow: 0.4, look: [0.8, -0.3] } }, camPos); }
}
function fx(t) {
  B.confetti.update(t, 7.18, V(-18.4, 3.3, -0.2), 0, W(t, 7.18, 9.6)); B.confetti2.update(t, 7.2, V(-18.2, 3.4, 0), 0, W(t, 7.18, 9.6)); B.dust.update(t, 1.37, () => FARM[1].pos.clone().add(V(0, 0.05, 0)), 0, W(t, 1.37, 1.92));
  // a dust puff under the stomping column on every beat
  const lb = B0 + Math.floor(beatPh(t)) * BEAT; B.dust3.update(t, lb, () => V(front(t) - 3, Wd.deckY(front(t) - 3) + 0.05, 0), 0, W(t, 9.84, 23.84));
  B.sweat.update(t, 22.3, () => CAPT.headWorld().add(V(0, 0.2, 0)), 0.5, W(t, 22.16, 24.0));
  B.stars.update(t, 37.6, () => CAPT.headWorld(), 0.4, W(t, 37.6, 38.78));
  B.shine.update(t, 4.3, () => KING.headWorld().add(V(0.35, 0.25, 0)), 0.45, W(t, 4.3, 4.76)); B.poke.update(t, 36.6, () => KING.toWorld(KING.handR), 0, W(t, 36.6, 37.3));
}

// =================== CAMERA ===================
const CINE = new Cine({ blend: 0.6 });
const shot = (t0, t1, o) => CINE.shot(t0, t1, { cut: true, ease: 'inOut', shake: 0.1, push: 1.18, ...o });
const pov = (t0, t1, from, at, o = {}) => shot(t0, t1, { rig: 'pov', from, at, fov: 40, push: 1.05, drift: [0.012, -0.008], ...o });
const L = (a, b, t0, t1) => (t) => a.clone().lerp(b, sstep(t0, t1, t));
const head = (C, dy = -0.3) => () => C.headWorld().add(V(0, dy, 0));
function camera() {
  const O = Wd.oak.position, fr = (t) => front(t), dz = (x) => Wd.deckY(x);
  pov(0, 1.92, L(V(-7.5, 3.6, 10.5), V(-5.0, 2.6, 8.0), 0, 1.92), L(V(-1.8, 1.2, 1.0), V(-0.4, 1.3, 1.0), 0, 1.92), { fov: 44 });                                    // carts roll; the big farmer belly-flops: nothing
  pov(1.92, 2.58, () => V(-24, 1.9, 0.6), () => V(-10, 1.2, -0.8), { fov: 46, zoomK: [[2.0, 1.25, 0.06]] });                                                  // A drum did. BOOM — the carts jump
  pov(2.58, 3.24, L(V(-6, 22, 34), V(-14, 16, 26), 2.58, 3.24), () => V(-60, 6, -4), { fov: 52 });                                                             // Grumbleton
  shot(3.24, 4.76, { rig: 'push', at: () => KING.headWorld().add(V(0, -0.5, 0)), size: 2.6, az: 74, el: -6, fov: 36, push: 1.15 });                                 // a bridge so strong (low hero, along the deck)
  pov(4.76, 6.28, L(V(3.5, 0.95, -1.5), V(2.6, 0.95, -1.5), 4.76, 6.28), () => V(-4, 1.0, 0.6), { fov: 46 });                                                    // haycarts roll by, bucket in front
  shot(6.28, 6.6, { rig: 'push', at: () => Wd.bucket.position.clone().add(V(0, 0.3, 0)), size: 1.0, az: 90, el: 42, fov: 32, push: 1.1 });                       // without a creak: still water
  pov(6.6, 7.8, () => V(-12.6, 2.0, 0.9), () => V(-20, 1.7, 0.2), { fov: 46, zoomK: [[6.9, 1.12, 0.1]] });                                                      // he throws a parade
  shot(7.8, 9.84, { rig: 'push', at: () => DRUM.headWorld().add(V(0, -0.5, 0)), size: 2.2, az: 82, el: 1, fov: 32, push: 1.12, zoomK: [[8.54, 1.25, 0.06], [9.18, 1.5, 0.06]] });   // the drummer starts… BOOM… BOOM
  pov(9.84, 11.58, () => V(-12.5, 0.9, 1.9), () => V(-20, 1.4, -0.2), { fov: 46 });                                                                              // two hundred soldiers march up
  pov(11.58, 14.72, (t) => V(fr(t) + 3.4, 1.55 + Wd.deckY(fr(t)) * 0.5, 1.0), (t) => V(fr(t), 1.4 + Wd.deckY(fr(t)) * 0.6, 0), { fov: 40 });                     // "Left, right, left, right" — the captain chants (tracking)
  pov(14.72, 16.5, () => V(-8, 5.5, 22), () => V(0, 0.5, 0), { fov: 44, push: 1.1 });                                                                            // the bridge bounces
  pov(16.5, 17.92, (t) => V(fr(t) - 1.5, 4.4 + dz(fr(t)) * 0.4, 1.9), (t) => V(fr(t) - 7.5, 0.6 + dz(fr(t) - 7.5) * 0.5, -0.2), { fov: 44 });                   // then the soldiers bounce (high, along the column)
  shot(17.92, 19.52, { rig: 'push', at: () => V(KING.pos.x, KING.pos.y + 1.85, KING.pos.z), size: 2.5, az: 72, el: 2, fov: 34, push: 1.12 });                       // the king's crown bounces
  shot(19.52, 20.88, { rig: 'push', at: () => V(DRUM.pos.x, DRUM.pos.y + 1.1, DRUM.pos.z), size: 3.4, az: 106, el: 4, fov: 36, push: 1.08 });                       // the drummer bounces
  shot(20.88, 22.16, { rig: 'push', at: head(DRUM, -0.4), size: 1.9, az: 100, el: 2, fov: 32, push: 1.12 });                                                        // still perfectly on beat
  shot(22.16, 24.72, { rig: 'push', at: head(CAPT, -0.25), size: 1.9, az: 84, el: 0, fov: 32, push: 1.12, zoomK: [[23.86, 1.4, 0.06]] });                       // panics… SCREAMS
  pov(24.72, 27.06, (t) => V(fr(t) + 3.5, 4.6, 1.9), (t) => V(fr(t) - 4, 0.8, 0), { fov: 46 });                                                                 // everybody walk badly!
  pov(27.06, 29.28, (t) => V(fr(t) - 3.0, 3.0, 1.95), (t) => V(fr(t) - 6.4, 0.55, 1.1), { fov: 44 });                                                           // waddle like penguins
  pov(29.28, 30.76, () => V(front(29.28) - 1.0, 1.6, 1.95), () => V(front(29.28) - 5.0, 1.0, 0.3), { fov: 44, push: 1.06 });                                  // DEAD STILL — frozen mid-waddle, one leaf falls
  pov(30.76, 32.98, L(V(7, 3.6, 12.5), V(4.5, 2.8, 9.5), 30.76, 32.98), () => V(-1, 1.6, 0), { fov: 46 });                                                     // here's why: the bridge's hidden rhythm
  shot(32.98, 36.46, { rig: 'push', at: () => V(O.x + 5.8, 3.0, O.z + 0.6), size: 11, az: 91, el: 4, fov: 40, push: 1.12 });                                // like a swing: pushed at the right moment
  shot(36.46, 37.3, { rig: 'push', at: head(KING, -0.4), size: 2.6, az: 100, el: 2, fov: 34, push: 1.1 });                                                            // tiny pushes (one finger)
  shot(37.3, 38.78, { rig: 'push', at: () => V(O.x + 5.8, 3.6, O.z + 0.4), size: 16.5, az: 90, el: 5, fov: 44, push: 1.06 });                                               // GIANT swings
  pov(38.78, 41.38, () => V(-14, 3.2, 10), () => V(2, 1.0, 0), { fov: 44, push: 1.08 });                                                                         // boots hitting that rhythm
  pov(41.38, 42.18, () => V(5, 1.4, 14), () => V(HALF - 3.5, 6.2, 3.2), { fov: 50, zoomK: [[41.64, 1.12, 0.1]] });                                                // RESONANCE
  pov(42.18, 44.48, L(V(-23.2, 2.1, 5.4), V(-21.8, 2.6, 4.2), 42.18, 44.48), () => V(-19.2, 2.0, -2.2), { fov: 46 });                                                                             // break step on bridges
  pov(44.48, 46.3, L(V(6, RIVER + 1.4, 18.5), V(7, RIVER + 2.6, 21), 44.48, 46.3), (t) => Wd.ferry.position.clone().add(V(0.3, 1.4 + 3.5 * sstep(45.2, 46.2, t), -3 * sstep(45.2, 46.2, t))), { fov: 46 });   // the drummer takes the ferry
}

// =================== RENDER ===================
const composer = makeComposer({ sat: 1.38, con: 1.12, bloom: 0.1 });
const SKY = makeSky();
const look = (t, cpos) => { SKY.update(cpos, false, composer.grade); if (t > 44.48) { const k = sstep(44.48, 45.0, t); sun.color.setRGB(1, lerp(0.91, 0.7, k), lerp(0.78, 0.45, k)); composer.grade.uniforms.uTint.value.set(lerp(1.03, 1.12, k), lerp(1.0, 0.95, k), lerp(0.96, 0.8, k)); } const tg = sun.target.position; const d = V(cpos.x - tg.x, 0, cpos.z - tg.z).normalize().applyAxisAngle(V(0, 1, 0), 0.8); sun.position.copy(tg).addScaledVector(d, 45).add(V(0, 55, 0)); };
const camOf = dynamicCam(CINE);
makeRenderer({ CINE, camOf, setup, fx, look, composer, DURATION, minY: -20, impacts: [2.0, 8.54, 9.18, 11.58, 12.32, 13.16, 14.0, 23.86, 37.6] });
window.__d = () => ({ KING, CAPT, DRUM, cam, scene, CINE, Wd });
window.__camAt = (f) => { const t = f / 30, S = CINE.shots; let i = 0; while (i < S.length - 1 && t >= S[i + 1].t0) i++; return { ...camOf(i, t), shot: i }; };
(async () => {
  await loadModels(['boulder_01', 'rock_moss_set_01', 'wooden_crate_01']);
  await sky('kloofendal_48d_partly_cloudy_puresky', { env: 0.85 });
  build(); camera(); await ready(); window.ready = true;
})();
