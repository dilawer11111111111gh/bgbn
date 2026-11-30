// THE IRON BOAT (48 s) — golf-v6 method: our own story + the user's own voice, hand-keyed acting on every beat (keys/faceK),
// 3D props in the hands (toWorld/propPt), word-timed cuts with living push-ins + crash zooms, x-ray water for the science.
// Tobias Ashford (blacksmith) vs Barnaby (wood-boat king). Saltmouth harbour, 1890s. Fictional.
import * as THREE from 'three';
import { R, scene, cam, sun, V, pbr, std, mesh, sky, ready, Burst, PT, makeComposer, loadModels } from '../../web/realkit.js';
import { Cine } from '../../web/cine.js';
import { Flat2D } from '../../web/flat2d.js';
import { POSE } from '../../web/roles.js';
import { sstep, clamp, lerp } from '../../web/motion.js';
import { installActing, keys, faceK, makeSky, dynamicCam, makeRenderer, makeAccents, withAccent, EZ } from '../../web/studio.js';
import { WORDS } from './words.js';
import { ENERGY } from './energy.js';
import { DOCK, buildHarbor, ironBoat, woodBoat, arrow, bathtub, banner, hullGeo } from './world.js';
export const DURATION = 48.06;
const W = (t, a, b) => t >= a && t < b;
const XRAY = (t) => t >= 30.02 && t < 44.62;
R.localClippingEnabled = true;
const P = (k) => (typeof POSE[k] === 'function' ? POSE[k](Flat2D.T || 0) : POSE[k]);
// smooth hammer cycle (never two frozen poses): slow wind-up, fast accelerating strike; k = 1 at the top, 0 at the hit (hits land on t = n / rate)
const swing = (t, rate) => { const u = (t * rate) % 1; return u < 0.72 ? EZ.out(u / 0.72) : 1 - ((u - 0.72) / 0.28) ** 2; };

// =================== CAST (dressed for the topic: 1890s harbour) ===================
installActing();
const K = { scene, res: 2.4, wide: true, headroom: 420 };
const TOBIAS = new Flat2D({ ...K, body: 'vest', coat: '#3a3430', shirt: '#e8dcc8', apron: '#7a4a2a', sleeves: true, sleeveCol: '#e8dcc8', collarCol: '#e8dcc8', hair: '#2a1c16', hairStyle: 'messy', beard: '#2a1c16', width: 1.3, size: 2.0, rest: 'hip', seed: 7 });
const BARN = new Flat2D({ ...K, body: 'coat', coat: '#1e3a6a', collarCol: '#f4f0e6', buttons: '#f4f0e6', tie: '#b8302a', badge: null, hat: 'sailor', hatCol: '#f6f4ee', band: '#1e3a6a', hair: '#ece8e0', hairStyle: 'side', beard: '#ece8e0', mustache: true, width: 1.45, size: 2.1, rest: 'behind', seed: 9 });
const ACC = makeAccents(WORDS, ENERGY); for (const C of [TOBIAS, BARN]) { const u0 = C.update.bind(C); C.update = (pose, c) => u0(pose.noAcc ? pose : withAccent(pose, ACC(Flat2D.T || 0, pose.acc ?? 1, C === TOBIAS ? 0 : 1)), c); }
const HAIRC = ['#2a1c16', '#6a3a1e', '#c8642a', '#e8c86a', '#9a9a9a', '#3a2418', '#b8743a'];
const HATS = ['sailor', 'flat', null, 'cap', 'beret', null, 'flat', 'sailor'];
const folk = (k, o = {}) => new Flat2D({ body: ['polo', 'vest', 'overalls', 'coat', 'polo'][k % 5], coat: ['#f4f4f0', '#c8402a', '#2a6ab8', '#4a8a4a', '#e8b83a', '#6a4a8a', '#f4f4f0', '#2a8a8a'][k % 8],
  pattern: k % 3 === 0 ? 'stripes' : null, patCol: 'rgba(30,60,130,0.65)', collarCol: '#ffffff', sleeves: true, hair: HAIRC[k % 7], hairStyle: ['swept', 'curly', 'quiff', 'spiky', 'messy', 'side'][k % 6], hat: HATS[k % 8], hatCol: ['#f4f4f0', '#5a4a3a', '#2a3a5a', '#c8402a'][k % 4], band: '#1e3a6a',
  beard: k % 4 === 1 ? HAIRC[(k + 2) % 7] : null, mustache: k % 5 === 3, apron: k % 7 === 5 ? '#f4f0e6' : null, seed: 30 + k, size: k % 6 === 4 ? 1.5 : 1.85 + (k % 3) * 0.07, width: 0.95 + (k % 3) * 0.14, scene, res: 1.6, wide: true, headroom: 420, ...o });
const CROWD = Array.from({ length: 12 }, (_, k) => folk(k));
CROWD[4].o.signText = "IT'LL SINK!";
const SAWYER = CROWD[0], FISHER = CROWD[1], FERRYMAN = CROWD[3], KID = CROWD[4], BOATMAN = CROWD[5];
const PEOPLE = [TOBIAS, BARN, ...CROWD];
const hide = (c) => { c.mesh.visible = false; c.mesh.rotation.z = 0; if (c.shadow) { c.shadow.visible = false; c.shadow.scale.set(1, 1, 1); } };
const toCam = (C, d, camPos) => { const v = V(camPos.x - C.pos.x, 0, camPos.z - C.pos.z).normalize().multiplyScalar(d); C.mesh.position.add(v); };
function toCamObj(o, d, camPos) { const v = V(camPos.x - o.position.x, 0, camPos.z - o.position.z).normalize().multiplyScalar(d); o.position.add(v); }

// =================== WORLD + PROPS ===================
let KIDSIGN, H, IRON, DISP, RIBS, BARNB, OLDF, OLDPLANKS = [], ANCHOR, ROPE, CRATE, PLANK, SAW, BAR, BARPILE, HOTBAR, MUG, CROWN, GHOST, TUB, BALL, BOWL, ANVIL2, IRONPATCH, RENTSIGN, COINS = [], A = {};
const CLIP = new THREE.Plane(V(0, 0, -1), 100), WATERCLIP = new THREE.Plane(V(0, -1, 0), 0.0);
const HOME = V(-6, DOCK + 1.14, -3.2), FLOAT = V(-6, 0.6, 8.6), BFLOAT = V(-3.75, 0.2, 8.8);
const IRONM = () => std(0x34363c, { m: 0.85, r: 0.35 });
function hullPts(u, len = 4.6, beam = 2.0, depth = 1.05, k = 1.03) { const bw = beam / 2 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.05 + 0.02)), 0.55) * (u > 0.75 ? 1 - Math.pow((u - 0.75) / 0.25, 2) * 0.92 : 1), z = (u - 0.5) * len;
  return Array.from({ length: 13 }, (_, j) => { const a = Math.PI * j / 12; return V(-Math.cos(a) * bw * k, (-Math.sin(a) * depth * (0.55 + 0.45 * Math.sin(Math.PI * u)) + depth * 0.15 * u * u) * k, z); }); }
