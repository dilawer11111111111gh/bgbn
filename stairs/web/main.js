// WHY CASTLE STAIRS SPIN CLOCKWISE — every line acted out literally with FAST, snappy cartoon timing:
// hold -> anticipation -> 2-3 frame snap -> overshoot -> settle; impacts get a freeze, a shudder, sparks and a camera kick.
import * as THREE from 'three';
import { R, scene, cam, sun, hemi, V, std, mesh, sky, ready, makeComposer, PAINT, Burst } from '../../web/realkit.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { Flat2D, FACES } from '../../web/flat2d.js';
import { sstep, clamp, lerp } from '../../web/motion.js';
import { installActing, keys, faceK, makeSky, makeRenderer, makeLip, EZ } from '../../web/studio.js';
import { WORDS } from './words.js';
import { ENERGY } from './energy.js';
import { buildWorld, stepPos, tangentUp, A, RISE, canvasTex } from './world.js';
import { ATTACKER_O, DEFENDER_O, FRIEND_O } from './cast.js';
const QS = new URLSearchParams(location.search);
export const T0 = 16.7, DURATION = 8.3;   // TEST: "The attacker swings ... Down he goes"
PAINT.on = true;
const W = (t, a, b) => t >= a && t < b;
const LIP = makeLip(ENERGY); const lip = (t, f) => ({ ...f, mouth: LIP(t), lip: true });
const decay = (t, t0, k = 6) => (t > t0 ? Math.exp(-(t - t0) * k) : 0);
const buzz = (t, t0, f = 85, k = 5) => decay(t, t0, k) * Math.sin((t - t0) * f);   // the shudder after an impact
// head pops: springy tilt + nod + squash on the beats
const pop = (t, list) => { let tilt = 0, headY = 0, squash = 0; for (const [t0, dir = 1, k = 1] of list) { const u = t - t0; if (u < 0 || u > 0.8) continue; const s = Math.exp(-u * 7) * Math.sin(u * 18 + 0.4) * k; tilt += dir * 12 * s; headY -= 11 * s; squash += 0.07 * s; } return { tilt, headY, squash }; };
installActing();
const K = { scene, res: 2.4, wide: true, headroom: 420 }, K2 = { scene, res: 1.6, wide: true, headroom: 420 };
const ATT = new Flat2D({ ...K, ...ATTACKER_O }), DEF = new Flat2D({ ...K, ...DEFENDER_O }), FR = [0, 1, 2, 3, 4].map((k) => new Flat2D({ ...K2, ...FRIEND_O(k) }));
const PEOPLE = [ATT, DEF, ...FR];
const hideP = (c) => { c.mesh.visible = false; c.mesh.rotation.z = 0; c.mesh.scale.set(1, 1, 1); if (c.shadow) c.shadow.visible = false; };
const CLOSED = { bigsmile: 'smile', laugh: 'smile', grin: 'smirk1', teeth: 'flat', scream: 'o', talk: 'line', yawn: 'line', psycho: 'smirk1' };
const shut = (f, open) => { if (!f || open) return f; const o = typeof f === 'string' ? { ...(FACES[f] || FACES.neutral) } : { ...f }; if (!o.lip && CLOSED[o.mouth]) o.mouth = CLOSED[o.mouth]; return o; };
const act = (C, pose, camPos, pops = []) => { const T = Flat2D.T || 0, sd = (C.o.seed || 1) * 1.37, br = Math.sin(T * 2.2 + sd); const pp = pop(T, pops);
  C.update({ e: 1, noIdle: true, noAcc: true, ...pose, st: (pose.st ?? 0) + 0.012 * br, bob: (pose.bob || 0) + 2.0 * br,
    tilt: (pose.tilt || 0) + pp.tilt, headY: (pose.headY || 0) + pp.headY, squash: (pose.squash || 0) + pp.squash, face: shut(pose.face, pose.open) }, camPos); };
const hand = (C, side = 'R') => () => C.toWorld(side === 'R' ? C.handR : C.handL);
const head = (C, dy = -0.3) => () => C.headWorld().add(V(0, dy, 0));

