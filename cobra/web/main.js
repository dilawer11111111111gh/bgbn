// THE COBRA EFFECT (39 s). Every sentence is ONE travelling camera move through its beats (face -> object -> action -> result),
// cut only when the place changes (soft dissolves). Characters act exactly what the narrator says; heads pop on the beats;
// mouths shut except the two quoted lines (lip-sync). Painted look + depth of field.
import * as THREE from 'three';
import { R, scene, cam, sun, hemi, V, std, mesh, sky, ready, makeComposer, PAINT } from '../../web/realkit.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { Flat2D, FACES } from '../../web/flat2d.js';
import { POSE } from '../../web/roles.js';
import { sstep, clamp, lerp } from '../../web/motion.js';
import { installActing, keys, faceK, makeSky, makeRenderer, makeLip, EZ } from '../../web/studio.js';
import { WORDS } from './words.js';
import { ENERGY, ONSET } from './energy.js';
import { buildWorld, HX, canvasTex } from './world.js';
import { Cobra, makeSnakeCrowd } from './snake.js';
import { GOVERNOR_O, MAN_O, CLERK_O, TOWN_O, HUNTER_O } from './cast.js';
import { loadBaked, setBakeGain } from './baked.js';
export const DURATION = 39.1;
PAINT.on = true;
const W = (t, a, b) => t >= a && t < b;
const P = (k) => (typeof POSE[k] === 'function' ? POSE[k](Flat2D.T || 0) : POSE[k]);
const LIP = makeLip(ENERGY); const lip = (t, f) => ({ ...f, mouth: LIP(t), lip: true });
const bounce = (t, t0, k = 9, d = 3) => (t > t0 ? Math.exp(-(t - t0) * d) * Math.sin((t - t0) * k) : 0);
const RIDES = [0, 10.84, 14.28, 17.72, 20.44, 25.10, 28.90];   // a new place -> soft dissolve; everything inside a ride is one camera

// =================== CAST ===================
installActing();
const K = { scene, res: 2.4, wide: true, headroom: 420 }, K2 = { scene, res: 1.6, wide: true, headroom: 420 };
const GOV = new Flat2D({ ...K, ...GOVERNOR_O }), MAN = new Flat2D({ ...K, ...MAN_O }), CLERK = new Flat2D({ ...K2, ...CLERK_O }), HUNT = new Flat2D({ ...K2, ...HUNTER_O });
const TOWN = [0, 1, 2, 3, 4, 5].map((k) => new Flat2D({ ...(k < 2 ? K : K2), ...TOWN_O(k) })), NEIGH = new Flat2D({ ...K2, ...TOWN_O(4), seed: 91 });
const PEOPLE = [GOV, MAN, CLERK, HUNT, NEIGH, ...TOWN];
GOV.o.tag = 'GOV'; MAN.o.tag = 'MAN';
const hideP = (c) => { c.mesh.visible = false; c.mesh.rotation.z = 0; c.mesh.scale.set(1, 1, 1); if (c.shadow) c.shadow.visible = false; };
const CLOSED = { bigsmile: 'smile', laugh: 'smile', grin: 'smirk1', teeth: 'flat', scream: 'o', talk: 'line', yawn: 'line', psycho: 'smirk1' };
const shut = (f, open) => { if (!f || open) return f; const o = typeof f === 'string' ? { ...(FACES[f] || FACES.neutral) } : { ...f }; if (!o.lip && CLOSED[o.mouth]) o.mouth = CLOSED[o.mouth]; return o; };
// head POPS on the beats: a springy tilt + nod + squash (the head is alive with the expression, the body stays put)
const pop = (t, list) => { let tilt = 0, headY = 0, squash = 0; for (const [t0, dir = 1, k = 1] of list) { const u = t - t0; if (u < 0 || u > 0.8) continue; const s = Math.exp(-u * 6) * Math.sin(u * 16 + 0.4) * k; tilt += dir * 10 * s; headY -= 9 * s; squash += 0.06 * s; } return { tilt, headY, squash }; };
// the voice nods the head of whoever the narrator talks about (small, up/down only)
const WT = WORDS.map((w) => w[1]), ONS = new Set(ONSET.map((o) => o.toFixed(2)));
function nod(t) { let k = 0; while (k < WT.length - 1 && t >= WT[k + 1]) k++; const s0 = WT[k], d = clamp((k + 1 < WT.length ? WT[k + 1] : s0 + 0.4) - s0, 0.14, 0.6), u = clamp((t - s0) / d, 0, 1);
  const e = ENERGY[Math.min(ENERGY.length - 1, Math.round(t * 30))] || 0; return (ONS.has(s0.toFixed(2)) ? 9 : 4) * Math.sin(Math.PI * Math.min(1, u * 1.3)) * clamp(e * 2.6, 0, 1); }
let FOCUS = null;
const act = (C, pose, camPos, pops = []) => { const T = Flat2D.T || 0, sd = (C.o.seed || 1) * 1.37, br = Math.sin(T * 2.0 + sd); const pp = pop(T, pops);
  const arm = (a) => (a ? [a[0] + 2.0 * br, a[1]] : a);
  C.update({ e: 1, noIdle: true, noAcc: true, ...pose, st: (pose.st ?? 0) + 0.012 * br, bob: (pose.bob || 0) + 2.2 * br, armL: arm(pose.armL), armR: arm(pose.armR),
    tilt: (pose.tilt || 0) + pp.tilt, headY: (pose.headY || 0) + pp.headY + (C === FOCUS ? nod(T) * 0.5 : 0), squash: (pose.squash || 0) + pp.squash, face: shut(pose.face, pose.open) }, camPos); };
const hand = (C, side = 'R') => () => C.toWorld(side === 'R' ? C.handR : C.handL);
const head = (C, dy = -0.3) => () => C.headWorld().add(V(0, dy, 0));