function build() {
  H = buildHarbor();
  H.water.material = H.water.material.clone();
  // ---- Tobias's iron ferry (+ ribs for the build montage, + the glowing "shoved-aside" water for the science) ----
  IRON = ironBoat(); scene.add(IRON); IRON.traverse((m) => { if (m.isMesh && m.material) { m.material = m.material.clone(); m.material.clippingPlanes = [CLIP]; } });
  DISP = mesh(hullGeo(4.6, 2.0, 1.05), new THREE.MeshStandardMaterial({ color: 0x5ad8ff, emissive: 0x2a9aff, emissiveIntensity: 1.2, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, clippingPlanes: [WATERCLIP] }), 0, 0, 0, false);
  DISP.scale.set(1.04, 1.04, 1.01); DISP.renderOrder = 1; IRON.add(DISP);
  RIBS = new THREE.Group(); IRON.add(RIBS); for (let i = 0; i < 9; i++) { const u = 0.07 + i * 0.107; RIBS.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hullPts(u)), 24, 0.045, 6), std(0x4a3a2a, { r: 0.7 }))); }
  RIBS.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 11 }, (_, i) => hullPts(i / 10)[6])), 40, 0.06, 6), std(0x4a3a2a, { r: 0.7 })));
  // ---- Barnaby's wooden boat (red band) ----
  BARNB = woodBoat('#c8402a', 4.4); scene.add(BARNB); BARNB.children[2].visible = BARNB.children[3].visible = false;
  // ---- the town's last ferry: grey-green, rotten, with a little canopy ----
  OLDF = woodBoat('#5a6a5a', 4.0); OLDF.traverse((m) => { if (m.isMesh && m.material?.color) { m.material = m.material.clone(); m.material.color.multiplyScalar(0.62); } }); scene.add(OLDF); OLDF.children[2].visible = OLDF.children[3].visible = false;
  { const rot = pbr('wood_planks_dirt', [1, 1], { tint: '#6a6a50' }); for (const [x, z] of [[-0.7, -1.2], [0.7, -1.2], [-0.7, 0.2], [0.7, 0.2]]) OLDF.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 6), rot, x, 0.75, z)); const roof = mesh(new THREE.BoxGeometry(1.7, 0.08, 1.8), rot, 0, 1.62, -0.5); roof.rotation.z = 0.08; OLDF.add(roof); OLDF.userData.roof = roof;
    for (let i = 0; i < 3; i++) { const p = mesh(new THREE.BoxGeometry(0.06, 0.22, 1.3), rot); scene.add(p); OLDPLANKS.push(p); } }
  // ---- anchor (hook beat) ----
  ANCHOR = new THREE.Group(); { const m = IRONM(); ANCHOR.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 10), m, 0, 0, 0)); const arm = mesh(new THREE.TorusGeometry(0.38, 0.05, 8, 20, Math.PI), m, 0, -0.42, 0); arm.rotation.z = Math.PI; ANCHOR.add(arm);
    for (const s of [-1, 1]) ANCHOR.add(mesh(new THREE.ConeGeometry(0.09, 0.22, 4), m, s * 0.38, -0.36, 0)); ANCHOR.add(mesh(new THREE.TorusGeometry(0.1, 0.03, 8, 16), m, 0, 0.58, 0)); const st = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.7, 8), m, 0, 0.38, 0); st.rotation.x = Math.PI / 2; ANCHOR.add(st); } scene.add(ANCHOR);
  ROPE = mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 6), std(0xc8a86a, { r: 0.9 })); scene.add(ROPE);
  // ---- small props ----
  CRATE = mesh(new THREE.BoxGeometry(0.55, 0.4, 0.45), pbr('wood_planks_dirt', [1, 1], { tint: '#c89a5a' })); scene.add(CRATE);
  { const tw = pbr('wood_planks_dirt', [1, 0.4], { tint: '#d8a870' }); PLANK = mesh(new THREE.BoxGeometry(2.6, 0.07, 0.34), tw, 19.4, DOCK + 0.8, -4.7); scene.add(PLANK);
    for (const x of [18.6, 20.1]) { const sh = new THREE.Group(); sh.position.set(x, DOCK, -4.7); scene.add(sh); for (const s of [-1, 1]) { const l = mesh(new THREE.BoxGeometry(0.06, 0.82, 0.06), pbr('wood_planks_dirt', [0.2, 1], { tint: '#8a5a32' }), 0, 0.38, s * 0.16); l.rotation.x = s * 0.25; sh.add(l); } sh.add(mesh(new THREE.BoxGeometry(0.1, 0.06, 0.4), pbr('wood_planks_dirt', [0.2, 1], { tint: '#8a5a32' }), 0, 0.74, 0)); }
    SAW = new THREE.Group(); SAW.add(mesh(new THREE.BoxGeometry(0.6, 0.13, 0.012), std(0xb8c0c8, { m: 0.9, r: 0.25 }), -0.32, 0, 0)); SAW.add(mesh(new THREE.BoxGeometry(0.12, 0.16, 0.04), std(0x8a4a22), 0.0, 0.01, 0)); scene.add(SAW); }
  BAR = mesh(new THREE.BoxGeometry(0.16, 0.14, 1.0), pbr('rusty_metal_02', [0.3, 1], { tint: '#6a6e78' })); scene.add(BAR);
  BARPILE = new THREE.Group(); for (let i = 0; i < 4; i++) BARPILE.add(mesh(new THREE.BoxGeometry(1.0, 0.12, 0.14), pbr('rusty_metal_02', [1, 0.3], { tint: '#6a6e78' }), 0, 0.06 + (i > 2 ? 0.12 : 0), (i % 3) * 0.16 - 0.16)); BARPILE.position.set(-2.55, DOCK, -0.75); scene.add(BARPILE);
  HOTBAR = mesh(new THREE.BoxGeometry(0.55, 0.06, 0.12), std(0xff7a2a, { e: 0xff5a10, ei: 4 })); scene.add(HOTBAR);
  MUG = new THREE.Group(); { const m = IRONM(); MUG.add(mesh(new THREE.CylinderGeometry(0.08, 0.072, 0.16, 16), m)); MUG.add(mesh(new THREE.TorusGeometry(0.05, 0.015, 6, 12), m, 0.09, 0, 0)); } scene.add(MUG);
  CROWN = new THREE.Group(); { const cm = pbr('wood_planks_dirt', [0.5, 0.5], { tint: '#d8a060' }); CROWN.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 14, 1, true), cm)); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; CROWN.add(mesh(new THREE.ConeGeometry(0.045, 0.12, 5), cm, Math.cos(a) * 0.16, 0.1, Math.sin(a) * 0.16)); } } scene.add(CROWN);
  GHOST = mesh(new THREE.BoxGeometry(0.16, 0.14, 1.0), new THREE.MeshStandardMaterial({ color: 0x7ae8ff, emissive: 0x2aa8ff, emissiveIntensity: 1.6, transparent: true, opacity: 0.85 })); scene.add(GHOST);
  TUB = bathtub(); TUB.visible = false;
  BALL = mesh(new THREE.SphereGeometry(0.16, 24, 16), IRONM()); scene.add(BALL);
  { const pts = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2; pts.push(new THREE.Vector2(Math.sin(a) * 0.42 + 0.001, -Math.cos(a) * 0.17)); } const m = IRONM(); m.side = THREE.DoubleSide; BOWL = mesh(new THREE.LatheGeometry(pts, 32), m); scene.add(BOWL); }
  // ---- smithy dressing: smaller anvil, iron goods on the wall, iron stool, FORGE FOR RENT sign ----
  const S = H.smithy; H.anvil.scale.setScalar(0.85); H.anvil.position.set(0.6, 0.36, 0.95);
  { const m = IRONM(); for (let i = 0; i < 6; i++) { const hs = mesh(new THREE.TorusGeometry(0.12, 0.028, 8, 20, Math.PI * 1.55), m, 0.6 + i * 0.36, 2.15, -2.9); hs.rotation.z = -Math.PI * 0.27 - Math.PI / 2; S.add(hs); }
    for (let i = 0; i < 4; i++) { const pan = new THREE.Group(); pan.add(mesh(new THREE.CylinderGeometry(0.2 - i * 0.02, 0.17 - i * 0.02, 0.06, 20), m)); pan.add(mesh(new THREE.BoxGeometry(0.04, 0.03, 0.34), m, 0, 0, 0.3)); pan.position.set(0.9 + i * 0.55, 1.55, -2.85); pan.rotation.x = Math.PI / 2 - 0.1; S.add(pan); }
    const ket = mesh(new THREE.SphereGeometry(0.2, 18, 12), m, 3.1, 2.75, -2.8); ket.scale.y = 0.8; S.add(ket); const sp = mesh(new THREE.ConeGeometry(0.04, 0.2, 8), m, 3.32, 2.8, -2.8); sp.rotation.z = -1.0; S.add(sp);
    S.add(mesh(new THREE.BoxGeometry(1.6, 0.05, 0.3), pbr('wood_planks_dirt', [1, 0.2], { tint: '#6a4a2a' }), 2.9, 2.52, -2.85));
    for (let i = 0; i < 10; i++) { const l = mesh(new THREE.TorusGeometry(0.06, 0.014, 6, 12), m, -0.9, 2.9 - i * 0.09, -2.86); l.rotation.y = i % 2 ? Math.PI / 2 : 0; l.scale.y = 1.4; S.add(l); }
    const stool = new THREE.Group(); stool.add(mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 18), m, 0, 0.56, 0)); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; stool.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 6), m, Math.cos(a) * 0.17, 0.28, Math.sin(a) * 0.17)); } stool.position.set(2.75, 0, -0.6); S.add(stool); }
  RENTSIGN = banner('FORGE FOR RENT', 1.5, 0.42, '#f4e6c8', '#a8302a', null, '#3a2418'); RENTSIGN.position.set(0.95, 2.75, 2.45); S.add(RENTSIGN); for (const x of [0.35, 1.55]) S.add(mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.9, 4), std(0x2a2a2a), x, 3.8, 2.45));
  ANVIL2 = H.anvil.clone(); ANVIL2.position.set(0.55, 0.36, 2.75); H.yard.add(ANVIL2);
  IRONPATCH = new THREE.Group(); { IRONPATCH.add(banner('IRON', 0.95, 0.36, '#2a2e36', '#f4f0e6', null, '#2a2e36')); const x = mesh(new THREE.BoxGeometry(0.9, 0.05, 0.02), std(0xc8302a), 0, 0.26, 0.02); x.rotation.z = 0.2; IRONPATCH.add(x); } IRONPATCH.position.set(0.62, 3.92, -2.33); H.yard.add(IRONPATCH);
  for (let i = 0; i < 5; i++) { const c = mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.014, 18), std(0xc8ccd4, { m: 0.9, r: 0.25 })); scene.add(c); COINS.push(c); }
  // ---- science arrows (world space, turned to face the camera every frame) ----
  for (let i = 0; i < 5; i++) A['up' + i] = arrow(0x2a7aff, i === 2 ? 'PUSH' : null);
  for (let i = 0; i < 4; i++) A['side' + i] = arrow(0xf4f8ff);
  A.wt = arrow(0xe8402a, 'WEIGHT'); A.upS = arrow(0x2a7aff, 'PUSH'); A.wtS = arrow(0xe8402a, 'WEIGHT');
  for (const a of Object.values(A)) { a.rotation.order = 'YZX'; a.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.depthTest = false; m.renderOrder = 6; if (m.material.emissive && !m.material.map) m.material.emissiveIntensity = 0.5; } }); }
  KIDSIGN = new THREE.Group(); KIDSIGN.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.8, 6), std(0x8a5a32), 0, -0.25, 0)); const kb = banner("IT'LL SINK!", 0.78, 0.34, '#f6d84a', '#2a1810', null, '#2a1810'); kb.position.y = 0.2; KIDSIGN.add(kb); scene.add(KIDSIGN);
}