// =================== WORLD ===================
let Wd, SKY, SPARKS = [], DENT, SW_A, SW_D; const CL = [18.26, 20.52];   // the two CLANGs
const ATT_K = 9, DEF_K = 11.0, FR_K = [6.6, 5.3, 4.0, 2.7, 1.4], ATT_R = 0.92, DEF_R = 1.05;
function build() {
  Wd = buildWorld(); SKY = makeSky();
  SPARKS = CL.map((t, i) => new Burst({ n: 26, dur: 0.04, life: 0.38, speed: [2.5, 6.5], dir: [0, 0.4, 0], spread: 1.1, g: -7, size: [0.035, 0.09], tex: 'spark', add: true, seed: 3 + i }));
  const mkSword = (L = 0.95) => { const G = new THREE.Group(); const steel = std(0xd8dde4, { m: 0.85, r: 0.25 }), ink = std(0x2a1810, { r: 0.8 });
    const bl = mesh(new THREE.BoxGeometry(0.06, L, 0.014), steel, 0, L / 2 + 0.1, 0); G.add(bl); const tip = mesh(new THREE.ConeGeometry(0.042, 0.12, 4), steel, 0, L + 0.16, 0); tip.rotation.y = Math.PI / 4; tip.scale.z = 0.35; G.add(tip);
    G.add(mesh(new THREE.BoxGeometry(0.24, 0.045, 0.05), std(0x8a8f9a, { m: 0.7, r: 0.35 }), 0, 0.1, 0)); G.add(mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 8), std(0x5a3a22), 0, 0.02, 0)); G.add(mesh(new THREE.SphereGeometry(0.035, 10, 8), std(0x8a8f9a, { m: 0.7 }), 0, -0.07, 0));
    G.add(mesh(new THREE.BoxGeometry(0.075, L + 0.02, 0.006), ink, 0, L / 2 + 0.1, -0.012)); G.traverse((m) => (m.castShadow = true)); scene.add(G); return G; };
  SW_A = mkSword(0.9); SW_D = mkSword(0.95);
  DENT = mesh(new THREE.CircleGeometry(0.09, 16), new THREE.MeshBasicMaterial({ color: 0x3a342c, transparent: true, opacity: 0.85, toneMapped: false }), 0, -9, 0, false); scene.add(DENT);
}
const contact = () => { const p = stepPos(ATT_K + 0.35, 0.43, 1.25); return p; };   // where the blade meets the newel (fixed spot on the column)   // where the sword meets the newel
const placeOn = (C, k, r = 1.3, dy = 0) => { const p = stepPos(k, r, dy); C.place(p.x, p.y, p.z); return p; };