// =================== WORLD + SNAKES ===================
let Wd, CROWD, SKY; const SN = {};
const IDEA = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(256, 256, (g, w, h) => { g.translate(w / 2, h / 2); g.fillStyle = '#ffe14a'; g.strokeStyle = '#2a1810'; g.lineWidth = 8; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 50 : 110; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); }), transparent: true, depthWrite: false, toneMapped: false }));
const SPARK = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(128, 128, (g, w, h) => { g.translate(64, 64); g.fillStyle = '#fff6c0'; for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(0, -60); g.lineTo(8, 0); g.lineTo(0, 60); g.lineTo(-8, 0); g.closePath(); g.fill(); } }), transparent: true, depthWrite: false, toneMapped: false }));
let CHAIR;
function build() {
  Wd = buildWorld(); CROWD = makeSnakeCrowd(scene, 520); SKY = makeSky();
  const mk = (k, o) => (SN[k] = new Cobra({ scene, ...o }));
  mk('basket', { col: 0, size: 1.15, seed: 1 }); mk('dead', { col: 1, size: 1.0, seed: 2 }); mk('pot', { col: 2, size: 0.8, seed: 3 }); mk('hunt', { col: 0, size: 0.9, seed: 4 }); mk('baby', { col: 0, size: 0.34, seed: 5 });
  mk('lid', { col: 1, size: 0.6, seed: 6 }); mk('shoe', { col: 3, size: 0.42, seed: 7 }); mk('offer', { col: 2, size: 0.85, seed: 8 }); mk('rail', { col: 0, size: 0.8, seed: 9 }); mk('prof', { col: 2, size: 0.95, seed: 10 });
  for (let i = 0; i < 4; i++) mk('q' + i, { col: i % 4, size: 0.9, seed: 20 + i });
  scene.add(IDEA, SPARK); IDEA.visible = SPARK.visible = false;
  CHAIR = new THREE.Group(); { const wd = std(0x6a4022, { r: 0.7 }); CHAIR.add(mesh(new THREE.BoxGeometry(0.5, 0.06, 0.45), wd, 0, 0.45, 0)); for (const [x, z] of [[-0.21, -0.18], [0.21, -0.18], [-0.21, 0.18], [0.21, 0.18]]) CHAIR.add(mesh(new THREE.BoxGeometry(0.05, 0.45, 0.05), wd, x, 0.22, z)); CHAIR.add(mesh(new THREE.BoxGeometry(0.5, 0.5, 0.05), wd, 0, 0.72, -0.2)); } CHAIR.position.set(0.45, 3.07, -8.45); scene.add(CHAIR); CHAIR.visible = false;
  Wd.billH.rotation.x = Math.PI / 2; Wd.billH.position.set(0.6, 0.03, -7.85);
}
const QUEUE = [[0.15, -4.05], [0.4, -3.15], [0.05, -2.25], [0.45, -1.35], [0.1, -0.45], [0.35, 0.45], [0.0, 1.35]];
const coinPos = (t) => { const a = V(0.75, 4.35, -8.3), b = V(1.95, 1.55, -2.85), u = clamp((t - 4.42) / 0.76, 0, 1); return a.clone().lerp(b, u).add(V(0, Math.sin(Math.PI * u) * 1.6, 0)); };