// =================== FX ===================
{ const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 30, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(225,248,255,0.85)'); gr.addColorStop(1, 'rgba(190,235,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  PT.drop = new THREE.CanvasTexture(c); PT.drop.colorSpace = THREE.SRGBColorSpace; }
const SP = (seed) => new Burst({ n: 30, dur: 0.05, life: 0.42, speed: [2, 6.5], dir: [0, 1, 0.4], spread: 1.1, g: -12, size: [0.03, 0.09], tex: 'spark', add: true, seed });
const B = {
  s1: SP(11), s2: SP(12), s3: SP(13), s4: SP(21), build: SP(22),
  knock: new Burst({ n: 10, dur: 0.05, life: 0.35, speed: [0.8, 1.8], dir: [0, 1, 0], spread: 1.2, g: -4, size: [0.04, 0.09], tex: 'star', add: true, seed: 23 }),
  dust: new Burst({ n: 22, dur: 0.12, life: 0.8, speed: [1.2, 3.2], dir: [0, 0.6, 0], spread: 1.6, g: -1.5, size: [0.25, 0.55], grow: 1.3, tex: 'smoke', opacity: 0.75, seed: 6 }),
  dust2: new Burst({ n: 16, dur: 0.4, life: 0.7, speed: [0.8, 2.0], dir: [0, 0.6, 0], spread: 1.4, g: -1.5, size: [0.2, 0.45], grow: 1.3, tex: 'smoke', opacity: 0.6, seed: 27 }),
  sawdust: new Burst({ n: 14, dur: 0.3, life: 0.5, speed: [0.6, 1.6], dir: [0, 0.2, 0.3], spread: 1.0, g: -6, size: [0.02, 0.05], tex: 'confetti', seed: 24 }),
  splash: new Burst({ n: 40, dur: 0.1, life: 0.9, speed: [2.5, 5.5], dir: [0, 1, 0], spread: 0.55, g: -10, size: [0.1, 0.3], grow: 0.5, tex: 'drop', seed: 7 }),
  splashS: new Burst({ n: 22, dur: 0.08, life: 0.7, speed: [1.5, 3.5], dir: [0, 1, 0], spread: 0.5, g: -10, size: [0.07, 0.2], grow: 0.5, tex: 'drop', seed: 25 }),
  splashS2: new Burst({ n: 22, dur: 0.08, life: 0.7, speed: [1.5, 3.5], dir: [0, 1, 0], spread: 0.5, g: -10, size: [0.07, 0.2], grow: 0.5, tex: 'drop', seed: 28 }),
  splashBig: new Burst({ n: 140, dur: 0.18, life: 1.2, speed: [3, 8.5], dir: [0, 1, 0.5], spread: 0.75, g: -10, size: [0.12, 0.36], grow: 0.5, tex: 'drop', seed: 9 }),
  bubbles: new Burst({ n: 30, dur: 1.2, life: 1.4, speed: [0.6, 1.4], dir: [0, 1, 0], spread: 0.4, g: 0.8, size: [0.06, 0.16], tex: 'bubble', seed: 10 }),
  bubbles2: new Burst({ n: 30, dur: 1.4, life: 1.6, speed: [0.6, 1.4], dir: [0, 1, 0], spread: 0.5, g: 0.8, size: [0.07, 0.18], tex: 'bubble', seed: 14 }),
  bubbles3: new Burst({ n: 30, dur: 1.4, life: 1.6, speed: [0.6, 1.4], dir: [0, 1, 0], spread: 0.5, g: 0.8, size: [0.07, 0.18], tex: 'bubble', seed: 29 }),
  sand: new Burst({ n: 22, dur: 0.1, life: 1.1, speed: [0.6, 1.8], dir: [0, 0.5, 0], spread: 1.6, g: -0.6, size: [0.3, 0.8], grow: 1.4, tex: 'smoke', opacity: 0.7, seed: 15 }),
  tears: new Burst({ n: 14, dur: 0.5, life: 0.55, speed: [1, 2.2], dir: [0, 1, 0], spread: 1.0, g: -8, size: [0.05, 0.09], tex: 'bubble', seed: 16 }),
  confetti: new Burst({ n: 90, dur: 0.6, life: 1.8, speed: [3, 7], dir: [0, 1, 0], spread: 0.9, g: -5, size: [0.1, 0.18], tex: 'confetti', seed: 17 }),
  bonk: new Burst({ n: 14, dur: 0.05, life: 0.5, speed: [1.5, 3], dir: [0, 1, 0], spread: 1.2, g: -6, size: [0.06, 0.14], tex: 'star', add: true, seed: 18 }),
  shine: new Burst({ n: 8, dur: 0.15, life: 0.6, speed: [0.05, 0.3], dir: [0, 1, 0], spread: 1, g: 0, size: [0.05, 0.16], grow: 1.5, tex: 'star', add: true, seed: 19 }),
  stream: new Burst({ n: 40, dur: 0.6, life: 0.7, speed: [3, 4.5], dir: [0, 1, 0], spread: 0.25, g: 0, size: [0.08, 0.18], tex: 'bubble', seed: 26 }),
};
const FISH = []; { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#f2a83a'; g.beginPath(); g.ellipse(56, 32, 40, 18, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(92, 32); g.lineTo(124, 12); g.lineTo(124, 52); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(34, 27, 6, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(33, 27, 3, 0, 7); g.fill();
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, color: [0xffffff, 0xffc8c8, 0xc8f0ff][i % 3] })); s.scale.set(0.5, 0.25, 1); scene.add(s); FISH.push(s); } }

// =================== helpers ===================
const inBoat = (boat, lx, ly, lz) => boat.localToWorld(V(lx, ly, lz));
const putIn = (C, boat, lx, ly, lz) => { boat.updateMatrixWorld(true); const p = inBoat(boat, lx, ly, lz); C.place(p.x, p.y, p.z); };
const faceArrow = (a, camPos, down = false) => { a.rotation.set(0, Math.atan2(camPos.x - a.position.x, camPos.z - a.position.z), down ? Math.PI : 0); if (a.userData.tag) a.userData.tag.rotation.z = down ? Math.PI : 0; };
// iron boat timeline: home on the quay → launched down the slipway → floating
function boatState(t) {
  if (t < 26.44) return { p: HOME.clone().add(V(0, t >= 2.46 && t < 3.1 ? -0.1 * sstep(2.42, 2.5, t) : 0, 0)), rx: 0 };
  const slide = clamp((t - 26.44) / 0.5, 0, 1), flat = slide * slide * 2.9;   // eased start across the cobbles
  if (t < 26.94) return { p: HOME.clone().add(V(0, 0, flat)), rx: 0 };
  const SLP = H.slip, ang = Math.atan2(SLP.top.y - SLP.bot.y, SLP.bot.z - SLP.top.z), u = clamp((t - 26.94) / 0.62, 0, 1), d = u * u * 7.5;
  const start = HOME.clone().add(V(0, 0, 2.9)); const p = start.clone().add(V(0, -Math.sin(ang) * d, Math.cos(ang) * d));
  if (t < 27.56) return { p, rx: ang * sstep(26.94, 27.1, t) };
  const k = clamp((t - 27.56) / 1.2, 0, 1), e = 1 - (1 - k) ** 3; const q = p.clone().lerp(FLOAT, e); q.y += Math.sin((t - 27.56) * 5) * 0.22 * Math.exp(-(t - 27.56) * 1.6);
  return { p: q, rx: ang * (1 - e) * Math.exp(-(t - 27.56) * 4) + Math.sin(t * 2.1) * 0.02 };
}