// =================== SETUP (t = story time) ===================
function setup(t, camPos) {
  Flat2D.T = t; Flat2D.E = 0; Flat2D.ON = 0; for (const c of PEOPLE) hideP(c);
  Wd.torches.forEach((T, i) => { const f = 1 + 0.12 * Math.sin(t * 13 + i * 2) + 0.06 * Math.sin(t * 31 + i); T.fl.scale.set(0.22 * f, 0.42 * (2 - f), 1); T.L.intensity = 6 * f; });
  const fall = t >= 23.86 ? t - 23.86 : -1;   // "Down he goes"
  // ---------- THE ATTACKER ----------
  { const C = ATT; let k = ATT_K, rz = 0, dy = 0;
    let tipA = 0; if (fall >= 0) { rz = -84 * EZ.in(clamp(fall / 0.28, 0, 1)); const slide = Math.max(0, fall - 0.22); k = ATT_K - slide * 2.4; dy = -slide * slide * 1.3; dy += 0.12 * Math.abs(Math.sin(slide * 18)) * Math.min(1, slide * 4); }
    placeOn(C, k, ATT_R, dy);
    const sw = (t0, a0, a1) => clamp((t - a0) / (t0 - a0), 0, 1);
    const pose = keys(t, [
      [16.7, { armR: [38, 30], armL: [30, 20], lean: 4 }],                                    // ready, sword low
      [16.98, { armR: [45, 35], armL: [35, 25], lean: 8, st: 0.03 }, 0.08, 'back'],          // "The attacker" — steps in
      [17.32, { armR: [158, -10], armL: [70, 60], lean: -12, st: -0.09, squash: 0.06 }, 0.16],  // "swings" — HUGE wind-up (anticipation)
      [18.12, { armR: [162, -6], armL: [75, 65], lean: -15, st: -0.11, squash: 0.07 }, 0.3],  // holds it… trembling
      [18.2, { armR: [96, -6], armL: [30, -20], lean: 16, st: 0.12 }, 0.06, 'back'],          // SNAP swing
      [19.58, { armR: [96, -6], armL: [30, -20], lean: 10, st: 0 }, 0.2],
      [19.78, { armR: [166, -4], armL: [80, 70], lean: -18, st: -0.12, squash: 0.08, hop: 18 }, 0.14],   // "Swings again" — even bigger
      [20.44, { armR: [96, -6], armL: [30, -20], lean: 18, st: 0.14 }, 0.06, 'back'],                     // SNAP
      [21.1, { armR: [28, 20], armL: [20, 10], lean: 2, st: -0.02 }, 0.25],
      [23.3, { armR: [28, 20], armL: [20, 10], lean: -6, st: 0.05 }, 0.05, 'back'],          // boop
      [23.86, { armR: [150, 20], armL: [150, -20], lean: 0, st: 0.04 }, 0.08],               // stiff as a plank, arms up
    ]);
    // the shudder: the whole body + sword arm buzz after each CLANG (bigger the second time)
    const b = buzz(t, CL[0], 90, 4.5) * 1.0 + buzz(t, CL[1], 95, 3.8) * 1.5;
    const helmet = t >= CL[1] ? -38 * decay(t, CL[1], 9) * Math.cos((t - CL[1]) * 14) + 16 * sstep(CL[1] + 0.25, CL[1] + 0.45, t) : 0;   // pops up, lands crooked over his eyes
    const face = fall >= 0 ? { eyes: 'tiny', mouth: 'o', brow: 1.6 }
      : faceK(t, [[16.7, { eyes: 'lid', lid: 0.35, mouth: 'smirk1', brow: -0.6, look: [0.6, -0.5] }], [17.3, { eyes: 'lid', lid: 0.5, squint: 0.3, mouth: 'teeth', brow: -1.4, look: [0.8, -0.4] }],
        [CL[0], { eyes: 'tiny', mouth: 'wobble', brow: 1.6 }], [19.0, { eyes: 'dot', mouth: 'line', brow: 0.4, look: [0, 0] }], [19.6, { eyes: 'lid', lid: 0.55, squint: 0.4, mouth: 'teeth', brow: -1.7, look: [0.9, -0.3] }],
        [CL[1], { eyes: 'tiny', mouth: 'wobble', brow: 1.7 }], [21.16, { eyes: 'lid', lid: 0.62, mouth: 'flat', brow: 0, look: [0, 0] }], [22.4, { eyes: 'lid', lid: 0.4, mouth: 'flat', brow: 0.5, look: [0.1, -0.9] }],
        [23.28, { eyes: 'wide', mouth: 'smallO', brow: 1.0, look: [0.15, -1] }], [23.6, { eyes: 'wide', mouth: 'line', brow: 1.2, look: [0, 0] }]]);
    const behind = pose.armR[0] > 120; act(C, { ...pose, armR: [pose.armR[0] + 9 * b, pose.armR[1] + 6 * b],  rz: rz + 4 * b, sx: 1 + 0.05 * b, hatOff: helmet,
      headX: 5 * b, sweat: W(t, 21.1, 23.8) ? t * 3 : 0, face }, camPos, [[16.98, 1, 0.8], [17.32, -1, 1], [19.0, 1, 0.6], [19.6, -1, 1.2], [21.16, 1, 0.5], [23.28, -1, 1.3]]);
    C.mesh.position.x += 0.012 * b; if (tipA) C.mesh.rotateX(-tipA); C.mesh.rotateZ(0); if (C.shadow) C.shadow.visible = fall < 0; }
  // ---------- THE DEFENDER (above, relaxed, sword arm free) ----------
  { const C = DEF; const hop = sstep(21.55, 21.8, t); const kk = lerp(15.6, DEF_K, hop) + 0.8 * sstep(23.55, 23.8, t); placeOn(C, kk, lerp(DEF_R, 2.35, sstep(23.55, 23.8, t)), 0.35 * Math.sin(Math.PI * hop));
    const pose = keys(t, [
      [16.7, { armR: [150, -150], armL: [40, -125], lean: -4 }],                    // sword resting on his shoulder
      [18.3, { armR: [150, -150], armL: [40, -125], lean: -8, st: 0.03 }, 0.1, 'back'],   // winces at the CLANG
      [21.74, { armR: [150, -150], armL: [40, -125], lean: -4 }, 0.2],
      [22.2, { armR: [120, -60], armL: [40, -125], lean: -10, st: -0.05 }, 0.14],    // anticipation for the poke
      [22.36, { armR: [80, 25], armL: [40, -125], lean: 14, st: 0.06 }, 0.07, 'back'],   // "pokes"
      [23.22, { armR: [78, 20], armL: [40, -125], lean: 10 }, 0.15],
      [23.28, { armR: [74, 32], armL: [40, -125], lean: 18, st: 0.04 }, 0.05, 'back'],   // BOOP
      [23.5, { armR: [140, -40], armL: [40, -125], lean: 0 }, 0.2],
    ]);
    const wave = t > 24.0 ? { armL: [150 + 16 * Math.sin(t * 16), 25 * Math.sin(t * 16)] } : {};
    const face = faceK(t, [[16.7, { eyes: 'lid', lid: 0.45, mouth: 'smirk1', brow: 0.5, look: [-0.6, 0.6] }], [CL[0], { eyes: 'squeeze', mouth: 'teeth', brow: 0.8 }], [18.7, { eyes: 'lid', lid: 0.5, mouth: 'smirk1', brow: 0.6, look: [-0.5, 0.7] }],
      [CL[1], { eyes: 'squeeze', mouth: 'teeth', brow: 0.9 }], [21.0, { eyes: 'lid', lid: 0.45, mouth: 'smirk1', brow: 0.8, look: [-0.6, 0.8] }], [22.36, { eyes: 'lid', lid: 0.3, mouth: 'grin', brow: 0.9, look: [-0.4, 0.9] }], [24.0, { eyes: 'happy', mouth: 'bigsmile', brow: 0.9 }]]);
    act(C, { ...pose, ...wave, face }, camPos, [[18.3, -1, 0.6], [20.56, 1, 0.7], [22.36, 1, 0.9], [23.28, -1, 1.0], [24.0, 1, 0.8]]); }
  // ---------- FIVE FRIENDS below — knocked down like dominoes ----------
  FR.forEach((C, i) => { let k = FR_K[i], rz = 0, dy = 0; const hit = 23.86 + 0.34 + i * 0.1;
    let tipA = 0; if (t >= hit) { rz = -(i % 2 ? 76 : 88) * EZ.in(clamp((t - hit) / 0.2, 0, 1)); const slide = Math.max(0, t - hit - 0.12); k -= slide * 2.4; dy = -slide * slide * 1.3 + 0.12 * Math.abs(Math.sin(slide * 17 + i)) * Math.min(1, slide * 4); }
    placeOn(C, k, 0.95 + (i % 2) * 0.5, dy); const peek = W(t, 18.26, 21.5);
    act(C, { armR: [60, -70], armL: [30, 20], prop: i % 2 ? 'spear' : 'sword', propHand: 'R', rz, lean: peek ? -6 : 0,
      face: t >= hit ? { eyes: 'tiny', mouth: 'scream', brow: 1.6 } : peek ? { eyes: 'wide', mouth: 'smallO', brow: 1.1, look: [0.5, -0.8] } : { eyes: 'lid', lid: 0.4, mouth: 'line', brow: -0.6, look: [0.6, -0.8] } }, camPos, [[18.3 + i * 0.05, i % 2 ? 1 : -1, 0.7], [20.56 + i * 0.05, i % 2 ? -1 : 1, 0.8], [hit, 1, 1]]);
    if (tipA) C.mesh.rotateX(-tipA); if (C.shadow) C.shadow.visible = t < hit; });
  // ---------- the 3D swords ----------
  { const h = hand(ATT)(), toNewel = contact().sub(h).normalize(), up = V(0, 1, 0), back = V(h.x, 0, h.z).normalize(), out = V(-h.z, 0, h.x).normalize();
    const vk = (list) => { let i = 0; while (i < list.length - 1 && t >= list[i + 1][0]) i++; const [t1, v1, d = 0.12] = list[i], v0 = i ? list[i - 1][1] : v1; const u = EZ.back(clamp((t - t1) / d, 0, 1)); return v0.clone().lerp(v1, u).normalize(); };
    const ready = up.clone().multiplyScalar(0.6).add(toNewel.clone().multiplyScalar(0.5)), wind = up.clone().add(back.clone().multiplyScalar(0.5)).add(out.clone().multiplyScalar(-0.35)), down = V(0, -1, 0).add(back.clone().multiplyScalar(0.3));
    let d = vk([[16.7, ready], [17.32, wind, 0.16], [18.2, toNewel, 0.06], [21.1, down.clone().add(toNewel), 0.3], [23.86, up, 0.2]]);
    const b = buzz(t, CL[0], 90, 4.5) + buzz(t, CL[1], 95, 3.8) * 1.5; if (b) d = d.add(V(0, 0.12 * b, 0)).normalize();   // the blade rings after each CLANG
    SW_A.visible = ATT.mesh.visible; SW_A.position.copy(h); SW_A.quaternion.setFromUnitVectors(V(0, 1, 0), d);
    const hd = hand(DEF)(), toNose = head(ATT, -0.12)().sub(hd).normalize(), rest = V(0, 1, 0).add(V(hd.x, 0, hd.z).normalize().multiplyScalar(-0.4)).normalize();
    const dd = vk([[16.7, rest], [22.22, rest.clone().add(V(0, 0.4, 0)), 0.14], [22.36, toNose, 0.07], [23.5, rest, 0.25]]);
    SW_D.visible = DEF.mesh.visible; SW_D.position.copy(hd); SW_D.quaternion.setFromUnitVectors(V(0, 1, 0), dd); }
  // ---------- impacts: sparks off the newel, a dent that deepens ----------
  SPARKS.forEach((B, i) => B.update(t, CL[i], contact, 0, W(t, CL[i], CL[i] + 0.5)));
  if (t >= CL[0]) { const c = contact(); if (!DENT.userData.p) DENT.userData.p = c.clone(); const p = DENT.userData.p; DENT.position.copy(p).multiplyScalar(1.002); DENT.lookAt(p.clone().multiplyScalar(2).setY(p.y)); DENT.scale.setScalar(t >= CL[1] ? 1.6 : 1); }
}