// =================== SETUP per frame ===================
function setup(t, camPos) {
  Flat2D.T = t; Flat2D.E = 0; Flat2D.ON = 0; FOCUS = null; for (const c of PEOPLE) hideP(c); for (const k in SN) SN[k].hide(); IDEA.visible = SPARK.visible = false; CHAIR.visible = false;
  Wd.coin.position.y = -9; Wd.coins.forEach((c) => (c.position.y = -9)); Wd.sackDrop.visible = false; Wd.book.visible = false; Wd.stamp.visible = false;
  const inHouse = W(t, 10.84, 14.28) || W(t, 25.10, 28.90); Wd.houseLight.visible = inHouse;
  const list = [];   // the snake crowd for this frame
  // ---- the poster: unrolls on "made a deal", stamped CANCELLED, torn in half on "reward" ----
  { const un = sstep(2.5, 2.95, t); Wd.posterHalves.forEach((h, k) => { const tear = t >= 24.58 ? t - 24.58 : 0; h.scale.y = Math.max(0.02, un); h.rotation.z = (k ? -1 : 1) * Math.min(0.9, tear * 2.2); h.position.y = -tear * tear * 4.5; h.position.x = (k - 0.5) * 1.2 + (k ? 1 : -1) * tear * 0.6; h.visible = tear < 1.2; });
    Wd.stamp.visible = W(t, 24.08, 24.58); { const s = 1 + 0.6 * Math.exp(-(t - 24.08) * 14); Wd.stamp.scale.setScalar(s); } }
  // ---- the bills unroll from the balcony to the street (20.6 - 21.8) ----
  { const v = sstep(20.62, 21.25, t) * (t < 25.1 ? 1 : 0), h = sstep(21.2, 21.85, t) * (t < 25.1 ? 1 : 0); Wd.billV.visible = v > 0.01; Wd.billV.position.set(0.6, 3.62, -7.9); Wd.billV.scale.y = 3.6 * v; Wd.billH.visible = h > 0.01; Wd.billH.scale.y = 6.5 * h; }
  // ---- doors: all swing open on "They opened the doors" ----
  Wd.doors.forEach((d, i) => { const o = sstep(28.95 + (i % 5) * 0.04, 29.3 + (i % 5) * 0.04, t) * (t >= 28.9 ? 1 : 0); d.leaves.forEach((L, k) => (L.rotation.y = (k ? -1 : 1) * d.face * o * 1.9)); });
  // ---- the calendar pages fly off one by one ("Every week") ----
  Wd.calPages.forEach((pg, i) => { const k = W(t, 14.28, 25.1) ? clamp((t - 14.32 - i * 0.16) / 0.3, 0, 1) : t >= 25.1 && i < 4 ? 1 : 0; const a = k * Math.PI * 0.95; pg.position.set(0, 1.55 + 0.43 - 0.43 * Math.cos(a), 0.06 + (4 - i) * 0.004 + 0.43 * Math.sin(a)); pg.rotation.x = -a; pg.visible = k < 0.98 || i === 4; });

  // ======== RIDE A (0 - 10.84): the square ========
  if (t < 10.84) {
    // "A city had too many cobras": snakes everywhere; one rises out of the basket, a man leaps onto a barrel
    if (t < 5.66) { const n = t < 1.94 ? 64 : Math.max(0, Math.round(64 * (1 - sstep(3.2, 5.6, t)))); for (let i = 0; i < n; i++) { const a = i * 2.39, r = 1.6 + (i % 11) * 1.05; if (Math.hypot(Math.cos(a) * r + 0.9, 1.5 + Math.sin(a) * r * 0.8 - 0.8) < 1.0) continue; list.push({ x: Math.cos(a) * r, y: 0, z: 1.5 + Math.sin(a) * r * 0.8, s: 1.0, kind: i % 3 ? 'up' : 'sl', c: i % 4, ph: i * 0.31, dir: [Math.cos(a + 1.6), Math.sin(a + 1.6)] }); } }
    { const r = sstep(1.0, 1.45, t); SN.basket.place(-0.9, 0.15, 0.8).update({ rise: 0.2 + 0.8 * EZ.back(r), hood: sstep(1.25, 1.6, t), sway: 0.25 * Math.sin(t * 2.2), look: [0.6, 0.2], eyes: 'round', mouth: 'grin', scale: 1 }, camPos, t); }
    { const C = TOWN[1], jump = sstep(1.12, 1.38, t); C.place(-2.0 - 0.3 * jump, 0.85 * EZ.back(jump), 1.55 - 0.3 * jump);
      act(C, { ...(jump > 0.1 ? { armL: [160, -20], armR: [150, 25], legL: [-70, 90], legR: [-40, 100], st: 0.08 } : { armL: [20, 10], armR: [20, 10] }), hop: 30 * Math.sin(Math.PI * jump),
        face: t > 1.05 ? { eyes: 'tiny', mouth: 'scream', brow: 1.7 } : { eyes: 'dot', mouth: 'line', brow: 0.2 } }, camPos, [[1.08, 1, 1.4], [1.45, -1, 1]]); }
    // "So the governor made a deal": on his balcony, chin up, twirling the moustache; flicks a gold coin on "gold coin"
    { const C = GOV; C.place(0.45, 3.07, -8.55); FOCUS = W(t, 1.94, 5.66) ? GOV : null;
      act(C, { ...keys(t, [[0, { armL: [40, -125], armR: [40, -125] }], [2.0, { armL: [40, -125], armR: [38, 128], tilt: -6 }, 0.18, 'back'], [2.5, { armL: [120, -10], armR: [120, 10], st: 0.06 }, 0.15, 'back'],
          [3.0, { armL: [40, -125], armR: [95, -10] }, 0.2], [4.3, { armL: [40, -125], armR: [125, -60] }, 0.12, 'back'], [4.5, { armL: [40, -125], armR: [150, 10] }, 0.1, 'back'], [5.0, { armL: [40, -125], armR: [40, -125] }, 0.3]]),
        face: faceK(t, [[0, { eyes: 'lid', lid: 0.45, mouth: 'smirk1', brow: 0.4, look: [0.3, 0.5] }], [2.0, { eyes: 'lid', lid: 0.55, lidTilt: -0.3, mouth: 'psycho', brow: -0.6, look: [0.5, 0.6] }], [3.2, { eyes: 'lid', lid: 0.4, mouth: 'smirk1', brow: 0.6, look: [0.6, 0.8] }], [4.4, { eyes: 'happy', mouth: 'grin', brow: 0.8 }]]) },
        camPos, [[1.96, 1, 1.2], [2.5, -1, 1], [3.22, 1, 0.8], [4.46, -1, 1.1]]); if (C.shadow) C.shadow.visible = false; }
    // the poster text is big enough to read; "Bring him a dead cobra": a townsman holds one up by the tail, then catches the coin and bites it
    if (W(t, 2.9, 7.6)) { const C = TOWN[0]; C.place(1.6, 0, -3.0); const got = t > 5.18;
      act(C, { ...keys(t, [[2.9, { armL: [20, 10], armR: [160, 10] }], [5.1, { armL: [20, 10], armR: [160, 10] }], [5.2, { armL: [95, -30], armR: [160, 10], st: 0.05 }, 0.1, 'back'], [5.45, { armL: [40, -150], armR: [160, 10] }, 0.15, 'back']]),
        face: faceK(t, [[2.9, { eyes: 'happy', mouth: 'grin', brow: 0.6 }], [4.5, { eyes: 'wide', mouth: 'o', brow: 1.2, look: [0.2, -0.9] }], [5.2, { eyes: 'happy', mouth: 'bigsmile', brow: 0.8 }], [5.45, { eyes: 'squeeze', mouth: 'teeth', brow: 0.8 }]]) }, camPos, [[3.3, 1, 1], [5.2, -1, 1.3], [5.45, 1, 0.8]]);
      SN.dead.place(...hand(C, 'R')().toArray()).update({ hang: true, sway: 0.25 * Math.sin(t * 3) }, camPos, t);
      if (W(t, 4.42, 5.2)) { Wd.coin.position.copy(coinPos(t)); Wd.coin.rotation.set(t * 18, 0, t * 9); } else if (W(t, 5.2, 5.66)) { Wd.coin.position.copy(hand(C, 'L')().add(V(0, 0.06, 0.05))); }
      if (W(t, 5.18, 5.5)) { SPARK.visible = true; SPARK.position.copy(hand(C, 'L')()).add(V(0, 0.1, 0.1)); const s = 0.6 * Math.sin(Math.PI * (t - 5.18) / 0.32); SPARK.scale.set(s, s, 1); SPARK.material.rotation = t * 4; } }
    // "It worked": the queue at the clerk's table, every man with a dead cobra; coins handed out
    if (W(t, 5.4, 10.84)) { const C = CLERK; C.place(-0.3, 0, -5.75); act(C, { armL: [70, -60], armR: [80 + 20 * Math.sin(t * 7), -20], face: { eyes: 'lid', lid: 0.3, mouth: 'smile', brow: 0.4, look: [0.3, 0.2] } }, camPos);
      [2, 3, 4, 5].forEach((k, j) => { const C2 = TOWN[k], q = QUEUE[j]; C2.place(q[0], 0, q[1]); act(C2, { armL: [20, 10], armR: [150, 10], face: { eyes: j % 2 ? 'happy' : 'dot', mouth: 'smile', brow: 0.5 } }, camPos);
        SN['q' + j].place(...hand(C2, 'R')().toArray()).update({ hang: true, sway: 0.2 * Math.sin(t * 2 + j) }, camPos, t); }); }
    // "Cobras started disappearing": the last one peeks out of a pot, sees the queue, ducks and pulls the lid shut
    { const peek = sstep(6.45, 6.75, t) * (1 - sstep(7.05, 7.25, t)); Wd.potLid.position.set(0, 0.71 + 0.35 * sstep(6.4, 6.6, t) * (1 - sstep(7.2, 7.35, t)), 0); Wd.potLid.rotation.z = 0.5 * sstep(6.4, 6.6, t) * (1 - sstep(7.2, 7.35, t));
      if (peek > 0.02) SN.pot.place(3.6, 0.2 + 0.42 * peek, -1.6).update({ rise: 0.6, hood: 0.3, eyes: t > 6.8 ? 'tiny' : 'round', look: [-0.9, 0.1], mouth: t > 6.8 ? 'o' : 'smile', tongue: 0 }, camPos, t); }
    // "Then one man had an idea. Why hunt cobras, when you can grow them?"
    if (W(t, 5.4, 10.84)) { const C = MAN, q = QUEUE[4]; C.place(q[0], 0, q[1]); FOCUS = t > 7.6 ? MAN : FOCUS;
      act(C, { ...keys(t, [[5.4, { armL: [20, 10], armR: [20, 10] }], [8.5, { armL: [40, -125], armR: [38, 128] }, 0.2, 'back'], [9.04, { armL: [60, -110], armR: [60, -110], st: 0.05 }, 0.15, 'back'],
          [9.98, { armL: [40, -125], armR: [82, -8] }, 0.2, 'back']]),
        face: faceK(t, [[5.4, { eyes: 'dot', mouth: 'line', brow: 0.2, look: [0.4, 0] }], [7.7, { eyes: 'lid', lid: 0.55, squint: 0.3, mouth: 'line', brow: -0.5, look: [0.6, 0] }], [8.5, { eyes: 'wide', mouth: 'smallO', brow: 1.3 }],
          [8.8, { eyes: 'lid', lid: 0.5, lidTilt: -0.35, mouth: 'psycho', brow: -0.9, look: [0.5, 0.2] }], [9.1, { eyes: 'lid', lid: 0.4, mouth: 'smirk1', brow: 0.9, look: [1, 0] }], [10.0, { eyes: 'lid', lid: 0.45, lidTilt: -0.3, mouth: 'psycho', brow: -0.7, look: [0.3, 0.7] }]]) },
        camPos, [[7.75, 1, 0.8], [8.54, -1, 1.6], [9.3, 1, 0.8], [10.3, -1, 1.2]]);
      if (W(t, 8.5, 9.0)) { IDEA.visible = true; IDEA.position.copy(head(C, 0.55)()); const s = 0.45 * EZ.back(clamp((t - 8.5) / 0.2, 0, 1)) * (1 - sstep(8.85, 9.0, t)); IDEA.scale.set(s, s, 1); IDEA.material.rotation = t * 2; }
      if (t > 9.9) { const hp = hand(C, 'R')(); SN.baby.place(hp.x, hp.y - 0.06, hp.z + 0.03).update({ egg: clamp((t - 10.0) / 0.55, 0, 1), rise: 0.8, hood: 0.6, eyes: 'big', mouth: 'grin', look: [0, -0.3] }, camPos, t); } }
    if (W(t, 8.9, 10.2)) { const u = sstep(9.04, 10.0, t), C = HUNT; C.place(3.6 + 2.6 * u, 0, 0.9); act(C, { ...P('run'), walk: t * 14, amp: 34, armR: [150 + 20 * Math.sin(t * 14), 20], prop: 'stick', propHand: 'R', face: { eyes: 'lid', lid: 0.3, mouth: 'teeth', brow: -1.2, look: [1, 0.3] } }, camPos);
      SN.hunt.place(4.8 + 2.6 * u, 0, 0.95).update({ slither: t * 10, eyes: 'tiny', mouth: 'o', look: [1, 0] }, camPos, t); }
  }

  // ======== RIDE B (10.84 - 14.28): his house, filling up with snakes ========
  if (W(t, 10.84, 14.28)) { const C = MAN; FOCUS = MAN;
    const crate = V(HX + 0.3, 0, -1.2); Wd.crateLid.rotation.x = -1.9 * sstep(10.9, 11.15, t);
    for (let i = 0; i < 44; i++) { const t0 = 11.0 + i * 0.03, u = t - t0; if (u < 0) continue; const a = i * 2.39 + 0.5, d = Math.min(3.4, 0.5 + u * 1.6); list.push({ x: crate.x + Math.cos(a) * d, y: 0, z: crate.z + Math.sin(a) * d * 0.9, s: 0.55, kind: d < 3.39 ? 'sl' : 'up', c: i % 4, ph: i * 0.37, dir: [Math.cos(a), Math.sin(a)] }); }
    for (let i = 0; i < 9; i++) list.push({ x: HX - 3.0 + i * 0.22, y: 0, z: -3.0 - (i % 2) * 0.25, s: 0.3, kind: 'up', c: (i + 1) % 4, ph: i * 0.5 });   // under the bed
    if (t < 12.86) { C.place(HX + 1.15, 0, -0.9); act(C, { ...keys(t, [[10.84, { armL: [100, -30], armR: [100, -30], lean: 14 }], [11.1, { armL: [150, 10], armR: [150, 10], lean: -4, st: 0.06 }, 0.15, 'back'], [11.7, { armL: [120, -40], armR: [40, -125] }, 0.25]]),
        face: faceK(t, [[10.84, { eyes: 'lid', lid: 0.4, mouth: 'smirk1', brow: 0.5 }], [11.15, { eyes: 'happy', mouth: 'bigsmile', brow: 0.9 }]]) }, camPos, [[11.12, 1, 1.3], [11.64, -1, 0.8]]); }
    else if (t < 13.44) { C.place(HX + 2.0, 0, -3.0); act(C, { armL: [70, -40], armR: [100 + 15 * Math.sin(t * 6), -60], prop: 'stick', propHand: 'R', face: { eyes: 'closed', mouth: 'smile', brow: 0.4 } }, camPos, [[12.9, 1, 0.8]]);
      SN.lid.place(HX + 2.2, 0.98, -3.85).update({ rise: 0.55, hood: 0.4, lid: true, eyes: 'happy', mouth: 'smile' }, camPos, t);
      list.push({ x: HX + 3.0, y: 0.96, z: -3.85, s: 0.42, kind: 'up', c: 2, ph: 1.3 }); }
    else { C.place(HX - 2.15, 0, 2.55); act(C, { ...keys(t, [[13.44, { armL: [20, 10], armR: [20, 10], legR: [-40, 30], legL: [0, 0] }], [13.75, { armL: [40, -125], armR: [60, 20], lean: 22, legR: [0, 0], legL: [0, 0] }, 0.2]]),
        face: faceK(t, [[13.44, { eyes: 'dot', mouth: 'line', brow: 0.3, look: [-0.5, 0.8] }], [13.7, { eyes: 'happy', mouth: 'smile', brow: 0.6, look: [-0.5, 0.9] }]]) }, camPos, [[13.7, -1, 1]]);
      const up = sstep(13.6, 13.78, t); SN.shoe.place(HX - 3.3, 0.2 + 0.1 * up, 3.15).update({ rise: 0.3 + 0.5 * up, hood: 0.6 * up, eyes: 'round', mouth: 'grin', look: [0.6, -0.2] }, camPos, t); } }

  // ======== RIDE C (14.28 - 25.10): pay day, the snake farms, the bill, CANCELLED ========
  if (W(t, 14.28, 25.10)) {
    if (t < 17.72) { const C = CLERK; C.place(-0.3, 0, -5.75); act(C, { ...keys(t, [[14.28, { armL: [70, -60], armR: [70, -60] }], [15.55, { armL: [100, -10], armR: [100, -10] }, 0.15], [16.3, { armL: [70, -60], armR: [70, -60] }, 0.2]]), face: t > 15.3 ? { eyes: 'wide', mouth: 'o', brow: 1.2, look: [0.3, 0.3] } : { eyes: 'lid', lid: 0.3, mouth: 'smile', brow: 0.4 } }, camPos, [[15.28, 1, 1]]);
      const M = MAN, q = QUEUE[0]; M.place(q[0] + 0.25, 0, q[1] + 0.25); FOCUS = MAN; const swing = sstep(14.96, 15.22, t);
      act(M, { ...keys(t, [[14.28, { armL: [20, 10], armR: [40, 20] }], [14.96, { armL: [20, 10], armR: [60, 30], lean: -8 }, 0.15], [15.2, { armL: [20, 10], armR: [130, -10], lean: 10 }, 0.1, 'back'], [15.55, { armL: [75, -40], armR: [75, -40] }, 0.2]]),
        face: faceK(t, [[14.28, { eyes: 'lid', lid: 0.4, mouth: 'smirk1', brow: 0.6 }], [15.6, { eyes: 'happy', mouth: 'grin', brow: 0.9 }]]) }, camPos, [[15.22, 1, 1], [15.7, -1, 0.8], [16.1, 1, 0.7]]);
      if (t > 14.96) { Wd.sackDrop.visible = true; const hp = hand(M, 'R')(), tb = V(0.45, 0.99, -4.85); Wd.sackDrop.position.copy(t < 15.22 ? hp.clone().add(V(0, -0.5, 0)).lerp(tb, swing) : tb); Wd.sackDrop.scale.set(1 + 0.15 * bounce(t, 15.22, 20, 6), 1 - 0.15 * bounce(t, 15.22, 20, 6), 1); }
      Wd.coins.forEach((c, i) => { const t0 = 15.6 + i * 0.05, u = clamp((t - t0) / 0.35, 0, 1); if (t < t0) return; const a = V(-0.2, 1.05, -4.95), b = hand(M, 'L')().lerp(hand(M, 'R')(), 0.5).add(V(0, 0.03 + i * 0.012, 0)); c.position.copy(a.lerp(b, u).add(V(0, Math.sin(Math.PI * u) * 0.5, 0))); c.rotation.set(t * 12 + i, 0, t * 7); });
      if (t > 16.4) for (let j = 0; j < 6; j++) { const C2 = TOWN[j], q2 = QUEUE[j + 1]; C2.place(q2[0], 0, q2[1]); const wink = W(t, 16.85 + j * 0.13, 17.25 + j * 0.13);
        act(C2, { armL: [20, 10], armR: [70, 40], prop: 'sack', propHand: 'R', face: wink ? { eyes: 'lid', lidL: 0.05, lidR: 0.95, mouth: 'grin', brow: 0.9 } : { eyes: 'lid', lid: 0.35, mouth: 'smirk1', brow: 0.5, look: [0.6, 0] } }, camPos, [[16.85 + j * 0.13, j % 2 ? 1 : -1, 1]]); } }
    // "Soon, half the city was running snake farms": every backyard full of baskets of snakes, snakes on the roofs
    if (W(t, 17.4, 20.9)) { Wd.backyards.forEach((p, i) => { list.push({ x: p.x - 0.14, y: 0.3, z: p.z, s: 0.85, kind: 'up', c: i % 4, ph: i * 0.7 }); list.push({ x: p.x + 0.16, y: 0.3, z: p.z + 0.05, s: 0.8, kind: 'up', c: (i + 2) % 4, ph: i * 0.3 + 1 }); });
      for (let i = 0; i < 40; i++) list.push({ x: -21 + i * 1.07, y: 0, z: 22.2 + (i % 4) * 1.3, s: 0.8, kind: 'sl', c: i % 4, ph: i * 0.4, dir: [1, 0] });
      for (const [x, y, z] of [[-16.5, 10.6, 16], [-7.8, 8.0, 16], [1, 10.7, 16], [9.6, 8.0, 16], [18.2, 10.7, 16], [-12, 9.6, 15], [5, 9.6, 15.5]]) list.push({ x, y, z, s: 0.8, kind: 'up', c: Math.abs(x) % 4 | 0, ph: x }); }
    // "The governor looked at the bills" -> "Why are we paying MORE every month?" -> "So he cancelled the reward."
    if (t >= 19.9) { const C = GOV; C.place(0.45, 3.07, -8.55); FOCUS = GOV; const yell = W(t, 21.84, 23.8);
      act(C, { ...keys(t, [[19.9, { armL: [70, -40], armR: [80, -20] }], [20.6, { armL: [70, -40], armR: [100, 10] }, 0.2], [21.84, { armL: [150, -20], armR: [150, 20], st: 0.1 }, 0.15, 'back'], [22.45, { armL: [80, -10], armR: [80, 10], st: -0.06 }, 0.08], [22.6, { armL: [150, -20], armR: [150, 20], st: 0.08 }, 0.15, 'back'],
          [23.8, { armL: [40, -125], armR: [110, -30] }, 0.2], [24.08, { armL: [40, -125], armR: [70, -100], st: -0.04 }, 0.08, 'back'], [24.45, { armL: [100, 20], armR: [100, -20], lean: 14 }, 0.12], [24.62, { armL: [150, 40], armR: [150, -40], lean: -6, st: 0.06 }, 0.1, 'back']]),
        tint: ['#e8402a', 0.35 * sstep(21.8, 22.6, t) * (t < 25 ? 1 : 0)], steam: W(t, 22.5, 24.0) ? 1 : 0, sweat: W(t, 20.8, 21.9) ? t * 3 : 0, open: yell,
        face: yell ? lip(t, { eyes: 'tiny', brow: -1.6 }) : faceK(t, [[19.9, { eyes: 'dot', mouth: 'line', brow: 0.3, look: [0.4, 0.9] }], [20.78, { eyes: 'wide', mouth: 'o', brow: 1.6, look: [0.2, 1] }], [23.8, { eyes: 'lid', lid: 0.45, lidTilt: -0.4, mouth: 'flat', brow: -1.3, look: [0.4, 0.8] }], [24.6, { eyes: 'lid', lid: 0.2, mouth: 'smirk1', brow: -0.8, look: [0.3, 0.6] }]]) },
        camPos, [[20.78, 1, 1.4], [21.34, -1, 1], [22.5, 1, 1.8], [23.24, -1, 1], [24.1, 1, 1.2], [24.62, -1, 1.2]]); if (C.shadow) C.shadow.visible = false; } }

  // ======== RIDE D (25.10 - 28.90): a house full of worthless snakes; through the window — the neighbour shrugs too ========
  if (W(t, 25.10, 28.90)) { const C = MAN; FOCUS = MAN;
    for (let i = 0; i < 70; i++) { const a = i * 2.39, r = 0.9 + (i % 9) * 0.38; const x = HX + 0.2 + Math.cos(a) * r * 1.2, z = -0.4 + Math.sin(a) * r; if (Math.abs(x - (HX + 3.3)) < 0.8 && Math.abs(z - 0.3) < 0.8) continue; list.push({ x, y: 0, z, s: 0.5 + (i % 3) * 0.1, kind: i % 4 ? 'up' : 'sl', c: i % 4, ph: i * 0.37, dir: [1, 0] }); }
    for (let i = 0; i < 6; i++) list.push({ x: HX - 3.0 + i * 0.35, y: 0.82, z: -3.4 + (i % 2) * 0.3, s: 0.45, kind: 'up', c: i % 4, ph: i });   // on the bed
    if (t < 27.3) { C.place(HX - 0.1, 0, 0.2); act(C, { sit: 1, ...keys(t, [[25.1, { armL: [30, 40], armR: [30, 40], lean: 8 }], [26.6, { armL: [30, 40], armR: [30, 40], lean: 8 }], [26.8, { armL: [30, 40], armR: [95, 10], lean: -6 }, 0.1, 'back'], [27.1, { armL: [30, 40], armR: [30, 40], lean: 6 }, 0.2]]),
        face: faceK(t, [[25.1, { eyes: 'lid', lid: 0.55, mouth: 'frown', brow: 1.1, look: [0.3, 0.5] }], [26.5, { eyes: 'lid', lid: 0.4, mouth: 'flat', brow: -0.8, look: [0.9, 0.3] }], [26.85, { eyes: 'squeeze', mouth: 'flat', brow: -1.0 }], [27.1, { eyes: 'lid', lid: 0.6, mouth: 'frown', brow: 1.0 }]]) }, camPos, [[25.78, 1, 0.8], [26.46, -1, 1], [26.82, 1, 1.4]]);
      const slide = sstep(26.2, 26.6, t), back = sstep(26.82, 27.1, t); SN.offer.place(HX + 1.3 - 0.55 * slide + 0.9 * back, 0, 0.35).update({ rise: 0.35 + 0.55 * slide - 0.5 * back, hood: 0.8 * slide, eyes: back > 0.1 ? 'tiny' : 'big', mouth: back > 0.1 ? 'o' : 'grin', look: [-0.8, -0.2], rz: -40 * back }, camPos, t); }
    else { C.place(HX + 3.3, 0, -0.55); const shrug = W(t, 28.05, 28.65);
      act(C, { ...(shrug ? P('shrug') : { armL: [40, -125], armR: [40, -125] }), face: shrug ? { eyes: 'lid', lid: 0.5, mouth: 'smirk1', brow: 1.0, look: [1, 0] } : { eyes: 'lid', lid: 0.35, mouth: 'line', brow: 0.6, look: [1, 0] } }, camPos, [[28.08, 1, 1.2]]);
      const N = NEIGH; N.place(Wd.neighbourSpot.x, 0.15, Wd.neighbourSpot.z); act(N, { ...(shrug ? P('shrug') : { armL: [40, -125], armR: [40, -125] }), face: shrug ? { eyes: 'lid', lid: 0.5, mouth: 'smirk1', brow: 1.0, look: [-1, 0] } : { eyes: 'lid', lid: 0.35, mouth: 'line', brow: 0.6, look: [-1, 0] } }, camPos, [[28.08, -1, 1.2]]);
      for (let i = 0; i < 6; i++) list.push({ x: Wd.neighbourSpot.x - 0.05, y: 1.0, z: Wd.neighbourSpot.z - 0.45 + i * 0.18, s: 0.36, kind: 'up', c: i % 4, ph: i }); } }

  // ======== RIDE E (28.90 - 39.1): the doors open -> the city drowns in cobras -> the man in the ring -> the Cobra Effect ========
  if (t >= 28.90) {
    for (const [di, d] of Wd.doors.entries()) { const out = t - 29.0 - (di % 5) * 0.04; if (out < 0) continue; for (let i = 0; i < 30; i++) { const u = out - i * 0.03; if (u < 0) continue; const ang = (i % 7 - 3) * 0.2 + ((i * 7) % 5 - 2) * 0.04, dist = Math.min(8, u * 5.0); list.push({ x: d.x + Math.sin(ang) * dist, y: 0, z: d.zf + d.face * (0.4 + Math.cos(ang) * dist), s: 0.95, kind: dist > 7.9 || i % 3 === 0 ? 'up' : 'sl', c: (i + di) % 4, ph: i * 0.31 + di, dir: [Math.sin(ang), d.face * Math.cos(ang)] }); } }
    if (t > 30.0) for (let i = 0; i < 640; i++) { const a = i * 2.39996, r = 1.4 + Math.sqrt(i) * 0.68; const x = Math.cos(a) * r * 1.3, z = 1.5 + Math.sin(a) * r * 0.85; if (z < -8.5 || z > 11.5 || Math.abs(x) > 22) continue; if (Math.hypot(x, z - 2) < 2.3) continue; list.push({ x, y: 0, z, s: 1.0, kind: i % 4 ? 'up' : 'sl', c: i % 4, ph: i * 0.37, dir: [Math.cos(a), Math.sin(a)] }); }
    if (t > 31.0) { const C = GOV; CHAIR.visible = true; C.place(0.45, 3.07 + 0.5, -8.4); act(C, { armL: [150, -60], armR: [150, 60], hop: 14 * Math.abs(Math.sin(t * 13)), legL: [-20, 40], legR: [20, 40], face: { eyes: 'tiny', mouth: 'scream', brow: 1.7 } }, camPos, [[31.35, 1, 1.2]]); if (C.shadow) C.shadow.visible = false;
      SN.rail.place(0.0, 3.07, -8.15).update({ rise: 0.9, hood: 1, eyes: 'angry', mouth: 'grin', look: [0.8, 0.6], sway: 0.3 * Math.sin(t * 2) }, camPos, t); }
    if (t > 32.0) { const C = MAN; C.place(0, 0, 2.0); FOCUS = MAN; const talk = W(t, 34.52, 36.4);
      for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; list.push({ x: Math.cos(a) * 1.45, y: 0, z: 2.0 + Math.sin(a) * 1.45, s: 0.85, kind: 'up', c: i % 4, ph: i * 0.5 }); }
      act(C, { ...keys(t, [[32.0, { armL: [40, 20], armR: [40, 20], st: -0.04 }], [34.9, { armL: [40, 20], armR: [40, 20] }], [35.1, { ...P('shrug') }, 0.15, 'back'], [35.9, { armL: [40, 20], armR: [40, 20] }, 0.25]]), sweat: t * 3, open: talk,
        face: talk ? lip(t, { eyes: 'lid', lid: 0.35, brow: 1.2, look: [0.2, 0.3] }) : faceK(t, [[32.0, { eyes: 'tiny', mouth: 'wobble', brow: 1.5, look: [-0.6, 0.6] }], [33.5, { eyes: 'tiny', mouth: 'wobble', brow: 1.5, look: [0.6, 0.6] }], [36.4, { eyes: 'lid', lid: 0.5, mouth: 'smirk1', brow: 1.2 }]]) },
        camPos, [[32.42, 1, 0.8], [33.52, -1, 1], [34.52, 1, 0.9], [35.04, -1, 1.2], [35.6, 1, 0.8]]); }
    if (t > 36.2) { Wd.book.visible = true; const r = sstep(37.0, 37.4, t); SN.prof.place(-0.25, 0.99, -5.35).update({ rise: 0.15 + 0.8 * EZ.back(r), hood: 0.8 * r, glasses: true, eyes: 'round', mouth: 'smile', look: [0.3, 0.6], tongue: 0, sway: 0.08 * Math.sin(t * 2) }, camPos, t);
      const C = CLERK; C.place(-1.4, 0, -5.75); act(C, { armL: [150, 30], armR: [150, -30], hop: 10 * Math.abs(Math.sin(t * 12)), face: { eyes: 'tiny', mouth: 'scream', brow: 1.6 } }, camPos); }
  }
  CROWD.draw(list, camPos, t); window.__nlist = list.length; window.__W = Wd; if (window.__hideSack) Wd.sackDrop.visible = false;
}