// =================== SETUP per frame ===================
function setup(t, camPos) {
  Flat2D.T = t; Flat2D.E = 0; Flat2D.ON = 0; for (const c of PEOPLE) hide(c);
  for (const o of [KIDSIGN, CRATE, SAW, BAR, HOTBAR, MUG, CROWN, GHOST, TUB, BALL, BOWL, ANCHOR, ROPE, IRONPATCH, ...COINS, ...OLDPLANKS]) o.visible = false; for (const a of Object.values(A)) a.visible = false;
  IRON.visible = true; BARNB.visible = false; OLDF.visible = false; RIBS.visible = false; DISP.visible = false; CLIP.constant = 100; BARPILE.visible = W(t, 20.34, 22.0); ANVIL2.visible = W(t, 44.62, 46.32);
  const S = H.smithy.position, Y = H.yard.position, cr = (pose) => ({ e: 0.7, noIdle: true, ...pose });
  // ambient life: gulls circle, forge flickers, weeds sway, moored boats bob, fish swim around the current underwater action
  H.gulls.forEach((g) => { const u = g.userData, a = t * u.sp + u.ph; g.position.set(u.c.x + Math.cos(a) * u.r, u.c.y + Math.sin(t * 2 + u.ph) * 0.3, u.c.z + Math.sin(a) * u.r); });
  H.forgeL.intensity = 22 * (1 + 0.12 * Math.sin(t * 13) + 0.08 * Math.sin(t * 29)) * (W(t, 9.94, 10.3) ? 1.8 : 1); H.coals.material.emissiveIntensity = 5 * (1 + 0.1 * Math.sin(t * 17));
  H.weeds.forEach((w) => { w.rotation.z = Math.sin(t * 1.4 + w.userData.ph) * 0.15; });
  H.moored.forEach((b, i) => { b.position.y = 0.32 + Math.sin(t * 1.3 + i) * 0.05; b.rotation.z = Math.sin(t * 1.1 + i * 2) * 0.04; });
  { const C = t < 5 ? V(11.4, -2.6, 7.6) : V(-1.4, -3.2, 6.8); FISH.forEach((f, i) => { const a = t * (0.6 + i * 0.07) + i * 0.7, rr = 1.2 + (i % 4) * 0.45; const flee = W(t, 24.0, 26) ? (t - 24.0) * 3.5 : 0;
    f.position.set(C.x + Math.cos(a) * (rr + flee), C.y + (i % 5) * 0.45 - 0.9 + Math.sin(a * 2) * 0.15, C.z + Math.sin(a) * (rr + flee)); f.material.rotation = 0; f.scale.x = (Math.sin(a) > 0 ? -1 : 1) * 0.5; f.visible = camPos.y < 0; }); }
  // the iron boat follows its own timeline
  { const b = boatState(t); IRON.position.copy(b.p); IRON.rotation.set(b.rx, 0, t > 27.4 ? Math.sin(t * 1.7) * 0.025 : 0); IRON.updateMatrixWorld(true); }

  // ======== A1 0 - 1.9  "He built a boat out of iron": Tobias rivets the hull, sparks on built / boat / iron ========
  if (t < 3.08) { TOBIAS.place(-4.35, DOCK, -2.75);
    if (t < 1.9) { const UP = { armL: [165, 25], armR: [40, -125], lean: -4, tilt: 8, bend: -14, squash: -0.04, headLag: -6 }, HIT = { armL: [72, 4], armR: [40, -125], lean: 10, tilt: -8, bend: 20, squash: 0.09, headLag: 8 };
      const k = keys(t, [[0, UP], [0.3, HIT, 0.06, 'in'], [0.5, UP, 0.14], [0.68, HIT, 0.06, 'in'], [0.92, UP, 0.16], [1.26, HIT, 0.06, 'in'], [1.5, { ...UP, armL: [120, 10], tilt: -4, lean: -4 }, 0.2, 'back']]);
      TOBIAS.update({ e: 1, ...k, prop: 'hammer', propHand: 'L', propFront: true, noBlink: true, noIdle: true, turn: -0.35, face: faceK(t, [[0, { eyes: 'stare', mouth: 'psycho', brow: -0.6, look: [-0.7, 0.4] }], [0.3, { eyes: 'squeeze', mouth: 'teeth', brow: -0.9 }], [0.5, { eyes: 'stare', mouth: 'psycho', brow: -0.5, look: [-0.7, 0.4] }], [1.5, { eyes: 'lid', lid: 0.25, mouth: 'grin', brow: 0.6, look: [0.4, -0.2] }]]) }, camPos); }
    // A2 1.9 - 2.42 "Solid": knock-knock on the hull with his knuckles, proud grin
    else if (t < 2.42) { const kn = (t > 1.98 && t < 2.06) || (t > 2.12 && t < 2.2);
      TOBIAS.update({ e: 1, armL: kn ? [84, -2] : [92, -24], armR: [40, -125], lean: kn ? -6 : -2, tilt: kn ? -5 : 4, turn: -0.2, noIdle: true, face: { eyes: 'lid', lid: 0.3, mouth: 'grin', brow: 0.7, look: [0.5, 0] } }, camPos); }
    // A3 2.42 - 3.08 "Heavy": he slaps the hull — the cradle cracks, the boat thumps down, dust, he bounces
    else { const u = sstep(2.42, 2.52, t), bnc = t > 2.48 ? Math.abs(Math.sin((t - 2.48) * 11)) * Math.exp(-(t - 2.48) * 3) : 0;
      TOBIAS.update({ e: 1, armL: t < 2.48 ? [96, -10] : [150, -20], armR: t < 2.48 ? [40, -125] : [150, -20], hop: 26 * bnc, squash: -0.06 * bnc, lean: -8 * u, legOut: 12 * bnc, noIdle: true, face: t < 2.48 ? { eyes: 'lid', lid: 0.3, mouth: 'grin', brow: 0.4 } : { eyes: 'tiny', mouth: 'scream', brow: 1.5 } }, camPos); } }
  // ======== A4 3.08 - 3.92  "sinking iron": underwater, an iron anchor plunges past, rope trailing ========
  if (W(t, 3.08, 3.92)) { ANCHOR.visible = ROPE.visible = true; const d = t - 3.08; const p = V(11.8, 0.1 - 9 * d * d - 0.8 * d, 7.4); ANCHOR.position.copy(p); ANCHOR.rotation.set(0.15, d * 0.6, 0.08);
    const top = V(11.8, 0.4, 7.2), ring = p.clone().add(V(0, 0.6, 0)); ROPE.position.copy(top).lerp(ring, 0.5); ROPE.scale.y = Math.max(0.01, top.distanceTo(ring)); ROPE.lookAt(ring); ROPE.rotateX(Math.PI / 2); }
  // ======== B 3.92 - 5.8  "You see, in the harbor town of Saltmouth": townsfolk bustle along the quay ========
  if (W(t, 3.92, 5.8)) CROWD.forEach((c, i) => { const dir = i % 2 ? 1 : -1, x = -34 + i * 2.6 + dir * (t - 3.92) * 1.3; c.place(x, DOCK, -2.4 - (i % 4) * 1.1); c.update(cr({ ...P('walk'), walk: t * 9 + i, prop: i % 3 === 0 ? 'sack' : i % 4 === 1 ? 'bucket' : null, face: i % 2 ? 'happy' : 'neutral', flip: dir < 0 }), camPos); });
  // ======== C1 5.8 - 6.84  "every boat was made of": wooden boats bob in a row, a boatman waves from one ========
  if (W(t, 5.8, 6.84)) { const b = H.moored[1]; putIn(BOATMAN, b, 0, -0.62, -0.5); const wv = Math.sin(t * 15); BOATMAN.update(cr({ armL: [40, -60], armR: [155 + 14 * wv, 20 * wv], tilt: 4 + 3 * wv, face: 'happy', e: 1 }), camPos); toCam(BOATMAN, 0.3, camPos); if (BOATMAN.shadow) BOATMAN.shadow.visible = false; }
  // ======== C2 6.84 - 7.32  "wood": the yard's sawyer saws a plank, sawdust flying ========
  if (W(t, 6.84, 7.32)) { SAWYER.place(20.05, DOCK, -5.25); const s = Math.sin(t * 22); SAWYER.update(cr({ armR: [72 + 16 * s, -40 + 10 * s], armL: [60, -60], lean: 12 + 3 * s, bend: 10, e: 1, face: { eyes: 'lid', lid: 0.35, mouth: 'teeth', brow: -0.6, look: [0.4, 0.8] } }), camPos);
    SAW.visible = true; const h = SAWYER.toWorld(SAWYER.handR); SAW.position.copy(h).add(V(0, 0, 0.12)); SAW.rotation.set(0, 0, 0.62); }
  // ======== D1 7.32 - 8.08  "Wood floats": a fisherman lobs a crate off the jetty — it bobs right back up ========
  if (W(t, 7.32, 8.08)) { FISHER.place(4.85, DOCK, 4.5); const k = keys(t, [[7.32, { armL: [40, 30], armR: [40, -125], lean: 8, bend: 10 }], [7.4, { armL: [150, 10], armR: [40, -125], lean: -10, bend: -10, hop: 6 }, 0.07, 'back'], [7.7, { armL: [100, -10], armR: [40, -125], lean: -2 }, 0.2], [7.84, { armL: [80, -40], armR: [40, -125], tilt: 8 }, 0.15]]);
    FISHER.update(cr({ e: 1, ...k, face: faceK(t, [[7.32, { eyes: 'lid', lid: 0.3, mouth: 'flat', brow: -0.4 }], [7.62, { eyes: 'lid', lid: 0.45, mouth: 'smirk1', brow: 0.6, look: [-0.8, 0.5] }]]) }), camPos);
    CRATE.visible = true; const u = clamp((t - 7.42) / 0.22, 0, 1); if (t < 7.42) CRATE.position.copy(FISHER.toWorld(FISHER.handL)).add(V(0, 0.05, 0)); else { const s0 = V(4.6, DOCK + 1.6, 4.6), e0 = V(3.4, 0.1, 5.4); CRATE.position.set(lerp(s0.x, e0.x, u), lerp(s0.y, e0.y, u) + Math.sin(u * Math.PI) * 0.5, lerp(s0.z, e0.z, u)); }
    if (t > 7.64) CRATE.position.y = 0.12 + Math.sin((t - 7.64) * 9) * 0.12 * Math.exp(-(t - 7.64) * 2.5); CRATE.rotation.set(u * 2.5, u * 1.2, Math.sin(t * 6) * 0.1); }
  // ======== D2 8.08 - 9.2  "Everybody knows that.": a row of townsfolk nod together, smug ========
  if (W(t, 8.08, 9.2)) { [CROWD[2], CROWD[7], CROWD[9], CROWD[11]].forEach((c, i) => { c.place(5.0 - i * 0.82, DOCK, -1.1 - (i % 2) * 0.12); const nod = Math.max(0, Math.sin((t - 8.08) * 9.5)) * (t < 8.95 ? 1 : 0);
    c.update(cr({ e: 1, ...P(i % 2 ? 'crossArms' : 'hips'), headLag: 14 * nod, bob: 3 * nod, tilt: (i % 2 ? 4 : -4), face: { eyes: 'lid', lid: 0.5 + 0.25 * nod, squint: 0.15, mouth: 'smirk1', brow: 0.6, look: [0, 0.5 * nod] } }), camPos); }); }
  // ======== E1 9.2 - 10.4  "And Tobias the blacksmith": CLANG on the glowing bar, then hammer to the shoulder, chest out ========
  if (W(t, 9.2, 10.4)) { TOBIAS.place(S.x - 0.3, DOCK, S.z + 0.8); HOTBAR.visible = true; HOTBAR.position.copy(S).add(V(0.5, 1.03, 0.95));
    const UP = { armR: [165, 24], armL: [40, -125], lean: 4, tilt: 8, bend: -14, squash: -0.04 }, HIT = { armR: [74, 4], armL: [40, -125], lean: -10, tilt: -8, bend: 20, squash: 0.1, headLag: 8 };
    const k = keys(t, [[9.2, UP], [9.5, HIT, 0.06, 'in'], [9.72, { ...UP, tilt: 4 }, 0.14], [9.94, { armR: [150, -150], armL: [40, -125], lean: -10, tilt: -6, squash: -0.07, hop: 10 }, 0.12, 'back']]);
    TOBIAS.update({ e: 1, ...k, prop: 'hammer', propHand: 'R', propFront: true, noIdle: true, face: faceK(t, [[9.2, { eyes: 'stare', mouth: 'psycho', brow: -0.5, look: [0.7, 0.5] }], [9.5, { eyes: 'squeeze', mouth: 'teeth', brow: -0.9 }], [9.94, { eyes: 'lid', lid: 0.45, mouth: 'smirk1', brow: 0.4, look: [0, -0.3] }]]) }, camPos); }
  // ======== E2 10.4 - 11.48  "only knew iron": iron pans, iron horseshoes, iron kettle — and he sips from an IRON mug ========
  if (W(t, 10.4, 11.48)) { TOBIAS.place(S.x + 1.9, DOCK, S.z + 0.35); const k = keys(t, [[10.4, { armL: [60, -110], armR: [40, -125] }], [10.6, { armL: [110, -150], armR: [40, -125], tilt: -6, lean: -6 }, 0.14], [10.98, { armL: [120, -40], armR: [40, -125], tilt: 6, hop: 8 }, 0.1, 'back']]);
    TOBIAS.update({ e: 1, ...k, noIdle: true, face: faceK(t, [[10.4, { eyes: 'lid', lid: 0.3, mouth: 'smirk1', brow: 0.3 }], [10.6, { eyes: 'closed', mouth: 'smallO', brow: 0.5 }], [10.98, { eyes: 'lid', lid: 0.3, mouth: 'grin', brow: 0.8, look: [0.6, 0] }]]) }, camPos);
    MUG.visible = true; MUG.position.copy(TOBIAS.toWorld(TOBIAS.handL)).add(V(0, 0.06, 0)); MUG.rotation.set(0, 0.5, t > 10.6 && t < 10.98 ? 0.5 : 0); toCamObj(MUG, 0.08, camPos); }
  // ======== F 11.48 - 13.6  "the town's last ferry rotted away": planks drop off, the canopy sags, it sinks — the ferryman leaps to the jetty ========
  if (W(t, 11.48, 13.6)) { OLDF.visible = true; const sink = sstep(12.9, 13.6, t), sag = sstep(12.76, 13.0, t); OLDF.position.set(3.1, 0.18 - sink * 1.4 + Math.sin(t * 2) * 0.03, 9.4); OLDF.rotation.set(sink * 0.2, 0.06, sink * 0.3 + sag * 0.05 + Math.sin(t * 13) * 0.015 * sag * (1 - sink));
    OLDF.userData.roof.rotation.z = 0.08 + sag * 0.5; OLDF.userData.roof.position.y = 1.62 - sag * 0.35; OLDF.updateMatrixWorld(true);
    OLDPLANKS.forEach((p, i) => { p.visible = true; const t0 = 12.76 + i * 0.12, u = clamp((t - t0) / 0.35, 0, 1); const base = inBoat(OLDF, 0.92, -0.25 - i * 0.18, -0.8 + i * 0.7); p.position.copy(base).add(V(u * 0.35, -u * u * 0.6 + (t > t0 + 0.35 ? -0.1 : 0), 0)); p.rotation.set(0, 0.06, u * 1.4); });
    const jump = sstep(12.95, 13.3, t); const onb = inBoat(OLDF, 0, -0.62, 0.3); FERRYMAN.place(lerp(onb.x, 5.0, jump), lerp(onb.y, DOCK, jump) + Math.sin(jump * Math.PI) * 0.9, lerp(onb.z, 9.9, jump));
    FERRYMAN.update(cr({ e: 1, ...(t < 12.76 ? { armL: [40, -60], armR: [100, 30], prop: 'paddle', propHand: 'R' } : jump < 1 ? P('flail') : { ...P('panic'), hop: 0 }), face: t < 12.4 ? 'calm' : t < 12.76 ? 'worried' : 'panic', legOut: jump > 0 && jump < 1 ? 30 : 0 }), camPos); if (FERRYMAN.shadow) FERRYMAN.shadow.visible = jump >= 1; }
  // ======== G 13.6 - 16.28  "he hammered a new one together out of iron plates": the hull grows stern-to-bow over its ribs ========
  if (W(t, 13.6, 16.28)) { const g = sstep(13.7, 16.0, t); CLIP.constant = -5.65 + g * 4.9; RIBS.visible = true; const tz = lerp(-4.9, -1.4, g);
    TOBIAS.place(-4.35, DOCK, tz); const k = swing(t, 4.2), HIT = k < 0.35;
    TOBIAS.update({ e: 1, armL: [lerp(74, 165, k), lerp(4, 24, k)], armR: [40, -125], lean: lerp(10, -4, k), bend: lerp(20, -14, k), tilt: lerp(-8, 6, k), squash: lerp(0.09, -0.03, k), prop: 'hammer', propHand: 'L', propFront: true, turn: -0.35, sweat: t * 2, noIdle: true, noAcc: true, face: HIT ? { eyes: 'squeeze', mouth: 'teeth', brow: -0.9 } : { eyes: 'stare', mouth: 'psycho', brow: -0.4, look: [-0.8, 0.4] } }, camPos); }
  // ======== H 16.28 - 17.9  "The whole harbor came to watch it sink": the town floods in, points and laughs; IT'LL SINK! ========
  if (W(t, 16.28, 17.9)) { const SPOTS = [[-7.3, -1.4], [-7.9, -2.3], [-7.4, -3.3], [-8.1, -4.1], [-7.6, -5.0], [-4.7, -1.5], [-4.1, -2.3], [-4.6, -3.3], [-3.9, -4.1], [-4.4, -5.0], [-3.8, -1.0]];
    const who = CROWD.filter((c) => c !== FERRYMAN); who.forEach((c, i) => { const [x, z] = c === KID ? [-4.55, -0.75] : SPOTS[i % SPOTS.length]; const arr = sstep(16.28 + i * 0.04, 16.84 + i * 0.04, t), side = x < -6 ? -1 : 1; c.place(x + side * (1 - arr) * 6, DOCK, z);
      const lol = t > 17.3 ? Math.abs(Math.sin(t * 10 + i)) : 0; const pose = arr < 1 ? { ...P('run'), walk: t * 14 + i, flip: side > 0 } : t < 17.26 ? (i % 3 === 0 ? { armR: [95, -4], armL: [40, -120] } : P('hips')) : i % 2 ? P('laughPoint') : P('laugh');
      c.update(cr({ e: 1, ...pose, ...(c === KID ? { armR: [150, 8], hop: lol * 14 } : {}), hop: (pose.hop || 0) + lol * 10, face: arr < 1 ? 'neutral' : t < 17.26 ? 'smug' : 'laugh', turn: arr < 1 ? 0 : side * -0.4 }), camPos); });
    if (KID.handR) { KIDSIGN.visible = true; KIDSIGN.position.copy(KID.toWorld(KID.handR)).add(V(0, 0.42, 0)); toCamObj(KIDSIGN, 0.12, camPos); KIDSIGN.rotation.set(0, Math.atan2(camPos.x - KIDSIGN.position.x, camPos.z - KIDSIGN.position.z), 0.08 * Math.sin(t * 9)); }
    TOBIAS.place(-6.9, DOCK, -0.55); TOBIAS.update({ e: 1, ...P('proud'), noIdle: true, face: t < 17.3 ? { eyes: 'lid', lid: 0.4, mouth: 'smirk1', brow: 0.4 } : { eyes: 'lid', lid: 0.5, lidTilt: -0.3, mouth: 'flat', brow: -0.6, look: [0.8, 0] } }, camPos); }
  // ======== I1 17.9 - 19.32  "His rival, Barnaby": arms crossed in his boatyard, nose in the air  ·  I2 19.32 - 20.34 the wooden crown ========
  if (W(t, 17.9, 20.34)) { BARN.place(Y.x - 0.15, DOCK, Y.z + 2.7);
    const k = keys(t, [[17.9, { ...P('crossArms'), lean: -6, tilt: 4 }], [18.58, { ...P('crossArms'), lean: -10, tilt: -6, hop: 6, squash: -0.05 }, 0.12, 'back'], [19.32, { armR: [150, -150], armL: [150, -150], lean: -4 }, 0.15], [19.62, { armR: [165, -165], armL: [165, -165], hop: 4 }, 0.1], [19.8, { armL: [40, -125], armR: [100, -10], lean: -8, tilt: -8, squash: -0.05 }, 0.14, 'back']]);
    BARN.update({ e: 1, ...k, noIdle: true, face: faceK(t, [[17.9, { eyes: 'lid', lid: 0.45, mouth: 'smirk1', brow: -0.3, look: [0.3, -0.6] }], [18.58, { eyes: 'lid', lidL: 0.3, lidR: 0.55, mouth: 'smirk', browL: 1.0, browR: -0.4, look: [0.8, -0.2] }], [19.42, { eyes: 'lid', lid: 0.2, mouth: 'grin', brow: 0.7, look: [0, -0.6] }]]) }, camPos);
    if (t > 19.32) { CROWN.visible = true; const hd = BARN.headWorld(); const on = sstep(19.5, 19.66, t); const hand = BARN.toWorld(BARN.handR); CROWN.position.copy(hand).lerp(hd.clone().add(V(0, 0.2, 0)), on); toCamObj(CROWN, 0.12, camPos); CROWN.rotation.set(0.15, 0, -0.1 * on); } }
  // ======== J 20.34 - 21.4  "laughed so hard": belly laugh, tears, slaps his knee · K 21.4 - 23.86 grabs an iron bar, holds it up, THROWS it ========
  if (W(t, 20.34, 23.86)) { BARN.place(-3.5, DOCK, -0.8);
    const k = keys(t, [[20.34, { armL: [35, -110], armR: [35, -110], lean: -16, squash: 0.08, hop: 10 }], [20.88, { armL: [20, 30], armR: [35, -110], lean: 24, bend: 18, tilt: 8 }, 0.1, 'back'], [21.4, { armR: [30, 20], armL: [40, -60], lean: 26, bend: 26, kneel: 0.35, tilt: 6 }, 0.14], [21.86, { armR: [168, 10], armL: [40, -60], lean: -10, tilt: -8, hop: 8 }, 0.12, 'back'], [22.16, { armR: [150, -40], armL: [100, 20], lean: -16, bend: -16, tilt: 10 }, 0.12], [22.36, { armR: [60, 30], armL: [30, -40], lean: 16, bend: 18, tilt: -8 }, 0.06, 'out'], [22.94, { armR: [95, -2], armL: [35, -110], lean: -4, tilt: 6 }, 0.14, 'back']]);
    const laugh = t < 21.4; BARN.update({ e: 1, ...k, noIdle: true, tears: laugh && t > 20.5, whoosh: t > 22.36 && t < 22.6 ? [200, 330, 1] : undefined, face: faceK(t, [[20.34, { eyes: 'squeeze', mouth: 'laugh', brow: 0.6 }], [21.4, { eyes: 'lid', lid: 0.35, mouth: 'psycho', brow: -0.7, look: [0.6, 0.6] }], [21.86, { eyes: 'lid', lid: 0.4, mouth: 'grin', brow: -0.6, look: [0.4, -0.5] }], [22.36, { eyes: 'stare', mouth: 'teeth', brow: -1 }], [22.94, { eyes: 'lid', lid: 0.45, mouth: 'smirk1', brow: 0.7, look: [0.6, 0.2] }]]) }, camPos);
    if (W(t, 21.55, 22.36)) { BAR.visible = true; BAR.position.copy(BARN.toWorld(BARN.handR)).add(V(0, 0.36, 0)); BAR.rotation.set(Math.PI / 2, 0, 0.25); toCamObj(BAR, 0.12, camPos); }
    if (W(t, 22.36, 22.94)) { BAR.visible = true; const u = (t - 22.36) / 0.58, s0 = V(-3.3, DOCK + 2.3, -0.7), e0 = V(-1.4, 0, 6.6); BAR.position.set(lerp(s0.x, e0.x, u), lerp(s0.y, e0.y, u) + Math.sin(u * Math.PI) * 2.6, lerp(s0.z, e0.z, u)); BAR.rotation.set(u * 11, u * 3, u * 2); }
    if (t > 22.94) CROWD.slice(5, 9).forEach((c, i) => { c.place(-2.2 - i * 0.8, DOCK, -1.6 - (i % 2) * 0.6); c.update(cr({ ...(i % 2 ? P('laughPoint') : P('laugh')), face: 'laugh' }), camPos); }); }
  // ======== L 23.86 - 25.68  underwater: "It dropped straight to the bottom. Plop!" (sand puff) ========
  if (W(t, 22.94, 25.68)) { BAR.visible = true; const u = clamp((t - 23.0) / 2.5, 0, 1); BAR.position.set(-1.4, lerp(-0.1, -6.86, u * u * (3 - 2 * u) * 0.94 + u * 0.06), 6.6); BAR.rotation.set(0.35 * (1 - u) + 1.57 * u, 0.5, 0.2 * (1 - u)); }
  // ======== M1 25.68 - 26.44  "Then Tobias pushed": he digs in at the stern  ·  M2 26.44 - 27.4 it grinds over the edge, down the slip — he leaps aboard ========
  if (W(t, 25.68, 27.86)) { const strain = sstep(25.9, 26.1, t);
    if (t < 26.9) { const z = IRON.position.z - 2.3 - 0.5; TOBIAS.place(-6, DOCK, z); const shake = Math.sin(t * 45) * 2 * strain;
      TOBIAS.update({ e: 1, grip: 'L', armL: [98 + shake, -8], lean: 16 + 10 * strain, bend: 18 + 8 * strain, legOut: 14 * strain, tilt: shake, sweat: t * 3, noIdle: true, noAcc: true, steam: t > 26.1 && t < 26.5 ? 1 : 0, face: strain < 0.5 ? { eyes: 'lid', lid: 0.3, lidTilt: -0.3, mouth: 'flat', brow: -0.9, look: [-0.8, 0] } : { eyes: 'squeeze', mouth: 'teeth', brow: -1.2 }, tint: strain > 0.5 ? ['#e8402a', 0.25 * strain] : undefined }, camPos); }
    else { const j = sstep(26.9, 27.12, t); const seat = inBoat(IRON, 0, -0.78, -1.3); const from = V(-6, DOCK, IRON.position.z - 2.8);
      TOBIAS.place(lerp(from.x, seat.x, j), lerp(from.y, seat.y, j) + Math.sin(j * Math.PI) * 0.8, lerp(from.z, seat.z, j)); TOBIAS.update({ e: 1, ...(j < 1 ? { armL: [150, 20], armR: [150, 20], legOut: 30 } : P('cheer')), hop: 0, noIdle: true, face: j < 1 ? { eyes: 'tiny', mouth: 'scream', brow: 1.4 } : { eyes: 'happy', mouth: 'laugh', brow: 0.8 } }, camPos); if (TOBIAS.shadow) TOBIAS.shadow.visible = false; } }
  // ======== N1 27.86 - 28.44 "And it floated" · N2 28.44 - 30.02 "Higher than Barnaby's" (side by side; jaw drops, hat pops) ========
  if (W(t, 27.86, 44.62)) { BARNB.visible = t > 28.3; const bx = lerp(-1.2, BFLOAT.x, sstep(28.3, 28.6, t)); BARNB.position.set(bx, BFLOAT.y + Math.sin(t * 2.4 + 1) * 0.04, BFLOAT.z); BARNB.rotation.set(0, 0, Math.sin(t * 1.9 + 1) * 0.03); BARNB.updateMatrixWorld(true); }
  if (W(t, 27.86, 30.02)) { putIn(TOBIAS, IRON, 0, -0.78, -1.3); TOBIAS.update({ e: 1, ...(t < 28.44 ? P('cheer') : { armL: [150, 10], armR: [70, -95], tilt: 6 }), hop: t < 28.44 ? P('cheer').hop * 0.4 : 0, noIdle: true, face: t < 28.44 ? { eyes: 'happy', mouth: 'laugh', brow: 0.8 } : { eyes: 'lid', lid: 0.3, mouth: 'grin', brow: 0.7, look: [0.8, 0] } }, camPos); toCam(TOBIAS, 0.25, camPos); if (TOBIAS.shadow) TOBIAS.shadow.visible = false;
    if (t > 28.3) { putIn(BARN, BARNB, 0, -0.62, -0.6); const gasp = t > 28.98, pop = sstep(29.36, 29.5, t); BARN.update({ e: 1, armL: gasp ? [150, 10] : [80, 30], armR: gasp ? [150, 10] : [80, 30], prop: gasp ? null : 'paddle', propHand: 'R', hatOff: 90 * pop, hop: pop > 0 && pop < 1 ? 12 : 0, noIdle: true, face: gasp ? { eyes: 'tiny', mouth: 'scream', brow: 1.6 } : { eyes: 'lid', lid: 0.4, mouth: 'smirk1', brow: 0.3, look: [-0.8, 0] } }, camPos); toCam(BARN, 0.25, camPos); if (BARN.shadow) BARN.shadow.visible = false; }
    CROWD.slice(0, 8).forEach((c, i) => { if (c === FERRYMAN) return; c.place(-9.2 + i * 1.05, DOCK, -0.8 - (i % 2) * 0.7); c.update(cr({ ...P('cheer'), face: 'laugh', hop: (P('cheer').hop || 0) * (0.5 + (i % 3) * 0.2) }), camPos); }); }
  // ======== SCIENCE (x-ray water) 30.02 - 44.62 ========
  if (XRAY(t)) sci(t, camPos);
  // ======== P 44.62 - 46.32  "Barnaby started building in iron": KING OF IRON — and he hammers his thumb ========
  if (W(t, 44.62, 46.32)) { IRONPATCH.visible = true; BARN.o.apron = '#7a4a2a'; BARN.place(Y.x - 0.25, DOCK, Y.z + 2.55); const ouch = t > 45.74, k = swing(t, 4.6);
    BARN.update({ e: 1, ...(ouch ? { armR: [40, -40], armL: [150, -160], hop: Math.abs(Math.sin(t * 14)) * 18, tilt: 10 * Math.sin(t * 20), legOut: 16 } : { armR: [lerp(72, 160, k), lerp(4, 20, k)], armL: [70, -10], lean: lerp(-8, 4, k), bend: lerp(16, -10, k), tilt: lerp(-5, 4, k), squash: lerp(0.06, -0.03, k) }), prop: 'hammer', propHand: 'R', propFront: true, steam: ouch ? 1 : 0, noIdle: true, noAcc: !ouch,
      face: ouch ? { eyes: 'squeeze', mouth: 'scream', brow: 1.3 } : k < 0.3 ? { eyes: 'squeeze', mouth: 'teeth', brow: -0.9 } : { eyes: 'stare', mouth: 'teeth', brow: -0.7, look: [0.6, 0.6] }, tint: ouch ? ['#e8402a', 0.2] : undefined }, camPos);
    HOTBAR.visible = true; HOTBAR.position.copy(Y).add(V(0.45, 1.03, 2.75)); }
  else BARN.o.apron = null;
  // ======== Q 46.32 - 48.06  "Tobias started charging him rent": FORGE FOR RENT — coins, one by one, into Tobias's palm ========
  if (t >= 46.32) { TOBIAS.place(S.x + 1.5, DOCK, S.z + 2.3); BARN.place(S.x + 0.45, DOCK, S.z + 2.2);
    TOBIAS.update({ e: 1, armL: [72, -30], armR: [40, -125], lean: -4, turn: -0.5, noIdle: true, face: faceK(t, [[46.32, { eyes: 'lid', lid: 0.35, mouth: 'smirk1', brow: 0.4, look: [-0.8, 0.2] }], [46.94, { eyes: 'lid', lid: 0.4, mouth: 'grin', brow: 0.6, look: [-0.8, 0.4] }], [47.48, { eyes: 'lid', lidL: 0.05, lidR: 0.9, mouth: 'grin', brow: 0.8, look: [0.3, 0] }]]) }, camPos);
    BARN.update({ e: 1, armR: [66, -36], armL: [40, -60], turn: 0.5, lean: 6, tilt: -6, noIdle: true, face: { eyes: 'lid', lid: 0.55, lidTilt: 0.3, mouth: 'frown', brow: -0.9, look: [0.8, 0.4] } }, camPos);
    const palm = TOBIAS.toWorld(TOBIAS.handL), from = BARN.toWorld(BARN.handR); COINS.forEach((c, i) => { const t0 = 46.6 + i * 0.27; c.visible = t > t0 - 0.05; const u = clamp((t - t0) / 0.22, 0, 1); c.position.copy(from).lerp(palm, u).add(V(0, 0.2 * Math.sin(u * Math.PI) + i * 0.016 * u + 0.02, 0)); c.rotation.set(Math.PI / 2 * (1 - u), 0, 0); toCamObj(c, 0.08, camPos); }); }
}
// ---------------- science: x-ray water around the real boats ----------------
function sci(t, camPos) {
  const F = IRON.position; const inB = () => { putIn(TOBIAS, IRON, 0, -0.78, -1.0); toCam(TOBIAS, 0.25, camPos); putIn(BARN, BARNB, 0, -0.62, -0.6); toCam(BARN, 0.25, camPos); };
  // S1 30.02 - 32.9 "water pushes UP on anything that SHOVES IT ASIDE" — Tobias points down from his boat
  if (t < 32.9) { inB();
    TOBIAS.update({ e: 1, ...keys(t, [[30.02, { armR: [95, -2], armL: [40, -125] }], [30.66, { armR: [20, 10], armL: [20, 10], lean: 10, tilt: 6 }, 0.12], [31.18, { armR: [160, 10], armL: [160, 10], hop: 10 }, 0.1, 'back'], [32.2, { armR: [95, 10], armL: [95, 10], lean: 0 }, 0.12, 'back']]), noIdle: true,
      face: faceK(t, [[30.02, { eyes: 'lid', lid: 0.25, mouth: 'grin', brow: 0.6, look: [0.6, 0] }], [30.66, { eyes: 'wide', mouth: 'o', brow: 1.0, look: [0, 0.8] }], [31.18, { eyes: 'happy', mouth: 'bigsmile', brow: 0.8 }]]) }, camPos);
    BARN.update({ e: 1, armL: [40, -60], armR: [40, -60], noIdle: true, face: { eyes: 'lid', lid: 0.15, mouth: 'line', brow: 0.6, look: [-0.8, 0.5] } }, camPos);
    for (let i = 0; i < 5; i++) { const a = A['up' + i], len = 1.6 * sstep(30.66 + i * 0.06, 31.2 + i * 0.06, t); a.position.set(F.x - 1.2 + i * 0.6, -0.5 - len - 0.62 + 0.15 * Math.abs(i - 2), F.z + 0.3); a.userData.set(len); faceArrow(a, camPos); }
    DISP.visible = t > 32.0; DISP.material.opacity = 0.55 * sstep(32.0, 32.3, t);
    for (let i = 0; i < 4; i++) { const a = A['side' + i], s = i % 2 ? 1 : -1, len = 0.9 * sstep(32.2, 32.5, t); a.position.set(F.x + s * 1.2, -0.2 - Math.floor(i / 2) * 0.3, F.z + 0.4); a.userData.set(len); a.rotation.set(0, Math.atan2(camPos.x - a.position.x, camPos.z - a.position.z), -s * Math.PI / 2); } return; }
  // S2a 32.9 - 34.7 / S2c 36.12 - 37.16  underwater: the bar shoves aside only a TINY bar of water → tiny push, big weight
  if (t < 37.16 && !W(t, 34.7, 36.12)) { BAR.visible = true; const y = t < 34.7 ? lerp(-2.0, -2.6, (t - 32.9) / 1.8) : -2.6 - 3.2 * Math.max(0, t - 36.4) ** 2; BAR.position.set(-1.4, y, 6.6); BAR.rotation.set(0.12, 0.5, 0.05);
    GHOST.visible = t > 33.76; const g = sstep(33.76, 34.1, t); GHOST.position.copy(BAR.position).add(V(0.55 * g, 0.05, -0.1 * g)); GHOST.rotation.copy(BAR.rotation); GHOST.scale.setScalar(t < 34.7 ? 1 + 0.15 * Math.sin(t * 9) : 0.9);
    if (t > 36.12) { A.upS.position.set(-1.4 + 0.36, y - 0.12 - 0.25 * 0.45 - 0.62 * 0.45, 6.75); A.upS.userData.set(0.25 * sstep(36.12, 36.3, t)); A.upS.scale.setScalar(0.45); faceArrow(A.upS, camPos);
      A.wtS.position.set(-1.4 - 0.36, y - 0.05, 6.75); A.wtS.userData.set(1.3 * sstep(36.3, 36.6, t)); A.wtS.scale.setScalar(0.45); faceArrow(A.wtS, camPos, true); } return; }
  // S2b 34.7 - 36.12 Barnaby squints: "only a TINY bit"
  if (t < 36.12) { inB();
    BARN.update({ e: 1, armR: [100, -150], armL: [40, -60], lean: 12, bend: 14, tilt: 10, noIdle: true, face: faceK(t, [[34.7, { eyes: 'lid', lid: 0.72, squint: 0.3, mouth: 'smallO', brow: -0.8, look: [0, 0.6] }], [35.34, { eyes: 'lid', lidL: 0.85, lidR: 0.2, squint: 0.3, mouth: 'line', browL: -1.0, browR: 1.0, look: [0.2, 0.5] }]]) }, camPos);
    TOBIAS.update({ e: 0.6, armL: [40, -125], armR: [70, -95], noIdle: true, face: { eyes: 'lid', lid: 0.35, mouth: 'smirk1', brow: 0.5, look: [0.8, 0] } }, camPos); return; }
  // S3 37.16 - 39.54 "a hollow boat shoves away a whole BATHTUB of water"  ·  S4 39.54 - 42.82 "…pushes back HARDER than the boat weighs"
  if (t < 42.82) { inB();
    DISP.visible = true; DISP.material.opacity = 0.62 + 0.18 * Math.sin(t * 6) * (W(t, 37.46, 39.0) ? 1 : 0.3); DISP.material.emissiveIntensity = W(t, 38.76, 39.2) ? 2.6 : 1.2;
    const tub = sstep(38.9, 39.15, t) * (1 - sstep(39.9, 40.2, t)); TUB.visible = tub > 0.01; TUB.position.set(F.x + 0.2, 2.35 + 0.08 * Math.sin(t * 3), F.z + 0.9); TUB.scale.setScalar(0.62 * tub + 0.001); TUB.rotation.set(0.55, 0.0, 0.05 * Math.sin(t * 2)); { const f = TUB.userData.fill; f.material.emissiveIntensity = 0.8 + 0.2 * Math.sin(t * 7); f.material.color.setHex(0x1a7ae8); f.material.opacity = 0.95; f.scale.y = 1.25; f.position.y = 0.42; }
    TOBIAS.update({ e: 1, ...keys(t, [[37.16, { armR: [95, -2], armL: [40, -125] }], [38.76, { armL: [150, 20], armR: [150, 20], hop: 10 }, 0.12, 'back'], [39.54, { armL: [40, -125], armR: [40, -125], lean: -4 }, 0.15], [41.1, { armR: [100, -150], armL: [100, -150], squash: -0.08, hop: 8 }, 0.12, 'back'], [42.1, { armR: [95, -2], armL: [40, -125], lean: 4 }, 0.15]]), noIdle: true,
      face: faceK(t, [[37.16, { eyes: 'lid', lid: 0.25, mouth: 'grin', brow: 0.5, look: [0.6, 0] }], [38.76, { eyes: 'wide', mouth: 'bigsmile', brow: 1.2, look: [0, -0.9] }], [39.54, { eyes: 'lid', lid: 0.3, mouth: 'smirk1', brow: 0.5 }], [41.1, { eyes: 'lid', lid: 0.4, mouth: 'grin', brow: -0.5, look: [0.4, 0] }]]) }, camPos);
    const wow = t > 38.9 && t < 40.2; BARN.update({ e: 1, armL: wow ? [150, 10] : [40, -60], armR: wow ? [150, 10] : [40, -60], hatOff: t > 38.9 && t < 39.6 ? 60 : 0, noIdle: true, face: wow ? { eyes: 'wide', mouth: 'scream', brow: 1.5, look: [0, -0.8] } : { eyes: 'lid', lid: 0.2, mouth: 'line', brow: 0.7, look: [-0.8, 0.4] } }, camPos);
    if (t > 39.54) { for (let i = 0; i < 3; i++) { const a = A['up' + (i + 1)], len = 2.0 * sstep(40.78 + i * 0.05, 41.36, t) + (t > 41.36 ? 0.1 * Math.sin(t * 10 + i) : 0); a.position.set(F.x - 0.7 + i * 0.7, -0.48 - len - 0.62, F.z + 0.3); a.userData.set(len); faceArrow(a, camPos); }
      A.wt.position.set(F.x + 0.6, 1.05, F.z + 1.0); A.wt.userData.set(1.0 * sstep(41.98, 42.26, t)); faceArrow(A.wt, camPos, true); } return; }
  // S5 42.82 - 44.62 "It's the SHAPE, not the material": same iron — a ball sinks, a bowl floats
  putIn(TOBIAS, IRON, -0.2, -0.78, -0.4); toCam(TOBIAS, 0.25, camPos); const drop = 42.98;
  TOBIAS.update({ e: 1, ...keys(t, [[42.82, { armL: [100, -20], armR: [100, -20], lean: -6 }], [43.0, { armL: [60, 10], armR: [60, 10], lean: -10, tilt: -6 }, 0.1], [43.18, { armL: [95, 0], armR: [40, -125], tilt: -4 }, 0.12, 'back'], [43.94, { armR: [100, -160], armL: [40, -125], tilt: 8 }, 0.12, 'back']]), noIdle: true,
    face: faceK(t, [[42.82, { eyes: 'lid', lid: 0.3, mouth: 'smirk1', brow: 0.5 }], [43.18, { eyes: 'lid', lid: 0.3, mouth: 'grin', brow: 0.8, look: [-0.8, 0.5] }], [43.94, { eyes: 'lid', lidL: 0.05, lidR: 0.9, mouth: 'grin', brow: 0.8 }]]) }, camPos);
  BALL.visible = BOWL.visible = true; const hl = TOBIAS.toWorld(TOBIAS.handL), hr = TOBIAS.toWorld(TOBIAS.handR);
  if (t < drop) { BALL.position.copy(hl); BOWL.position.copy(hr).add(V(0, 0.1, 0)); toCamObj(BALL, 0.1, camPos); toCamObj(BOWL, 0.1, camPos); }
  else { const d = t - drop, x0 = F.x - 1.65; BALL.position.set(x0, Math.max(-6.8, 1.0 - 4 * d * d - (d > 0.3 ? (d - 0.3) * 1.2 : 0)), F.z + 0.7); BOWL.position.set(x0 + 0.1, Math.max(0.05 + Math.sin(d * 7) * 0.05 * Math.exp(-d * 2), 1.0 - 5 * d * d), F.z + 1.5); BOWL.rotation.set(0.1 * Math.sin(d * 5) * Math.exp(-d), 0, 0); }
}
function fx(t) {
  const hamL = () => TOBIAS.toWorld(TOBIAS.propPt(TOBIAS.handL, 0, 115)), hamR = () => TOBIAS.toWorld(TOBIAS.propPt(TOBIAS.handR, 0, 115));
  B.s1.update(t, 0.3, hamL, 0, W(t, 0.3, 1.9)); B.s2.update(t, 0.68, hamL, 0, W(t, 0.68, 1.9)); B.s3.update(t, 1.26, hamL, 0, W(t, 1.26, 1.9));
  B.knock.update(t, 1.98, () => TOBIAS.toWorld(TOBIAS.handL), 0.14, W(t, 1.98, 2.42)); B.dust.update(t, 2.46, V(-6, DOCK + 0.1, -2.4), 0, W(t, 2.46, 3.08));
  B.bubbles.update(t, 3.12, () => ANCHOR.position.clone().add(V(0, 0.4, 0)), 0.3, W(t, 3.12, 3.92));
  B.sawdust.update(t, 6.84, () => SAW.localToWorld(V(-0.55, -0.05, 0)), 0.3, W(t, 6.84, 7.32));
  B.splashS.update(t, 7.64, V(3.4, 0.1, 5.4), 0, W(t, 7.64, 8.08)); B.s4.update(t, 9.5, hamR, 0, W(t, 9.5, 10.4));
  B.bubbles2.update(t, 12.9, () => OLDF.position.clone().add(V(0, 0.2, 0)), 0.35, W(t, 12.9, 13.6));
  B.build.update(t, 58 / 4.2, hamL, 1 / 4.2, W(t, 13.7, 16.2));
  B.tears.update(t, 20.5, () => BARN.headWorld(), 0.5, W(t, 20.5, 21.4));
  B.splash.update(t, 22.94, V(-1.4, 0.05, 6.6), 0, W(t, 22.94, 23.86)); B.bubbles3.update(t, 23.0, () => BAR.position.clone(), 0.3, W(t, 23.86, 25.6)); B.sand.update(t, 25.5, V(-1.4, -6.9, 6.6), 0, W(t, 25.5, 25.68));
  B.dust2.update(t, 26.44, () => IRON.position.clone().add(V(0, -1.0, -2.0)), 0.2, W(t, 26.44, 26.94));
  B.splashBig.update(t, 27.4, () => V(-6, 0.05, 7.6), 0, W(t, 27.4, 28.44)); B.confetti.update(t, 28.5, V(-5, 4.5, 2), 0, W(t, 28.5, 30.02));
  B.bubbles2.update(t, 32.9, () => BAR.position.clone(), 0.4, W(t, 32.9, 34.7) || W(t, 36.12, 37.16));
  B.stream.update(t, 38.9, V(-6, 0.1, 9.0), 0.25, W(t, 38.9, 39.3));
  B.splashS2.update(t, 43.2, () => V(IRON.position.x - 1.65, 0.05, IRON.position.z + 0.7), 0, W(t, 43.2, 44.62));
  B.bonk.update(t, 45.74, () => BARN.toWorld(BARN.handL).add(V(0, 0.12, 0)), 0, W(t, 45.74, 46.32)); B.shine.update(t, 47.3, () => TOBIAS.toWorld(TOBIAS.handL).add(V(0, 0.15, 0)), 0.4, t > 47.3);
}