// =================== CAMERA: beats inside one continuous move; fast punch-ins on the impacts ===================
const vv = (x, t) => (typeof x === 'function' ? x(t) : x.clone());
const MAIN = () => stepPos(12.6, 1.6, 1.25);
const MID = () => head(ATT, -0.45)().lerp(V(0, head(ATT, -0.45)().y, 0), 0.32);
const toCam = (p, d) => { const dir = MAIN().sub(p).normalize(); return p.clone().addScaledVector(dir, d); };
const Bt = (t0, pos, look, o = {}) => ({ t0, pos, look, fov: 44, d: 0.3, ap: 0.012, ...o });
const BEATS = [
  Bt(16.7, (t) => MAIN().lerp(toCam(MID(), 2.2), 0.25 * sstep(16.7, 18.1, t)), MID, { fov: 50 }),
  Bt(18.22, () => toCam(contact().lerp(head(ATT, -0.2)(), 0.45), 1.5), () => contact().lerp(head(ATT, -0.2)(), 0.45), { fov: 40, d: 0.1, ap: 0.016 }),        // CLANG — punch in
  Bt(18.95, () => toCam(head(ATT, -0.25)().lerp(contact(), 0.35), 1.25), () => head(ATT, -0.25)().lerp(contact(), 0.35), { fov: 40, d: 0.2, ap: 0.018 }),                                                   // "Wall." — the dent
  Bt(19.55, (t) => toCam(MID(), 2.3), MID, { fov: 50, d: 0.25 }),                                                              // "Swings again"
  Bt(20.46, () => toCam(contact().lerp(head(ATT, -0.2)(), 0.5), 1.25), () => contact().lerp(head(ATT, -0.2)(), 0.5), { fov: 38, d: 0.08, ap: 0.018 }),     // CLANG 2 — harder punch
  Bt(21.12, (t) => toCam(head(ATT, -0.05)(), 1.25 - 0.1 * sstep(21.12, 21.7, t)), head(ATT, -0.05), { fov: 36, d: 0.18, ap: 0.02 }),                       // "Wall." — deadpan close-up
  Bt(21.72, () => { const m = head(DEF, -0.3)().lerp(head(ATT, -0.3)(), 0.5); const side = V(-m.z, 0, m.x).normalize(); return m.clone().addScaledVector(V(m.x, 0, m.z).normalize(), 1.9).addScaledVector(side, -0.9).add(V(0, 0.1, 0)); }, () => head(DEF, -0.3)().lerp(head(ATT, -0.3)(), 0.5), { fov: 54, d: 0.4, ap: 0.0015 }),   // the defender above
  Bt(23.18, () => { const m = head(ATT, -0.1)().lerp(head(DEF, -0.3)(), 0.4); const side = V(-m.z, 0, m.x).normalize(); return m.clone().addScaledVector(V(m.x, 0, m.z).normalize(), 1.4).addScaledVector(side, -0.65); }, () => head(ATT, -0.1)().lerp(head(DEF, -0.3)(), 0.4), { fov: 44, d: 0.12, ap: 0.004 }),  // BOOP
  Bt(23.84, (t) => stepPos(12.9, 1.2, 1.6 + 0.45 * sstep(23.9, 25, t)), (t) => stepPos(lerp(8.3, 6.2, sstep(24.0, 25.0, t)), 1.0, lerp(0.6, 0.1, sstep(24.0, 25.0, t))), { fov: 58, d: 0.25, ap: 0.002 }),   // down they go — all of them
];
BEATS.forEach((b, k) => (b.t1 = k + 1 < BEATS.length ? BEATS[k + 1].t0 : 99));
function evalBeat(b, t) { const pos = vv(b.pos, t), look = vv(b.look, t); const u = clamp((t - b.t0) / Math.max(0.2, b.t1 - b.t0), 0, 1); pos.lerp(look, 0.05 * EZ.io(u)); return { pos, look, fov: b.fov, ap: b.ap }; }
function camAt(t) { let k = 0; while (k < BEATS.length - 1 && t >= BEATS[k + 1].t0 - 0.55 * BEATS[k + 1].d) k++;
  const b = BEATS[k]; const Bc = evalBeat(b, t); if (k === 0 || t >= b.t0 + 0.45 * b.d) return Bc;
  const a0 = b.t0 - 0.55 * b.d, u = clamp((t - a0) / b.d, 0, 1), w = EZ.io(u), Pv = evalBeat(BEATS[k - 1], t), gap = Pv.pos.distanceTo(Bc.pos);
  const via = b.via === 'up' ? Pv.pos.clone().lerp(Bc.pos, 0.5).add(V(0, 0.3 + 0.1 * gap, 0)) : Pv.pos.clone().lerp(Bc.pos, 0.5);
  const c = via.clone().multiplyScalar(2).sub(Pv.pos.clone().add(Bc.pos).multiplyScalar(0.5));
  const pos = Pv.pos.clone().multiplyScalar((1 - w) ** 2).addScaledVector(c, 2 * w * (1 - w)).addScaledVector(Bc.pos, w * w);
  const dA = Pv.look.clone().sub(Pv.pos), dB = Bc.look.clone().sub(Bc.pos), dl = lerp(dA.length(), dB.length(), w), dir = dA.normalize().lerp(dB.normalize(), w).normalize();
  return { pos, look: pos.clone().addScaledVector(dir, dl), fov: lerp(Pv.fov, Bc.fov, w), ap: lerp(Pv.ap, Bc.ap, w) }; }