// =================== CAMERA: each ride = beats; between beats the SAME camera flies to the next subject ===================
const vv = (x, t) => (typeof x === 'function' ? x(t) : x.clone());
const B = (t0, pos, look, o = {}) => ({ t0, pos, look, fov: 40, d: 0.4, ap: 0.010, ...o });
const RIDE = [
  [B(0, (t) => V(0, 12.5 - 6.5 * sstep(0, 0.95, t), 9.5 - 3 * sstep(0, 0.95, t)), V(0, 1, -1.5), { fov: 52, ap: 0.003 }),
   B(0.95, V(-1.6, 1.45, 5.4), V(-1.65, 1.15, 1.15), { fov: 46, d: 0.35 }),
   B(1.94, V(1.0, 3.95, -4.5), head(GOV, -0.2), { fov: 36, d: 0.45, via: 'up', ap: 0.012 }),
   B(2.5, V(0.15, 3.3, -4.3), V(0.0, 3.2, -7.93), { fov: 46, d: 0.3, ap: 0.008 }),
   B(3.22, V(2.55, 1.6, -0.4), V(1.55, 1.5, -3.0), { fov: 38, d: 0.4 }),
   B(4.4, (t) => coinPos(t).add(V(0.9, 0.35, 2.4)), (t) => coinPos(t), { fov: 40, d: 0.25, ap: 0.012 }),
   B(5.66, V(3.6, 2.4, 3.4), V(0.2, 1.1, -3.6), { fov: 46, d: 0.45, ap: 0.005 }),
   B(6.36, V(5.0, 1.25, 1.2), V(3.4, 0.8, -1.9), { fov: 44, d: 0.35 }),
   B(7.6, V(1.5, 1.65, 0.6), head(MAN, -0.15), { fov: 38, d: 0.4 }),
   B(8.22, (t) => head(MAN)().add(V(0.45, 0.05, 1.5)), head(MAN, -0.05), { fov: 34, d: 0.25, ap: 0.016 }),
   B(9.04, V(3.1, 1.5, 4.5), (t) => V(lerp(4.0, 6.2, sstep(9.04, 9.98, t)), 0.9, 0.85), { fov: 40, d: 0.3 }),
   B(9.98, (t) => hand(MAN)().lerp(head(MAN, -0.1)(), 0.5).add(V(0.85, 0.05, 1.35)), (t) => hand(MAN)().lerp(head(MAN, -0.1)(), 0.5), { fov: 36, d: 0.3, ap: 0.014 })],
  [B(10.84, (t) => V(HX + 1.6, 2.0, 4.2).lerp(V(HX + 1.2, 1.8, 3.6), sstep(10.84, 12.2, t)), V(HX + 0.4, 0.7, -1.2), { fov: 48, ap: 0.006 }),
   B(12.2, V(HX - 1.55, 0.3, -1.5), V(HX - 2.1, 0.18, -3.3), { fov: 46, d: 0.4, ap: 0.012 }),
   B(12.86, V(HX + 1.55, 1.55, -1.4), V(HX + 2.5, 1.15, -3.85), { fov: 40, d: 0.35, via: V(HX - 0.2, 1.9, 0.4) }),
   B(13.44, V(HX - 1.9, 0.75, 4.4), V(HX - 3.0, 0.4, 3.25), { fov: 42, d: 0.26, via: V(HX - 0.4, 1.4, 2.6) })],
  [B(14.28, V(3.5, 1.65, -3.1), V(2.3, 1.55, -5.7), { fov: 36 }),
   B(14.96, V(1.95, 1.6, -2.0), V(0.25, 1.15, -4.6), { fov: 40, d: 0.35 }),
   B(16.56, (t) => V(2.6, 1.9, -0.5).lerp(V(3.8, 2.4, 4.5), sstep(16.56, 17.6, t)), V(0.2, 1.2, -1.5), { fov: 44, d: 0.3, ap: 0.006 }),
],
  [B(17.72, (t) => V(-4.2, 1.3, 21.7).lerp(V(-2.6, 3.6, 22.6), sstep(17.72, 20.44, t)), (t) => V(2.5, 0.7, 25.2).lerp(V(4.2, 0.6, 25.8), sstep(17.72, 20.44, t)), { fov: 50, ap: 0.006 })],
  [B(20.44, V(1.9, 4.6, -4.9), V(0.4, 3.6, -8.2), { fov: 46, ap: 0.005 }),
   B(21.84, (t) => head(GOV)().add(V(0.35, -0.15, 2.3)), head(GOV, -0.1), { fov: 36, d: 0.3, ap: 0.014 }),
   B(23.8, V(0.45, 3.75, -4.5), V(0.2, 3.5, -8.1), { fov: 42, d: 0.35, ap: 0.008 })],
  [B(25.10, (t) => V(HX + 0.6, 2.4, 4.6).lerp(V(HX + 0.4, 1.9, 3.4), sstep(25.1, 26.4, t)), V(HX, 0.9, -0.6), { fov: 50, ap: 0.005 }),
   B(26.46, V(HX + 1.0, 1.2, 1.5), head(MAN, -0.25), { fov: 40, d: 0.3 }),
   B(27.30, V(HX + 1.85, 1.5, 1.75), head(MAN, -0.25), { fov: 42, d: 0.4, ap: 0.006 }),
   B(27.95, V(HX + 2.4, 1.6, 1.15), V(HX + 6.7, 1.5, 0.25), { fov: 38, d: 0.35, ap: 0.003 })],
  [B(28.90, (t) => V(2.2, 1.3, 6.6).lerp(V(2.8, 1.2, 7.2), sstep(28.9, 30.2, t)), V(9.6, 0.5, 11.6), { fov: 54, ap: 0.003 }),
   B(30.20, (t) => V(0, 6, 3).lerp(V(0, 14, 11), sstep(30.2, 31.3, t)), V(0, 0, -1), { fov: 56, d: 0.4, ap: 0.002 }),
   B(31.32, V(1.7, 3.55, -4.3), head(GOV, -0.35), { fov: 38, d: 0.45, via: 'up', ap: 0.010 }),
   B(32.36, (t) => { const a = lerp(0.75, -0.35, sstep(32.36, 34.5, t)); return V(Math.sin(a) * 4.0, 1.6, 2.0 + Math.cos(a) * 4.0); }, V(0, 1.1, 2.0), { fov: 42, d: 0.45, via: 'up', ap: 0.008 }),
   B(34.52, (t) => head(MAN)().add(V(0.35, -0.05, 1.75)), head(MAN, -0.12), { fov: 34, d: 0.3, ap: 0.016 }),
   B(36.58, (t) => V(0.95, 1.65, -2.7).lerp(V(0.6, 1.5, -3.25), sstep(36.58, 39.1, t)), V(-0.25, 1.2, -5.0), { fov: 40, d: 0.45, via: 'up', ap: 0.010 })],
];
RIDE.forEach((r, i) => r.forEach((b, k) => (b.t1 = k + 1 < r.length ? r[k + 1].t0 : i + 1 < RIDE.length ? RIDE[i + 1][0].t0 : DURATION)));
function evalBeat(b, t) { let pos = vv(b.pos, t), look = vv(b.look, t); const u = clamp((t - b.t0) / Math.max(0.2, b.t1 - b.t0), 0, 1);
  pos.lerp(look, 0.07 * EZ.io(u)); pos.add(V(0.03 * Math.sin(t * 0.9 + b.t0), 0.02 * Math.sin(t * 0.7 + b.t0 * 2), 0)); return { pos, look, fov: b.fov, ap: b.ap }; }