// =================== CAMERA (cuts on the words, living push-ins, crash zooms) ===================
const CINE = new Cine({ blend: 0.6 });
const shot = (t0, t1, o) => CINE.shot(t0, t1, { cut: true, ease: 'inOut', shake: 0.1, push: 1.18, ...o });
const pov = (t0, t1, from, at, o = {}) => shot(t0, t1, { rig: 'pov', from, at, fov: 40, push: 1.04, drift: [0.012, -0.008], ...o });
const L = (a, b, t0, t1) => (t) => a.clone().lerp(b, sstep(t0, t1, t));
const bH = (dy = -0.3) => () => BARN.headWorld().add(V(0, dy, 0));
function camera() {
  const S = H.smithy.position, Y = H.yard.position;
  shot(0, 1.9, { rig: 'push', at: () => V(-4.55, DOCK + 1.2, -2.55), size: 2.7, az: 42, el: 6, fov: 34, push: 1.12, zoomK: [[1.26, 1.12, 0.08]] });                       // rivets + sparks
  shot(1.9, 2.42, { rig: 'push', at: () => V(-4.6, DOCK + 1.3, -2.65), size: 1.8, az: 30, el: 2, fov: 30, push: 1.08 });                                                // "solid" knock-knock
  shot(2.42, 3.08, { rig: 'push', at: () => V(-5.3, DOCK + 0.8, -2.8), size: 3.8, az: 55, el: -3, fov: 38, push: 1.06 });                                               // "heavy" THUD
  pov(3.08, 3.92, () => V(9.4, -1.7, 11.4), () => ANCHOR.position.clone().add(V(0, 0.2, 0)), { fov: 44 });                                                             // "sinking iron"
  pov(3.92, 5.8, L(V(-6, 26, 62), V(-22, 9.5, 14), 3.92, 5.8), L(V(-20, 4, -8), V(-36, DOCK + 4.4, -12), 3.92, 5.6), { fov: 46 });                                    // Saltmouth
  pov(5.8, 6.84, L(V(7.0, 1.6, 12.0), V(10.5, 1.5, 12.6), 5.8, 6.84), L(V(15.0, 0.5, 6.6), V(18.5, 0.6, 6.6), 5.8, 6.84), { fov: 42 });                           // every boat
  shot(6.84, 7.32, { rig: 'push', at: () => V(19.85, DOCK + 1.05, -4.9), size: 2.3, az: -6, el: 10, fov: 34, push: 1.12 });                                            // wood
  pov(7.32, 8.08, () => V(2.0, 2.4, 9.0), () => V(4.2, 1.6, 4.8), { fov: 42, push: 1.08 });                                                                            // wood floats
  pov(8.08, 9.2, () => V(7.6, DOCK + 1.5, -0.2), () => V(2.6, DOCK + 1.3, -1.3), { fov: 38, push: 1.1 });                                                              // everybody knows that
  shot(9.2, 10.4, { rig: 'push', at: () => V(S.x + 0.15, DOCK + 1.25, S.z + 0.85), size: 2.6, az: 6, el: 4, fov: 34, push: 1.15, zoomK: [[9.94, 1.2, 0.1]] });           // the blacksmith
  shot(10.4, 11.48, { rig: 'push', at: () => V(S.x + 1.8, DOCK + 1.5, S.z + 0.4), size: 2.6, az: -14, el: 3, fov: 34, push: 1.15 });                                   // only knew iron
  pov(11.48, 13.6, () => V(-2.5, 2.0, 15.5), () => V(3.6, 0.9, 9.3), { fov: 44, push: 1.1, zoomK: [[12.76, 1.12, 0.1]] });                                              // the ferry rots
  shot(13.6, 16.28, { rig: 'push', at: (t) => V(-4.9, DOCK + 1.15, lerp(-4.7, -1.6, sstep(13.7, 16.0, t))), size: 3.0, az: 46, el: 8, fov: 36, push: 1.1 });           // hammered together
  pov(16.28, 17.26, L(V(-6, 6.0, 8.2), V(-6, 3.8, 5.8), 16.28, 17.2), L(V(-6, 1.6, -2.8), V(-6, DOCK + 0.95, -2.8), 16.28, 17.2), { fov: 48 });                           // the whole harbour came
  shot(17.26, 17.9, { rig: 'push', at: () => V(-4.4, DOCK + 1.2, -1.4), size: 2.8, az: -8, el: 4, fov: 34, push: 1.12 });                                              // to watch it sink
  shot(17.9, 19.32, { rig: 'push', at: bH(-0.25), size: 2.4, az: -8, el: 2, fov: 34, push: 1.15, zoomK: [[18.58, 1.15, 0.1]] });                                      // his rival Barnaby
  pov(19.32, 20.34, L(V(Y.x - 0.1, DOCK + 1.7, Y.z + 5.6), V(Y.x, DOCK + 2.2, Y.z + 9.2), 19.32, 20.3), L(V(Y.x - 0.15, DOCK + 1.6, Y.z + 2.7), V(Y.x, DOCK + 2.9, Y.z + 0.5), 19.5, 20.3), { fov: 40 });   // wood-boat KING
  shot(20.34, 21.4, { rig: 'push', at: bH(-0.25), size: 1.8, az: -10, el: 0, fov: 32, push: 1.1, zoomK: [[20.88, 1.2, 0.08]] });                                      // laughed so hard
  shot(21.4, 22.36, { rig: 'push', at: () => V(-3.4, DOCK + 1.35, -0.8), size: 2.8, az: -24, el: 4, fov: 34, push: 1.1 });                                             // tosses an iron bar
  pov(22.36, 22.94, () => V(4.4, 2.2, 3.6), () => BAR.position.clone(), { fov: 34 });                                                                                    // it flies
  pov(22.94, 23.86, () => V(-0.2, 0.75, 10.6), () => V(-1.6, 0.9, 5.4), { fov: 42, push: 1.06 });                                                                     // splash — "to prove it"
  pov(23.86, 25.68, () => V(-3.6, -3.0, 10.2), () => BAR.position.clone().add(V(0, -0.2, 0)), { fov: 44 });                                                            // straight to the bottom — PLOP
  shot(25.68, 26.44, { rig: 'push', at: () => V(-6, DOCK + 1.05, -5.75), size: 3.2, az: 88, el: 6, fov: 34, push: 1.12 });                                              // Tobias pushes
  pov(26.44, 27.4, () => V(-2.4, 2.1, 8.0), () => IRON.position.clone().add(V(0, 0.4, -0.4)), { fov: 44 });                              // over the edge, down the slip
  pov(27.4, 27.86, () => V(-2.6, 0.8, 12.6), () => V(-6, 0.9, 7.8), { fov: 44, push: 1.06 });                                                                           // SPLASH
  shot(27.86, 28.44, { rig: 'push', at: () => FLOAT.clone().add(V(0, 0.55, 0)), size: 3.6, az: 22, el: 3, fov: 36, push: 1.1 });                                       // it floated
  shot(28.44, 30.02, { rig: 'push', at: () => V(-4.95, 0.85, 8.7), size: 7.4, az: 0, el: 3, fov: 38, push: 1.08, zoomK: [[29.36, 1.1, 0.1]] });   // higher than Barnaby's
  shot(30.02, 32.9, { rig: 'push', at: () => FLOAT.clone().add(V(0.3, -0.5, 0.3)), size: 5.4, az: 16, el: 8, fov: 38, push: 1.1 });                                    // water pushes up / shoves aside
  pov(32.9, 34.7, () => V(-2.9, -2.0, 9.2), () => V(-1.2, -2.4, 6.6), { fov: 38, push: 1.08 });                                                                         // a bar: a tiny bit of water
  shot(34.7, 36.12, { rig: 'push', at: bH(-0.25), size: 1.8, az: 10, el: 2, fov: 32, push: 1.12 });                                                                      // "tiny"
  pov(36.12, 37.16, () => V(-3.1, -2.2, 9.6), () => V(-1.4, BAR.position.y - 0.35, 6.6), { fov: 46 });                                                                   // tiny push, big weight → sinks
  shot(37.16, 39.54, { rig: 'push', at: () => FLOAT.clone().add(V(0.4, 0.6, 0.3)), size: 6.2, az: 10, el: 6, fov: 38, push: 1.1 });                                    // a whole BATHTUB
  shot(39.54, 42.82, { rig: 'push', at: () => FLOAT.clone().add(V(0.2, -0.6, 0.3)), size: 5.4, az: -12, el: 4, fov: 38, push: 1.15 });                                 // pushes back harder
  shot(42.82, 44.62, { rig: 'push', at: () => FLOAT.clone().add(V(-1.3, -0.1, 0.9)), size: 3.2, az: -32, el: 10, fov: 36, push: 1.12, zoomK: [[43.94, 1.12, 0.1]] });  // shape, not material
  pov(44.62, 46.32, L(V(Y.x - 0.1, DOCK + 1.8, Y.z + 5.4), V(Y.x - 0.2, DOCK + 1.6, Y.z + 6.0), 44.62, 45.3), L(V(Y.x + 0.2, DOCK + 3.9, Y.z - 2.4), V(Y.x - 0.1, DOCK + 1.25, Y.z + 2.6), 44.7, 45.3), { fov: 46, push: 1.16, drift: [0.02, -0.012], zoomK: [[45.74, 1.25, 0.08]] });   // building in iron — thumb!
  shot(46.32, 48.2, { rig: 'push', at: () => V(S.x + 0.97, DOCK + 1.55, S.z + 2.25), size: 3.3, az: 0, el: 4, fov: 36, push: 1.16 });                                  // rent
}