let LAST = null;
const camOf = (i, tr) => { const t = tr + T0; setup(t, MAIN()); const c = camAt(t); LAST = c; return { pos: c.pos.toArray(), look: c.look.toArray(), fov: c.fov, roll: 0 }; };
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
const composer = makeComposer({ sat: 1.3, con: 1.12, bloom: 0.18 });
const DOF = new DOFPass(); composer.insertPass(DOF, 1);
// =================== LIGHT: torch-lit stone, cool daylight from the arrow slits ===================
const look = (tr, cpos) => { SKY.update(cpos, false, composer.grade, null); scene.fog = new THREE.FogExp2(0x2a2018, 0.02);
  sun.intensity = 0.0; hemi.color.set(0xd8c8b0); hemi.groundColor.set(0x3a2a1e); hemi.intensity = 0.55; R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.05;
  composer.grade.uniforms.uTint.value.set(1.05, 0.98, 0.92);
  if (LAST) { DOF.u.uFocus.value = LAST.pos.distanceTo(LAST.look); DOF.u.uAp.value = LAST.ap ?? 0.012; DOF.enabled = true; } };
const SHOTS = { shots: [{ t0: 0 }] };
makeRenderer({ CINE: SHOTS, camOf, setup: (tr, c) => setup(tr + T0, c), fx: () => {}, look, composer, DURATION, minY: -5, dis: 0.01, dissolveZoom: 0, impacts: [CL[0] - T0, CL[1] - T0, 24.12 - T0] });
window.__camAt = (f) => ({ ...camOf(0, f / 30), shot: 0 });
(async () => { await sky('kloofendal_48d_partly_cloudy_puresky', { env: 0.12 }); build(); await ready(); window.ready = true; })();