function rideCam(ri, t) { const R1 = RIDE[ri]; let k = 0; while (k < R1.length - 1 && t >= R1[k + 1].t0 - 0.55 * R1[k + 1].d) k++;
  const b = R1[k]; const A = evalBeat(b, t); if (k === 0 || t >= b.t0 + 0.45 * b.d) return A;
  const a0 = b.t0 - 0.55 * b.d, u = clamp((t - a0) / b.d, 0, 1), w = EZ.io(u), Pv = evalBeat(R1[k - 1], t), gap = Pv.pos.distanceTo(A.pos);
  const via = b.via === 'up' ? Pv.pos.clone().lerp(A.pos, 0.5).add(V(0, 0.5 + 0.12 * gap, 0)) : b.via ? vv(b.via, t) : Pv.pos.clone().lerp(A.pos, 0.5);
  const c = via.clone().multiplyScalar(2).sub(Pv.pos.clone().add(A.pos).multiplyScalar(0.5));
  const pos = Pv.pos.clone().multiplyScalar((1 - w) ** 2).addScaledVector(c, 2 * w * (1 - w)).addScaledVector(A.pos, w * w);
  const dA = Pv.look.clone().sub(Pv.pos), dB = A.look.clone().sub(A.pos), dl = lerp(dA.length(), dB.length(), w), dir = dA.normalize().lerp(dB.normalize(), w).normalize();
  return { pos, look: pos.clone().addScaledVector(dir, dl), fov: lerp(Pv.fov, A.fov, w), ap: lerp(Pv.ap, A.ap, w) }; }