// =================== RENDER ===================
const composer = makeComposer({ sat: 1.3, con: 1.12, bloom: 0.12 });
const SKY = makeSky();
const SEA_COL = new THREE.Color(0x1a7a90), fogSea = new THREE.FogExp2(0x1a7a90, 0.075);
const look = (t, cpos) => { SKY.update(cpos, false, composer.grade); const tg = sun.target.position; const d = V(cpos.x - tg.x, 0, cpos.z - tg.z).normalize().applyAxisAngle(V(0, 1, 0), 0.75); sun.position.copy(tg).addScaledVector(d, 45).add(V(0, 60, 0));
  H.water.material.opacity = XRAY(t) && cpos.y > 0 ? 0.4 : 0.86;
  if (cpos.y < 0) { scene.fog = fogSea; scene.background = SEA_COL; composer.grade.uniforms.uTint.value.set(0.82, 1.0, 1.12); } };
const camOf = dynamicCam(CINE);
makeRenderer({ CINE, camOf, setup, fx, look, composer, DURATION, minY: -20, impacts: [0.3, 0.68, 1.26, 2.46, 9.5, 22.94, 25.5, 27.4, 45.74] });
window.__d = () => ({ TOBIAS, BARN, cam, scene, CINE, IRON });
window.__camAt = (f) => { const t = f / 30, S = CINE.shots; let i = 0; while (i < S.length - 1 && t >= S[i + 1].t0) i++; return { ...camOf(i, t), shot: i }; };
(async () => {
  await loadModels(['boulder_01', 'rock_moss_set_01', 'wooden_crate_01']);
  await sky('kloofendal_48d_partly_cloudy_puresky', { env: 0.8 });
  build(); camera(); await ready(); window.ready = true;
})();