let LAST = null;
const camOf = (i, t) => { const c = rideCam(i, t); LAST = c; return { pos: c.pos.toArray(), look: c.look.toArray(), fov: c.fov, roll: 0 }; };
const SHOTS = { shots: RIDES.map((t0) => ({ t0 })) };

// =================== DEPTH OF FIELD (subject sharp, world behind softly blurred) ===================
const DOF_RT = new THREE.WebGLRenderTarget(R.domElement.width, R.domElement.height);
const DEPTH_DEF = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), DEPTH_MATS = new WeakMap();
const depthMatFor = (mat) => { if (!mat || Array.isArray(mat) || !(mat.map && mat.alphaTest > 0)) return DEPTH_DEF; let d = DEPTH_MATS.get(mat); if (!d) { d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: mat.map, alphaTest: mat.alphaTest, side: THREE.DoubleSide }); DEPTH_MATS.set(mat, d); } return d; };
class DOFPass extends Pass {
  constructor() { super(); this.needsSwap = true;
    this.u = { tDiffuse: { value: null }, tDepth: { value: DOF_RT.texture }, uNear: { value: 0.1 }, uFar: { value: 1000 }, uFocus: { value: 5 }, uAp: { value: 0.01 }, uMax: { value: 0.016 }, uAspect: { value: R.domElement.width / R.domElement.height } };
    this.fsQuad = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `#include <packing>
        uniform sampler2D tDiffuse; uniform sampler2D tDepth; uniform float uNear; uniform float uFar; uniform float uFocus; uniform float uAp; uniform float uMax; uniform float uAspect; varying vec2 vUv;
        float vz(vec2 uv){ float d = unpackRGBAToDepth(texture2D(tDepth, uv)); return -perspectiveDepthToViewZ(d, uNear, uFar); }
        float coc(float z){ return clamp(uAp * abs(z - uFocus) / max(z, 0.05), 0.0, uMax); }
        void main(){ vec4 base = texture2D(tDiffuse, vUv); float c0 = coc(vz(vUv)); if (c0 < 0.0009) { gl_FragColor = base; return; }
          vec3 acc = base.rgb; float ws = 1.0;
          for (int i = 0; i < 36; i++) { float fi = float(i); float r = sqrt((fi + 0.5) / 36.0) * c0; float a = fi * 2.39996323; vec2 uv = clamp(vUv + vec2(cos(a) * r / uAspect, sin(a) * r), 0.001, 0.999);
            float w = smoothstep(r * 0.55, r, coc(vz(uv)) + 0.0004); acc += texture2D(tDiffuse, uv).rgb * w; ws += w; }
          gl_FragColor = vec4(acc / ws, base.a); }` })); }
  render(renderer, writeBuffer, readBuffer) {
    const hid = [], swp = [];
    scene.traverse((o) => { if (!o.visible || !(o.isMesh || o.isSprite || o.isPoints || o.isLine)) return; const m = o.material;
      const skip = o.isSprite || o.isPoints || o.isLine || !m || (!Array.isArray(m) && (m.depthWrite === false || (m.transparent && m.opacity < 0.6 && !(m.alphaTest > 0))));
      if (skip) { o.visible = false; hid.push(o); } else { swp.push([o, m]); o.material = depthMatFor(m); } });
    const bg = scene.background, fog = scene.fog, cc = new THREE.Color(), ca = renderer.getClearAlpha(); renderer.getClearColor(cc); scene.background = null; scene.fog = null;
    renderer.setRenderTarget(DOF_RT); renderer.setClearColor(0xffffff, 1); renderer.clear(); renderer.render(scene, cam);
    for (const o of hid) o.visible = true; for (const [o, m] of swp) o.material = m; scene.background = bg; scene.fog = fog; renderer.setClearColor(cc, ca);
    this.u.tDiffuse.value = readBuffer.texture; this.u.uNear.value = cam.near; this.u.uFar.value = cam.far;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.fsQuad.render(renderer); }
}
const composer = makeComposer({ sat: 1.32, con: 1.12, bloom: 0.1 });
const DOF = new DOFPass(); composer.insertPass(DOF, 1);

// =================== LIGHT per place ===================
const look = (t, cpos) => { const inHouse = W(t, 10.84, 14.28) || W(t, 25.10, 28.90);
  SKY.update(cpos, false, composer.grade, null);
  const tg = sun.target.position; const d = V(cpos.x - tg.x, 0, cpos.z - tg.z).normalize().applyAxisAngle(V(0, 1, 0), 0.9); sun.position.copy(tg).addScaledVector(d, 40).add(V(0, 30, 0));
  sun.color.set(0xffe4c0); sun.intensity = inHouse ? 2.0 : 3.0; hemi.color.set(0xb4d4ff); hemi.groundColor.set(0x8a6a48); hemi.intensity = inHouse ? 0.9 : 1.1;
  R.toneMapping = window.__tm === 'aces' ? THREE.ACESFilmicToneMapping : THREE.NeutralToneMapping; R.toneMappingExposure = inHouse ? (window.__ex2 ?? 0.96) : (window.__ex ?? 1.0); Wd.houseLight.intensity = 9; composer.grade.uniforms.uTint.value.set(1.03, 1.0, 0.96);
  if (LAST) { DOF.u.uFocus.value = LAST.pos.distanceTo(LAST.look); DOF.u.uAp.value = LAST.ap ?? 0.01; DOF.enabled = DOF.u.uAp.value > 0.0005 && !window.__noDOF; } };
makeRenderer({ CINE: SHOTS, camOf, setup, fx: () => {}, look, composer, DURATION, minY: 0.12, dis: 0.4, dissolveZoom: 0, impacts: [] });
window.__camAt = (f) => { const t = f / 30; let i = 0; while (i < RIDES.length - 1 && t >= RIDES[i + 1]) i++; return { ...camOf(i, t), shot: i }; };
(async () => { await sky('kloofendal_48d_partly_cloudy_puresky', { env: 0.18 }); build(); const nb = new URLSearchParams(location.search).has('nobake') ? 0 : await loadBaked(['square', 'house'], Wd.bakeable); window.__baked = nb; window.__setBakeGain = setBakeGain; await ready(); window.ready = true; })();
