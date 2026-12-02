// THE SCARECROW FLEET (48 s) — every narrated line is ACTED OUT literally and funny; rubber bodies (squash/stretch/lean),
// mouths shut except the two quoted lines (lip-sync), a different light for every place, a camera that always travels.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { R, scene, cam, sun, hemi, V, pbr, std, mesh, sky, ready, Burst, PT, makeComposer, loadModels, PAINT, models } from '../../web/realkit.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { Cine } from '../../web/cine.js';
import { Flat2D, FACES } from '../../web/flat2d.js';
import { POSE } from '../../web/roles.js';
import { sstep, clamp, lerp } from '../../web/motion.js';
import { installActing, keys, faceK, makeSky, dynamicCam, makeRenderer, makeLip, EZ } from '../../web/studio.js';
import { WORDS } from './words.js';
import { ENERGY, ONSET } from './energy.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { buildWorld, PAL, FORT_Z, FORT_Y, canvasTex, counterBoard, fogTex } from './world.js';
import { GENERAL_O, KING_O, RIVAL_O, COMMANDER_O, ARCHER_O, ROWER_O, SCARECROW_O, GUARD_O, OFFICIAL_O } from './cast.js';
export const DURATION = 48.06;
PAINT.on = true;   // reference look: hand-painted cartoon surfaces, no photo textures
const CALM = true;   // reference acting: calm held poses, big moves ONLY where the narration says so
const W = (t, a, b) => t >= a && t < b;
const P = (k) => (typeof POSE[k] === 'function' ? POSE[k](Flat2D.T || 0) : POSE[k]);
const LIP = makeLip(ENERGY); const lip = (t, f) => ({ ...f, mouth: LIP(t), lip: true });
const MOOD = (t) => (t < 5.34 || W(t, 14.62, 38.96) ? 'night' : W(t, 38.96, 45.08) ? 'dawn' : 'day');
const bounce = (t, t0, k = 9, d = 3) => (t > t0 ? Math.exp(-(t - t0) * d) * Math.sin((t - t0) * k) : 0);   // springy overshoot after an impact

// =================== CAST ===================
installActing();
const K = { scene, res: 2.4, wide: true, headroom: 420 }, K2 = { scene, res: 1.6, wide: true, headroom: 420 };
const GEN = new Flat2D({ ...K, ...GENERAL_O }), KING = new Flat2D({ ...K, ...KING_O }), RIVAL = new Flat2D({ ...K, ...RIVAL_O }), CMD = new Flat2D({ ...K, ...COMMANDER_O });
const ROW = [0, 1, 2].map((k) => new Flat2D({ ...K2, ...ROWER_O(k) }));
const SCH = new Flat2D({ ...K, ...SCARECROW_O(1) }), SC2 = new Flat2D({ ...K2, ...SCARECROW_O(2) });   // hero scarecrows for the close-ups
const GUARDS = [0, 1].map((k) => new Flat2D({ ...K2, ...GUARD_O(k) })), OFFS = [0, 1, 2, 3, 4, 5].map((k) => new Flat2D({ ...K2, ...OFFICIAL_O(k) }));
const PEOPLE = [GEN, KING, RIVAL, CMD, ...ROW, SCH, SC2, ...GUARDS, ...OFFS];
GEN.o.tag = 'GEN'; KING.o.tag = 'KING'; RIVAL.o.tag = 'RIVAL'; CMD.o.tag = 'CMD'; ROW[0].o.tag = 'ROW0'; SCH.o.tag = 'SCH';
const hide = (c) => { c.mesh.visible = false; c.mesh.rotation.z = 0; c.mesh.scale.set(1, 1, 1); if (c.shadow) { c.shadow.visible = false; c.shadow.scale.set(1, 1, 1); } };
const toCamObj = (o, d, camPos) => { const v = V(camPos.x - o.position.x, 0, camPos.z - o.position.z).normalize().multiplyScalar(d); o.position.add(v); };
const CLOSED = { bigsmile: 'smile', laugh: 'smile', grin: 'smirk1', teeth: 'flat', scream: 'o', talk: 'line', yawn: 'line', psycho: 'smirk1' };
const shut = (f, open) => { if (!f || open) return f; const o = typeof f === 'string' ? { ...(FACES[f] || FACES.neutral) } : { ...f }; if (!o.lip && CLOSED[o.mouth]) o.mouth = CLOSED[o.mouth]; return o; };
// every character is ALIVE but never fidgety: slow breathing (body), a tiny head drift; big moves only when the story says so
const WT = WORDS.map((w) => w[1]), ONS = new Set(ONSET.map((o) => o.toFixed(2)));
const hsh = (n) => { const x = Math.sin(n * 91.7 + 7.3) * 43758.5453; return x - Math.floor(x); };
function headLife(t, seed) {
  if (t < WT[0]) return { headY: 0, tilt: 0, headX: 0 }; let k = 0; while (k < WT.length - 1 && t >= WT[k + 1]) k++;
  const s0 = WT[k], d = clamp((k + 1 < WT.length ? WT[k + 1] : s0 + 0.4) - s0, 0.14, 0.6), u = clamp((t - s0) / d, 0, 1);
  const e = ENERGY[Math.min(ENERGY.length - 1, Math.round(t * 30))] || 0, talk = clamp(e * 2.6, 0, 1), stress = ONS.has(s0.toFixed(2));
  const tg = (j) => (hsh(j * 1.37 + seed) * 2 - 1) * (ONS.has((WT[j] ?? 0).toFixed(2)) ? 8 : 4.5);
  const tilt = lerp(tg(k - 1), tg(k), EZ.out(Math.min(1, u * 2.4))) * (0.35 + 0.65 * talk);
  const nod = (stress ? 12 : 5) * Math.sin(Math.PI * Math.min(1, u * 1.3)) * talk;
  return { headY: nod, tilt, headX: tilt * 0.7 }; }
// =================== PERFORMANCE: a NEW pose + a NEW expression on every word (≈0.2–0.35 s), snapped in with overshoot ===================
const XP = { fist: { armL: [14, 6], armR: [155, -70], hop: 14 }, slam: { armL: [62, 40], armR: [62, 40], lean: 14, st: -0.08 },
  cower: { armL: [140, -130], armR: [140, -130], kneel: 0.3, lean: -6, st: -0.06 }, mouth: { armL: [35, 125], armR: [35, 125], st: 0.05 },
  shush: { armL: [14, 6], armR: [35, 125], tilt: 8, lean: 6 }, rub: { armL: [62, 75], armR: [62, 75], lean: 8, kneel: 0.12 },
  peek: { armL: [20, 20], armR: [20, 20], lean: 18, tilt: 14, kneel: 0.2 }, pump: { armL: [14, 6], armR: [165, -45], hop: 30 },
  stomp: { armL: [70, -40], armR: [70, -40], hop: 20, st: -0.07 }, leanPt: { armL: [40, -125], armR: [95, 0], lean: 12 },
  armsOut: { armL: [100, 10], armR: [100, 10], st: 0.06 }, backoff: { armL: [110, -40], armR: [110, -40], lean: -14, hop: 10 } };
const PZ = (n, t) => { const p = XP[n] || POSE[n] || {}; return typeof p === 'function' ? p(t) : p; };
const EMO = {
  smug:     { big: ['pointUp', 'pump', 'armsOut', 'point'], small: ['hips', 'thumbsUp', 'crossArms', 'shrug', 'presenter', 'leanPt'], faces: ['smug', 'proud', 'grin', 'happy', 'scheming', 'sideeye'] },
  boss:     { big: ['fist', 'slam', 'point', 'pointUp'], small: ['hips', 'crossArms', 'stomp', 'leanPt'], faces: ['angry', 'grumpy', 'determined', 'evil', 'deadpan'] },
  scared:   { big: ['shock', 'cower', 'backoff', 'flail'], small: ['mouth', 'crouch', 'facepalm', 'sad'], faces: ['scared', 'worried', 'shock', 'panic'] },
  sneaky:   { big: ['shush', 'rub', 'peek'], small: ['rub', 'shush', 'crossArms', 'hips'], faces: ['scheming', 'evil', 'smug', 'sideeye', 'suspicious'] },
  cheer:    { big: ['cheer', 'pump', 'pointUp', 'armsOut'], small: ['wave', 'thumbsUp', 'laughPoint', 'hips'], faces: ['happy', 'laugh', 'grin', 'proud'] },
  panic:    { big: ['flail', 'panic', 'shock', 'backoff'], small: ['point', 'mouth', 'cower', 'armsOut'], faces: ['shock', 'panic', 'scared', 'angry'] },
  angry:    { big: ['stomp', 'fist', 'slam'], small: ['angry', 'crossArms', 'point', 'hips'], faces: ['angry', 'grumpy', 'evil'] },
  confused: { big: ['shrug', 'peek', 'backoff'], small: ['think', 'facepalm', 'crouch', 'mouth'], faces: ['confused', 'worried', 'shock', 'suspicious'] },
  listen:   { big: ['shock', 'mouth', 'backoff'], small: ['hips', 'crossArms', 'think', 'mouth', 'shrug'], faces: ['worried', 'shock', 'suspicious', 'awe', 'confused'] },
};
// one step per word (long words / pauses get extra steps every ~0.3 s); stressed words get the BIG poses + a jump
const STEPS = (() => { const out = []; for (let x = 0; x < WT[0]; x += 0.3) out.push([x, 0]);
  WT.forEach((s, j) => { const e = j + 1 < WT.length ? WT[j + 1] : 49, d = Math.max(0.05, e - s), n = Math.max(1, Math.round(d / 0.3)); for (let k = 0; k < n; k++) out.push([s + d * k / n, k === 0 && ONS.has(s.toFixed(2)) ? 1 : 0]); });
  return out; })();
const hs2 = (a, b) => hsh(a * 12.9898 + b * 78.233);
function perfStep(E, j, seed) { const big = STEPS[Math.max(0, j)][1], L = big ? E.big : E.small; let k = Math.floor(hs2(j, seed) * L.length); if (k === Math.floor(hs2(j - 1, seed) * L.length)) k = (k + 1) % L.length;
  return { name: L[k], face: E.faces[Math.floor(hs2(j + 0.5, seed) * E.faces.length)], big }; }
function perfAt(emo, t, seed, every = 1) { const E = EMO[emo]; let i = 0; while (i < STEPS.length - 1 && t >= STEPS[i + 1][0]) i++; i -= i % every;
  const cur = perfStep(E, i, seed), prv = perfStep(E, Math.max(0, i - every), seed), A = PZ(prv.name, t), B = PZ(cur.name, t);
  const u = clamp((t - STEPS[i][0]) / 0.1, 0, 1), k = EZ.back(u), ub = (t - STEPS[i][0]) / 0.34;
  const mA = (a, b) => { a = a || [14, 6]; b = b || [14, 6]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }, n = (q) => (A[q] || 0) + ((B[q] || 0) - (A[q] || 0)) * k;
  const jump = cur.big && ub < 1 ? Math.sin(Math.PI * ub) * 58 : 0, sq = cur.big ? (ub < 0.18 ? -0.1 * (ub / 0.18) : ub < 1 ? 0.08 * Math.sin(Math.PI * (ub - 0.18) / 0.82) : 0) : 0;
  return { armL: mA(A.armL, B.armL), armR: mA(A.armR, B.armR), lean: n('lean'), tilt: n('tilt'), hop: Math.max(0, n('hop')) + jump, kneel: Math.max(0, n('kneel')), st: n('st') + sq, squash: n('squash'), legOut: n('legOut'), handHead: k > 0.5 ? B.handHead : A.handHead, face: cur.face }; }
function withPerf(pose, pf) { const keepR = pose.perfKeep === 'R' || (pose.prop && (pose.propHand || 'R') === 'R'), keepL = pose.perfKeep === 'L' || (pose.prop && pose.propHand === 'L');
  const mix = (a, b, k) => (a && b ? [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k] : a || b);
  const hh = pf.handHead && !((keepR && pf.handHead === 'R') || (keepL && pf.handHead === 'L')) ? pf.handHead : pose.handHead;
  return { ...pose, armL: keepL ? mix(pose.armL, pf.armL, 0.3) : pf.armL, armR: keepR ? mix(pose.armR, pf.armR, 0.3) : pf.armR, lean: (pose.lean || 0) + pf.lean, tilt: (pose.tilt || 0) + pf.tilt,
    hop: (pose.hop || 0) + (pose.sit ? 0 : pf.hop), kneel: pose.sit ? pose.kneel : Math.max(pose.kneel || 0, pf.kneel), st: (pose.st || 0) + pf.st, squash: (pose.squash || 0) + pf.squash,
    legOut: pose.legOut ?? (pf.legOut || undefined), handHead: hh, face: pose.face && typeof pose.face === 'object' && (pose.face.lip || pose.keepFace) ? pose.face : pf.face }; }
// the character the narration is about right now: they 'perform' the stressed words (squash → stretch pop, free arm flicks, brows jump)
const FOCUS = [[5.34, 'GEN'], [8.26, 'KING'], [9.16, 'GEN'], [12.04, 'RIVAL'], [19.06, 'GEN'], [21.56, 'ROW0'], [24.22, 'GEN'], [27.06, 'CMD'], [30.24, 'SCH'], [35.42, 'GEN'], [38.96, 'CMD'], [43.44, 'GEN'], [45.08, 'RIVAL'], [99, 'CMD']];
const focusAt = (t) => FOCUS.find((f) => t < f[0])[1];
function accent(t) { let k = -1; for (let j = 0; j < WT.length && WT[j] <= t; j++) if (ONS.has(WT[j].toFixed(2))) k = j; if (k < 0) return 0; const u = t - WT[k]; if (u > 0.7) return 0;
  return u < 0.07 ? -0.6 * (u / 0.07) : Math.exp(-(u - 0.07) * 7) * Math.cos((u - 0.07) * 16); }   // -0.6 squash (anticipation) → +1 stretch → springy settle
const act = (C, pose, camPos) => { const T = Flat2D.T || 0, sd = (C.o.seed || 1) * 1.37, br = Math.sin(T * 2.0 + sd);
  if (!CALM && pose.perf && EMO[pose.perf]) pose = withPerf(pose, perfAt(pose.perf, T, sd, pose.perfEvery || 1));
  const ac = !CALM && C.o.tag && C.o.tag === focusAt(T) && !pose.calm ? accent(T) : 0;
  const arm = (a, k) => (a ? [a[0] + 2.5 * br + k * 14 * Math.max(0, ac), a[1] + k * 10 * Math.max(0, ac)] : a);
  const life = pose.life ?? 1, hl = headLife(T, sd);
  let face = pose.face; if (ac > 0.3 && face && typeof face === 'object' && face.brow !== undefined && !face.lip) face = { ...face, brow: face.brow + 0.45 * Math.sign(face.brow || 1) * ac };
  C.update({ e: 1, noIdle: true, noAcc: true, st: 0.014 * br, ...pose, st: (pose.st ?? 0.014 * br) + 0.075 * ac, bob: (pose.bob || 0) + 2.5 * br - 6 * Math.min(0, ac), armL: arm(pose.armL, 1), armR: arm(pose.armR, pose.prop ? 0.4 : 1),
    tilt: (pose.tilt || 0) + (CALM ? 0 : hl.tilt * life), headY: (pose.headY || 0) + hl.headY * life * (CALM ? (C.o.tag === focusAt(T) ? 0.45 : 0) : 1), headX: (pose.headX || 0) + (CALM ? 0 : hl.headX * life), face: shut(face, pose.open) }, camPos); };

// ---- instanced card crowds (scarecrows in the boats, archers on the wall): a few drawn templates shared by many cards ----
function cardSet(optsFn, NT, N, shadow = true) { const tpl = Array.from({ length: NT }, (_, k) => new Flat2D({ ...K2, ...optsFn(k) }));
  const ims = tpl.map((T) => { const im = new THREE.InstancedMesh(T.mesh.geometry, T.mesh.material, N); im.frustumCulled = false; im.count = 0; scene.add(im); return im; });
  const sh = shadow ? new THREE.InstancedMesh(new THREE.PlaneGeometry(0.8, 0.34).rotateX(-Math.PI / 2), tpl[0].shadow.material, N * NT) : null; if (sh) { sh.renderOrder = -5; sh.frustumCulled = false; sh.count = 0; scene.add(sh); }
  return { tpl, ims, sh }; }
const _M = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _E = new THREE.Euler(0, 0, 0, 'YXZ'), _S = V(1, 1, 1), _P = V();
function drawSet(S, camPos, list, pose) { S.tpl.forEach((T, k) => { T.place(0, -80, 0); act(T, pose(k), camPos); hide(T); }); const cnt = new Array(S.tpl.length).fill(0); let ns = 0;
  for (const c of list) { const im = S.ims[c.k]; _E.set(0, Math.atan2(camPos.x - c.x, camPos.z - c.z), -(c.rz || 0)); _Q.setFromEuler(_E); _P.set(c.x, c.y, c.z); _S.set(c.sx || 1, c.sy || 1, 1); _M.compose(_P, _Q, _S); im.setMatrixAt(cnt[c.k]++, _M);
    if (S.sh && c.g !== undefined) { _P.set(c.x, c.g + 0.015, c.z); _M.compose(_P, new THREE.Quaternion(), V(1, 1, 1)); S.sh.setMatrixAt(ns++, _M); } }
  S.ims.forEach((im, k) => { im.count = cnt[k]; im.instanceMatrix.needsUpdate = true; }); if (S.sh) { S.sh.count = ns; S.sh.instanceMatrix.needsUpdate = true; } }
const setOff = (S) => { S.ims.forEach((im) => (im.count = 0)); if (S.sh) S.sh.count = 0; };

// =================== WORLD + PROPS ===================
let LANT, PALL = [], Wd, SCARE, ARCH, SHADOWS, ARROWS_STUCK, ARROWS_FLY, ROCKS, HERO_ARROWS = [], FISH, FEATHER, GROUNDFOG, CUP3, DRUM3, LID, BALE, REFLECT;
const NB = 20, LEAD = 4, SLOTS = 60;
const fleetPos = (i, t) => { const row = Math.floor(i / 10), x = -20 + (i % 10) * 4.4 + (row ? 2.2 : 0);
  if (t < 5.34) return V(x, 0.35, lerp(-6, -12.5, t / 5.34) - row * 5);                          // the hook: gliding toward the fortress
  if (MOOD(t) === 'day' && t < 38) return Wd.boatHome[i];                                      // moored at the dock (day)
  if (W(t, 14.62, 21.56)) return Wd.boatHome[i];                                                // night at the dock: loading
  if (W(t, 21.56, 24.22)) return V(x, 0.35, lerp(-4, -16, EZ.out((t - 21.56) / 2.66)) - row * 5);           // rowing out into the fog
  if (W(t, 38.96, 45.08)) return V(x, 0.35, lerp(-12, -2, (t - 38.96) / 6.1) - row * 5);           // rowing home at dawn
  return V(x, 0.35, -16 - row * 5); };                                                             // in front of the fortress
const homeOf = (i) => { const side = i < 10 ? -1 : 1, k = i % 5, row = Math.floor((i % 10) / 5); return V(side * (5.2 + k * 5.8), 0.35, 2.5 + row * 3.6); };
function build() {
  Wd = buildWorld(); Wd.boatHome = Array.from({ length: NB }, (_, i) => homeOf(i));
  if (PAINT.on) { const wm = Wd.water.material; wm.color.set(0x2a7d9a); wm.transparent = false; wm.opacity = 1; wm.normalScale.set(0.18, 0.18); wm.clearcoat = 0.25; wm.clearcoatRoughness = 0.3; wm.roughness = 0.22; wm.envMapIntensity = 0.7; }
  SCARE = cardSet(SCARECROW_O, 4, NB * 4, false); ARCH = cardSet(ARCHER_O, 4, 60, false);
  SHADOWS = new THREE.InstancedMesh(SCARE.tpl[0].mesh.geometry, new THREE.MeshBasicMaterial({ map: SCARE.tpl[0].tex, color: 0x05070c, transparent: true, opacity: 0.82, alphaTest: 0.3, depthWrite: false, side: THREE.DoubleSide, fog: false }), 320); SHADOWS.frustumCulled = false; SHADOWS.count = 0; SHADOWS.renderOrder = 4; scene.add(SHADOWS);
  // arrows: shaft + iron head + white fletching, along +z (tip at +z)
  const shaft = new THREE.CylinderGeometry(0.014, 0.014, 0.8, 5).rotateX(Math.PI / 2), head = new THREE.ConeGeometry(0.035, 0.1, 6).rotateX(Math.PI / 2).translate(0, 0, 0.45), f1 = new THREE.PlaneGeometry(0.06, 0.16).rotateY(Math.PI / 2).translate(0, 0, -0.34), f2 = new THREE.PlaneGeometry(0.06, 0.16).rotateY(Math.PI / 2).rotateZ(Math.PI / 2).translate(0, 0, -0.34);
  const col = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), cc = new THREE.Color(c); for (let i = 0; i < n; i++) a.set([cc.r, cc.g, cc.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g.computeVertexNormals(); return g; };
  const AG = mergeGeometries([col(shaft, 0x8a5a2a), col(head, 0x3a3e46), col(f1, 0xf6f2ea), col(f2, 0xd8302a)]), AM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide });
  ARROWS_STUCK = new THREE.InstancedMesh(AG, AM, NB * SLOTS * 2); ARROWS_STUCK.frustumCulled = false; ARROWS_STUCK.count = 0; scene.add(ARROWS_STUCK);
  ARROWS_FLY = new THREE.InstancedMesh(AG, AM, 420); ARROWS_FLY.frustumCulled = false; ARROWS_FLY.count = 0; scene.add(ARROWS_FLY);
  for (let i = 0; i < 3; i++) { const a = new THREE.Mesh(AG, AM); a.scale.setScalar(1.3); scene.add(a); HERO_ARROWS.push(a); }
  ROCKS = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.28, 1), pbr('rock_face', [0.5, 0.5], { tint: '#9a8a7a' }), 40); ROCKS.frustumCulled = false; ROCKS.count = 0; scene.add(ROCKS);
  { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#f2a83a'; g.strokeStyle = '#6a3a1a'; g.lineWidth = 4; g.beginPath(); g.ellipse(56, 32, 40, 18, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(92, 32); g.lineTo(124, 12); g.lineTo(124, 52); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(34, 27, 7, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(32, 27, 3.5, 0, 7); g.fill();
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; FISH = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true })); FISH.scale.set(0.5, 0.25, 1); scene.add(FISH); }
  GROUNDFOG = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.0), new THREE.MeshBasicMaterial({ map: canvasTex(256, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { const x = (i * 53) % w, y = h * 0.3 + (i * 17) % (h * 0.3), r = 14 + (i % 5) * 6; const rg = g.createRadialGradient(x, y, 1, x, y, r); rg.addColorStop(0, 'rgba(255,255,255,0.9)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, w, h); } }), color: 0xb8c6e0, transparent: true, opacity: 0, depthWrite: false, fog: false })); GROUNDFOG.renderOrder = 6; scene.add(GROUNDFOG);
  CUP3 = new THREE.Group(); { CUP3.add(mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.09, 16), std(0xf6f2ea, { r: 0.3 }))); const tea = mesh(new THREE.CircleGeometry(0.06, 16), std(0x6a8a2a), 0, 0.04, 0, false); tea.rotation.x = -Math.PI / 2; CUP3.add(tea); } scene.add(CUP3);
  DRUM3 = new THREE.Group(); { DRUM3.add(mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.32, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xc8202a, roughness: 0.45, side: THREE.DoubleSide }))); const sk = mesh(new THREE.CircleGeometry(0.27, 24), std(0xf6f0e0), 0, 0.16, 0, false); sk.rotation.x = -Math.PI / 2; DRUM3.add(sk); for (const y of [-0.16, 0.16]) DRUM3.add(mesh(new THREE.TorusGeometry(0.28, 0.02, 6, 24), std(0xf2c63a, { m: 0.7 }), 0, y, 0).rotateX(Math.PI / 2)); } scene.add(DRUM3);
  LID = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 28), std(0xd8dce4, { m: 0.7, r: 0.2, e: 0x5a6070, ei: 0.6 })); scene.add(LID);
  BALE = mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.1, 20), new THREE.MeshStandardMaterial({ map: Wd.boats[0].userData.straw.map, roughness: 1, emissive: 0x6a5020, emissiveIntensity: 0.5 })); BALE.rotation.z = Math.PI / 2; scene.add(BALE);
  LANT = new THREE.Group(); { LANT.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 6), std(0x4a2a1a), 0, 0.7, 0)); const gl = mesh(new THREE.SphereGeometry(0.12, 14, 10), std(0xffb050, { e: 0xff9a30, ei: 1.3 }), 0.15, 1.42, 0, false); gl.scale.y = 1.3; LANT.add(gl); LANT.userData.light = new THREE.PointLight(0xffa040, 0, 9, 1.4); LANT.userData.light.position.set(0.15, 1.42, 0); LANT.add(LANT.userData.light); }
  LANT.position.set(-2.35, -0.25, 0.55); Wd.boats[LEAD].add(LANT);
  PALL = [V(-4.5, 4.6, 1), V(4.5, 4.6, 1), V(0, 5.5, -6)].map((p) => { const Lg = new THREE.PointLight(0xffa860, 0, 12, 1.6); Lg.position.copy(PAL).add(p); scene.add(Lg); return Lg; });
  Wd.arrowSign = counterBoard('ARROWS', 2.2, 1.2, '#1f8a7a'); Wd.arrowSign.children.slice(2).forEach((c) => (c.visible = false)); scene.add(Wd.arrowSign);   // a floating counter (no posts through the close-up)
}
// ---- stuck-arrow slots per boat (boat-local), side A faces the fortress (-z), side B the other way ----
const SLOT = []; { let s = 7; const rr = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let b = 0; b < NB; b++) { const L = []; for (let i = 0; i < SLOTS * 2; i++) { const side = i < SLOTS ? -1 : 1; L.push({ x: -2.3 + rr() * 4.6, y: 0.15 + rr() * 1.55, z: side * (0.55 + rr() * 0.4), side, tilt: (rr() - 0.5) * 0.5, yaw: (rr() - 0.5) * 0.5, t: rr() }); } SLOT.push(L); } }
function stuckArrows(t, camPos) { let nA = 0, nB = 0; if (t < 5.34) nA = SLOTS * 0.25 * sstep(4.4, 5.3, t); else if (W(t, 26.9, 38.96)) { nA = SLOTS * sstep(27.2, 31.8, t); nB = SLOTS * sstep(32.6, 38.9, t); } else if (t >= 38.96 && t < 45.08) { nA = SLOTS; nB = SLOTS; }
  let n = 0; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), PP = V(), one = V(1, 1, 1);
  if (nA + nB > 0) for (let b = 0; b < NB; b++) { const boat = Wd.boats[b]; if (camPos && b !== LEAD && boat.position.distanceTo(camPos) < 4.6) continue; boat.updateMatrixWorld(true); for (const s of SLOT[b]) { if ((s.side < 0 && s.t * SLOTS >= nA) || (s.side > 0 && s.t * SLOTS >= nB)) continue; if (b === LEAD && (s.x > (t > 38.96 ? -0.6 : 0.9) || W(t, 32.96, 35.42))) continue; if (W(t, 41.9, 43.44) && (b === LEAD - 1 || b === LEAD + 1 || b === LEAD + 10)) continue; if (W(t, 32.96, 35.42) && b === LEAD + 10) continue;
    E.set(0.42 + s.tilt, (s.side < 0 ? 0 : Math.PI) + s.yaw, 0); Q.setFromEuler(E); PP.set(s.x, s.y, s.z); M.compose(PP, Q, one); M.premultiply(boat.matrixWorld); ARROWS_STUCK.setMatrixAt(n++, M); } }
  ARROWS_STUCK.count = n; ARROWS_STUCK.instanceMatrix.needsUpdate = true; }
// ---- the arrow storm: arcs from the wall into the boats ----
const FLY = []; { let s = 11; const rr = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < 420; i++) FLY.push({ t0: i < 260 ? 26.6 + rr() * 3.4 : 30 + rr() * 8.7, ox: -40 + rr() * 80, b: Math.floor(rr() * NB), dx: (rr() - 0.5) * 4, dz: (rr() - 0.5) * 2, dur: 0.9 + rr() * 0.5 }); }
function flyingArrows(t, camPos) { let n = 0; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), one = V(1, 1, 1), up = V(0, 0, 1);
  if (W(t, 26.4, 38.96) || t < 5.34) for (const a of FLY) { let t0 = a.t0; if (t < 5.34) t0 = 3.6 + (a.t0 - 26.5) * 0.18; const u = (t - t0) / a.dur; if (u < 0 || u > 1) continue;
    const o = V(a.ox, FORT_Y + 1.4, FORT_Z + 0.6), e = fleetPos(a.b, t).clone().add(V(a.dx, 1.2, a.dz)); const h = 6 + Math.abs(a.ox - e.x) * 0.05; const p = o.clone().lerp(e, u); p.y += 4 * h * u * (1 - u);
    if (camPos && p.distanceTo(camPos) < 3.2) continue; const vel = e.clone().sub(o); vel.y += 4 * h * (1 - 2 * u); Q.setFromUnitVectors(up, vel.normalize()); M.compose(p, Q, V(1.7, 1.7, 1.7)); ARROWS_FLY.setMatrixAt(n++, M); if (n >= 420) break; }
  ARROWS_FLY.count = n; ARROWS_FLY.instanceMatrix.needsUpdate = true; }

// =================== FX ===================
PT.feather = canvasTex(64, 64, (g) => { g.fillStyle = '#ffffff'; g.strokeStyle = '#8a8a8a'; g.lineWidth = 2; g.beginPath(); g.ellipse(32, 32, 9, 26, 0.5, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(18, 54); g.lineTo(46, 10); g.stroke(); });
const B = {
  feathers: new Burst({ n: 40, dur: 2.6, life: 1.6, speed: [0.3, 1.0], dir: [0, 1, 0], spread: 1.4, g: -0.6, size: [0.12, 0.22], tex: 'feather', seed: 3 }),
  splash: new Burst({ n: 60, dur: 0.12, life: 1.0, speed: [2.5, 6], dir: [0, 1, 0], spread: 0.6, g: -10, size: [0.12, 0.34], grow: 0.5, tex: 'splash', seed: 7 }),
  splashS: new Burst({ n: 24, dur: 0.08, life: 0.7, speed: [1.5, 3.5], dir: [0, 1, 0], spread: 0.5, g: -10, size: [0.08, 0.2], grow: 0.5, tex: 'splash', seed: 8 }),
  straw: new Burst({ n: 30, dur: 0.1, life: 0.8, speed: [1, 3], dir: [0, 1, 0], spread: 1.2, g: -6, size: [0.05, 0.12], tex: 'confetti', seed: 9 }),
  straw2: new Burst({ n: 18, dur: 0.06, life: 0.6, speed: [1, 2.5], dir: [0, 0.6, -1], spread: 1.0, g: -6, size: [0.04, 0.1], tex: 'confetti', seed: 10 }),
  spark: new Burst({ n: 18, dur: 0.05, life: 0.35, speed: [2, 5], dir: [0, 1, 0], spread: 1.2, g: -8, size: [0.03, 0.08], tex: 'spark', add: true, seed: 11 }),
  smokeL: new Burst({ n: 22, dur: 2.0, life: 2.6, speed: [0.15, 0.45], dir: [0, 1, 0], spread: 0.35, g: 0.25, size: [0.25, 0.5], grow: 2.2, tex: 'smoke', opacity: 0.32, seed: 41 }),
  smokeR: new Burst({ n: 22, dur: 2.0, life: 2.6, speed: [0.15, 0.45], dir: [0, 1, 0], spread: 0.35, g: 0.25, size: [0.25, 0.5], grow: 2.2, tex: 'smoke', opacity: 0.32, seed: 42 }),
  stars: new Burst({ n: 14, dur: 0.05, life: 0.7, speed: [1.2, 2.4], dir: [0, 1, 0], spread: 1.2, g: -3, size: [0.08, 0.16], tex: 'star', add: true, seed: 12 }),
  sweat: new Burst({ n: 10, dur: 0.5, life: 0.5, speed: [1, 2], dir: [0, 1, 0], spread: 1, g: -8, size: [0.05, 0.09], tex: 'bubble', seed: 13 }),
  rings: new Burst({ n: 6, dur: 0.05, life: 0.5, speed: [0, 0.1], dir: [0, 1, 0], spread: 0.1, g: 0, size: [0.4, 0.6], grow: 3, tex: 'bubble', seed: 14 }),
  dust: new Burst({ n: 16, dur: 0.1, life: 0.6, speed: [0.6, 1.5], dir: [0, 0.5, 0], spread: 1.4, g: -1, size: [0.2, 0.4], grow: 1.3, tex: 'smoke', opacity: 0.6, seed: 15 }),
};

// =================== SETUP per frame ===================
function setup(t, camPos) {
  Flat2D.T = t; Flat2D.E = 0; Flat2D.ON = 0; for (const c of PEOPLE) hide(c); setOff(SCARE); setOff(ARCH); SHADOWS.count = 0; ROCKS.count = 0;
  for (const o of [FISH, GROUNDFOG, CUP3, DRUM3, LID, BALE, ...HERO_ARROWS, Wd.arrowSign]) o.visible = false; Wd.decree.visible = false; Wd.daySign.visible = W(t, 12.04, 19.06);
  const mood = MOOD(t), night = mood === 'night';
  const lantOff = W(t, 30.24, 35.42);   // the orbit + explainer shots pass right by the stern: no flare, no blown-out bale
  LANT.userData.light.visible = night && !lantOff; LANT.userData.light.intensity = (t < 5.34 ? 7 : 26) * (1 + 0.08 * Math.sin(t * 9)); LANT.visible = (night || t < 5.34) && !lantOff;
  const inPal = W(t, 5.34, 12.04); PALL.forEach((Lg) => { Lg.visible = inPal; Lg.intensity = 3; }); if (inPal) { R.toneMappingExposure = 0.78; }
  Wd.fortLights.forEach((Lg) => (Lg.visible = night));
  (Wd.flags || []).forEach((f, i) => { f.rotation.y = 0.25 * Math.sin(t * 3 + i); f.scale.x = 1 + 0.06 * Math.sin(t * 7 + i); }); (Wd.gateTorches || []).forEach((T, i) => { T.userData.flame.scale.set(0.55 + 0.08 * Math.sin(t * 15 + i), 0.85 + 0.12 * Math.sin(t * 12 + i), 1); T.userData.flame.visible = night || mood === 'dawn'; });
  Wd.torches.forEach((T, i) => { T.userData.flame.scale.set(0.55 + 0.08 * Math.sin(t * 17 + i), 0.85 + 0.12 * Math.sin(t * 13 + i * 2), 1); T.userData.flame.visible = night || mood === 'dawn'; });
  Wd.fortLights.forEach((L, i) => (L.intensity = night ? 60 * (1 + 0.15 * Math.sin(t * 11 + i)) : 0));
  Wd.fogLayers.forEach((m, i) => { const roll = W(t, 14.62, 17.4) ? sstep(14.62 + i * 0.05, 16.8 + i * 0.05, t) : 1; m.material.opacity = night && t >= 14.62 ? 0.022 * roll : mood === 'dawn' ? 0.01 : 0; m.position.x = Math.sin(t * 0.1 + m.userData.ph) * 6; m.lookAt(camPos.x, m.position.y, camPos.z); });
  // boats: position by the story's clock, bob on the water; the turn-around at 31.8 - 32.5
  const turn = sstep(31.82, 32.46, t), tilt = W(t, 30.24, 32.46) ? -0.26 * sstep(30.5, 31.1, t) * (1 - turn) : W(t, 32.46, 33.5) ? 0.12 * Math.exp(-(t - 32.46) * 3) * Math.cos((t - 32.46) * 9) : 0;
  Wd.boats.forEach((b, i) => { const p = fleetPos(i, t); b.position.set(p.x, p.y + Math.sin(t * 1.6 + i) * 0.05, p.z); const turned = t >= 32.46 && t < 38.96 ? 1 : W(t, 31.82, 32.46) ? turn : 0; b.rotation.set(tilt + Math.sin(t * 1.3 + i * 2) * 0.025, Math.PI * (W(t, 31.82, 38.96) ? clamp((t - 31.82 - (i % 5) * 0.03) / 0.64, 0, 1) : turned) , Math.sin(t * 1.1 + i) * 0.02); });
  stuckArrows(t, camPos); flyingArrows(t, camPos);
  // scarecrows stand in every boat (4 per boat) — grinning, arms out; they 'dance' while the drums bang
  if (t < 5.34 || W(t, 14.62, 45.08)) { const list = []; Wd.boats.forEach((b, i) => { b.updateMatrixWorld(true); [-2.0, -0.9, 0.2, 1.3].forEach((x, j) => { if (i === LEAD && (j === 3 || (W(t, 28.9, 30.3) && j === 2))) return; if (W(t, 19.06, 21.56) && i % 3 === 0 && j > 1) return;
      const w = b.localToWorld(V(x, -0.25, j % 2 ? 0.22 : -0.22)); const dance = 0; list.push({ x: w.x, y: w.y, z: w.z, k: (i + j) % 4, rz: b.rotation.x * 57 * 0.6 + dance * 57 }); }); });
    drawSet(SCARE, camPos, list, (k) => ({ life: 0, armL: [88, 4], armR: [92, -4], face: { eyes: 'dot', mouth: k % 2 ? 'smile' : 'smirk1', brow: 0.3 } })); }
  // archers on the wall at night (drawing / loosing), throwing rocks at the end
  if (W(t, 2.48, 3.98) || W(t, 24.22, 38.96) || t >= 45.08) { const list = []; for (let i = 0; i < 52; i++) { const x = -39 + i * 1.55; if (Math.abs(x - 3.5) < 1.6) continue; list.push({ x, y: FORT_Y, z: FORT_Z - 2.5 - (i % 2) * 0.9, k: i % 4 }); }
    const rocks = t >= 45.08, firing = W(t, 26.14, 38.96); drawSet(ARCH, camPos, list, (k) => ({ life: 0.3, ...(rocks ? { armR: [150 - 110 * Math.max(0, Math.sin(t * 7 + k)), 20], armL: [40, -60], face: { eyes: 'lid', lid: 0.4, lidTilt: -0.4, mouth: 'teeth', brow: -1.1 } }
      : firing ? { armL: [90, 0], armR: [90 + 10 * Math.sin(t * 9 + k), -150 + 60 * Math.max(0, Math.sin(t * 9 + k))], prop: 'bow', propHand: 'L', face: { eyes: 'lid', lid: 0.45, lidTilt: -0.4, mouth: 'flat', brow: -1.0, look: [0, 0.6] } }
      : { armL: [30, -20], armR: [30, -20], prop: 'bow', propHand: 'L', face: { eyes: 'lid', lid: 0.6, mouth: 'line', brow: 0.2, look: [0, 0.7] } }) })); }
  const cr = (pose) => ({ e: 0.7, noIdle: true, noAcc: true, ...pose });
  const onLead = (C, lx, lz = 0) => { const b = Wd.boats[LEAD]; b.updateMatrixWorld(true); const w = b.localToWorld(V(lx, -0.25, lz)); C.place(w.x, w.y, w.z); return w; };

  // ======== 0 - 2.48 HOOK: twenty boats of grinning scarecrows glide through the fog toward the fortress ========
  // ======== 3.98 - 5.34 "and he WANTED them to get shot": the general at the bow, fan up, delighted; an arrow thunks in beside him — thumbs up ========
  if (t < 5.34) { onLead(GEN, 2.05, 0.1); const hit = t > 4.84; act(GEN, { ...keys(t, [[0, { armR: [100, -20], armL: [40, -125] }], [4.86, { armR: [100, -20], armL: [70, -95] }, 0.14, 'back']]), prop: 'fan', propHand: 'R', propFront: true,
      st: hit ? 0.03 * bounce(t, 4.84, 16, 5) : 0, face: hit ? { eyes: 'happy', mouth: 'smile', brow: 0.6 } : t > 4.6 ? { eyes: 'lid', lid: 0.3, mouth: 'smirk1', brow: 0.5, look: [0.9, 0] } : { eyes: 'lid', lid: 0.35, mouth: 'smirk1', brow: 0.4, look: [-0.5, -0.1] } }, camPos); if (GEN.shadow) GEN.shadow.visible = false;
    { const A0 = HERO_ARROWS[0], tg = lead(0.2, 1.0, -0.1)(), src = tg.clone().add(V(-3.0, 1.5, -3.6)), dir = tg.clone().sub(src).normalize(), u = clamp((t - 4.6) / 0.18, 0, 1); A0.visible = t > 4.6; A0.scale.setScalar(1.3); A0.position.copy(src.lerp(tg, u)).addScaledVector(dir, -0.28); A0.lookAt(A0.position.clone().add(dir)); }
    onLead(ROW[0], -1.4, 0.55); act(ROW[0], { ...P('row'), prop: 'paddle', propHand: 'R', face: { eyes: 'lid', lid: 0.4, mouth: 'line', brow: 0.8, look: [-0.8, 0] } }, camPos); if (ROW[0].shadow) ROW[0].shadow.visible = false; }
  // ======== 5.34 - 8.26 THE PALACE: "three days to make a hundred thousand arrows" — the king slams the decree open ========
  // ======== 8.26 - 9.16 "or lose his HEAD": the king slices a finger across his throat; the general's head sinks into his collar ========
  if (W(t, 5.34, 9.16)) { const S = PAL; KING.place(S.x, S.y + 1.42, S.z - 8.15);
    act(KING, { sit: 1, perf: 'boss', perfKeep: W(t, 6.75, 7.75) || t > 8.12 ? 'R' : null, ...keys(t, [[5.34, { armR: [40, -125], armL: [40, -125], lean: -4 }], [6.98, { armR: [150, 20], armL: [40, -125], st: 0.12, lean: 6 }, 0.12, 'back'], [7.62, { armR: [100, -20], armL: [40, -125], st: 0 }, 0.18], [8.26, { armR: [118, -150], armL: [40, -125], lean: 10, st: -0.05 }, 0.08], [8.5, { armR: [118, -112], armL: [40, -125], lean: 14 }, 0.16]]),
      face: faceK(t, [[5.34, { eyes: 'lid', lid: 0.4, mouth: 'smirk1', brow: -0.6, look: [0.5, 0.4] }], [6.98, { eyes: 'lid', lid: 0.3, mouth: 'flat', brow: -1.0, look: [0.6, 0.5] }], [8.26, { eyes: 'lid', lid: 0.45, lidTilt: -0.45, mouth: 'flat', brow: -1.3, look: [0.6, 0.6] }]]) }, camPos); if (KING.shadow) KING.shadow.visible = false;
    Wd.decree.visible = t > 6.7; { const u = EZ.back(clamp((t - 6.85) / 0.3, 0, 1)); Wd.decree.position.set(1.6, 2.85, -7.2); Wd.decree.scale.set(0.85, 0.85 * Math.max(0.02, u), 1); Wd.decree.rotation.set(0, -0.3, 0); }
    GEN.place(S.x + 0.35, S.y + 0.25, S.z - 2.6); const gulp = t > 8.62; act(GEN, { perf: t < 8.26 ? 'listen' : null, perfEvery: 2, kneel: 0.55, armL: [40, -125], armR: [40, -125], prop: 'fan', propHand: 'R', st: gulp ? -0.2 + 0.03 * bounce(t, 8.62, 18, 5) : 0, sx: gulp ? 1.08 : 1, sweat: gulp ? t * 3 : 0,
      face: gulp ? { eyes: 'tiny', mouth: 'wobble', brow: 1.5, look: [0, -0.4] } : t > 6.98 ? { eyes: 'wide', mouth: 'smallO', brow: 1.0, look: [0, -0.7] } : { eyes: 'lid', lid: 0.3, mouth: 'smirk1', brow: 0.3, look: [0, -0.6] } }, camPos);
    RIVAL.place(S.x - 2.4, S.y + 1.0, S.z - 6.6); act(RIVAL, { perf: 'sneaky', perfEvery: 2, armL: [55, -150], armR: [55, -150], rz: 0, face: t > 8.26 ? { eyes: 'lid', lid: 0.45, lidTilt: -0.4, mouth: 'smirk1', brow: -0.9, look: [0.8, 0.5] } : { eyes: 'lid', lid: 0.5, mouth: 'smirk1', brow: -0.5, look: [0.8, 0.3] } }, camPos); }
  // ======== the court (5.34 - 12.04): guards flank the throne, officials line the carpet and react ========
  if (W(t, 5.34, 12.04)) { const S = PAL; GUARDS.forEach((Gd, k) => { const sx = k ? 1 : -1; Gd.place(S.x + sx * 3.25, S.y + 1.0, S.z - 6.3); act(Gd, { life: 0.25, armR: [12, 4], armL: [30, -40], prop: 'spear', propHand: 'R', propFront: true, face: { eyes: 'lid', lid: 0.45, mouth: 'flat', brow: -0.6, look: [-sx * 0.4, 0] } }, camPos); });
    OFFS.forEach((O, k) => { const sx = k % 2 ? 1 : -1, z = [-3.4, -3.4, -1.2, -1.2, 1.0, 1.0][k]; O.place(S.x + sx * (2.55 + (k >> 1) * 0.12), S.y + 0.2, S.z + z); const gasp = W(t, 8.8, 9.4);
      act(O, { life: 0.6, perf: gasp ? null : 'listen', perfEvery: 3, armL: [70, -100], armR: [70, -100], prop: 'tablet', propHand: 'R', propFront: true, lean: 0, st: gasp ? 0.04 : 0, face: gasp ? { eyes: 'wide', mouth: 'o', brow: 1.3, open: true } : t > 9.16 ? { eyes: 'lid', lid: 0.35, mouth: 'line', brow: 0.6, look: [sx * -0.8, 0] } : { eyes: 'lid', lid: 0.45, mouth: 'smirk1', brow: 0.2, look: [0, -0.5] }, open: gasp }, camPos); }); }
  // ======== 9.16 - 12.04 "His rival hid every feather in the kingdom, JUST TO BE SURE": tiptoes off with a bulging feather sack, then plucks the general's own plume ========
  GEN.o.plume = t >= 11.5 && t < 38.96 ? false : '#f6f2ea';
  if (W(t, 9.16, 12.04)) { const S = PAL; GEN.place(S.x + 1.3, S.y + 0.2, S.z + 1.9); const plucked = t > 11.5;
    act(GEN, { perf: plucked ? 'confused' : 'smug', perfEvery: 2, armL: [40, -125], armR: [100, -20], prop: 'fan', propHand: 'R', face: plucked ? { eyes: 'wide', mouth: 'line', brow: 1.2, look: [0, -0.9] } : { eyes: 'lid', lid: 0.35, mouth: 'smirk1', brow: 0.4, look: [0.7, 0] }, st: plucked ? 0.05 * bounce(t, 11.5, 14, 4) : 0 }, camPos);
    const walk = clamp((t - 9.16) / 2.1, 0, 1), rx = lerp(-5.5, 0.55, walk), ph = t * 9; RIVAL.place(S.x + rx, S.y + 0.2, S.z + 1.2);
    act(RIVAL, { perf: t < 11.26 ? 'sneaky' : t > 11.9 ? 'smug' : null, perfKeep: 'R', ...(t < 11.26 ? { legL: [-55 + 45 * Math.sin(ph), -95 + 40 * Math.sin(ph)], legR: [-55 - 45 * Math.sin(ph), -95 - 40 * Math.sin(ph)], armL: [60, -60], armR: [150, 30], st: 0.1 + 0.04 * Math.abs(Math.sin(ph)), rz: 0 } : { armL: [60, -60], armR: [160, 20], st: 0.12, rz: 0 }),
      prop: 'featherSack', propHand: 'L', propFront: true, face: t < 11.26 ? { eyes: 'lid', lid: 0.5, lidTilt: -0.35, mouth: 'grin', brow: -1.0, look: [0.8, 0] } : { eyes: 'lid', lidL: 0.05, lidR: 0.9, mouth: 'grin', brow: 0.8 } }, camPos); }
  // ======== 12.04 - 14.62 "So for two days, he did NOTHING. He went FISHING.": lazing on the dock, hat over his eyes; DAYS LEFT flips 3-2-1; the rival boils ========
  if (W(t, 12.04, 14.62)) { GEN.place(0.4, 1.125, -1.1); act(GEN, { sit: 1, armR: [125, -20], armL: [30, -150], prop: 'rod', propHand: 'R', lean: -8, rz: 0, hatOff: -26, face: { eyes: 'closed', mouth: 'smile', brow: 0.4 }, mark: (t * 1.3) % 1 < 0.5 ? 'z' : 'Z' }, camPos); if (GEN.shadow) GEN.shadow.visible = false;
    Wd.daySign.position.set(1.25, 2.25, -2.3); Wd.daySign.rotation.set(0, -0.2, 0); Wd.daySign.userData.set(t < 12.6 ? '3' : t < 13.3 ? '2' : '1'); Wd.daySign.scale.y = 1 - 0.25 * Math.max(bounce(t, 12.6, 25, 6), bounce(t, 13.3, 25, 6), 0);
    RIVAL.place(-0.75, 1.125, -0.7); act(RIVAL, { perf: 'angry', armL: [40, -150], armR: [40, -150], st: -0.04, steam: 1, tint: ['#e8402a', 0.25], face: { eyes: 'lid', lid: 0.3, lidTilt: -0.5, mouth: 'teeth', brow: -1.4, look: [0.8, 0.5] } }, camPos);
    if (t > 13.9) { FISH.visible = true; const u = clamp((t - 14.0) / 0.55, 0, 1); FISH.position.set(0.9 + u * 0.4, 1.4 + Math.sin(u * Math.PI) * 1.4, -3.2 + u * 1.2); FISH.material.rotation = -u * 3; } }
  // ======== 14.62 - 17.4 "On the third night, a fog rolled in so thick" — it swallows the dock ========
  // ======== 17.4 - 19.06 "you couldn't see your own FEET": he looks down — no feet; pulls a leg up to check, puts it back ========
  if (W(t, 14.62, 19.06)) { GEN.place(0.3, 1.125, -0.8); const check = W(t, 18.2, 18.9);
    act(GEN, { perf: check ? null : 'confused', armL: [40, -125], armR: [100, -20], prop: 'fan', propHand: 'R', ...(check ? { legL: [-80, -10], legR: [0, 0], st: 0.06, rz: -4 } : {}), lean: t > 17.4 ? 18 : 0,
      face: t < 17.4 ? { eyes: 'lid', lid: 0.3, mouth: 'smirk1', brow: 0.6, look: [-0.8, -0.2] } : check ? { eyes: 'wide', mouth: 'smallO', brow: 1.2, look: [0.6, 0.9] } : { eyes: 'tiny', mouth: 'line', brow: 1.3, look: [0, 1] } }, camPos);
    if (t > 17.0) { GROUNDFOG.visible = true; GROUNDFOG.position.set(0.3, 1.125 + 0.3, -0.8 + 0.35); GROUNDFOG.lookAt(camPos.x, GROUNDFOG.position.y, camPos.z); GROUNDFOG.material.opacity = 0.97 * sstep(17.0, 17.4, t) * (1 - sstep(18.7, 18.86, t)); } }
  // ======== 19.06 - 21.56 "He STUFFED every boat with straw soldiers": a rower crams straw into a scarecrow (it puffs up), another one is flung into a boat ========
  if (W(t, 19.06, 21.56)) { SCH.place(-0.6, 1.125, 0.6); const puff = t > 19.2 ? 1 + 0.35 * sstep(19.2, 19.5, t) + 0.12 * bounce(t, 19.5, 16, 4) : 1;
    act(SCH, { armL: [88, 4], armR: [92, -4], sx: puff, st: (puff - 1) * -0.3, face: t > 19.5 ? { eyes: 'dot', mouth: 'bigsmile', brow: 0.6 } : { eyes: 'dot', mouth: 'line', brow: 0 } }, camPos);
    ROW[0].place(0.5, 1.125, 0.9); act(ROW[0], { armL: [95, -10], armR: [95, -10], prop: 'sack', propHand: 'R', lean: 18, st: -0.1 * Math.abs(Math.sin(t * 10)), face: { eyes: 'squeeze', mouth: 'teeth', brow: -0.8 } }, camPos);
    const fl = clamp((t - 20.3) / 0.7, 0, 1), s0 = V(1.0, 1.125, 2.6), e0 = V(4.6, 0.25, 2.6); SC2.place(lerp(s0.x, e0.x, fl), lerp(s0.y, e0.y, fl) + Math.sin(fl * Math.PI) * 1.4, lerp(s0.z, e0.z, fl));
    act(SC2, { armL: [150, 10], armR: [150, 10], rz: -fl * 300, face: { eyes: fl > 0 && fl < 1 ? 'tiny' : 'dot', mouth: fl > 0 && fl < 1 ? 'o' : 'grin', brow: 0.8 } }, camPos);
    ROW[1].place(1.8, 1.125, 2.9); act(ROW[1], { ...keys(t, [[19.06, { armL: [60, -20], armR: [60, -20] }], [20.1, { armL: [20, 40], armR: [20, 40], lean: 20, st: -0.12 }, 0.15], [20.3, { armL: [170, 10], armR: [170, 10], lean: -12, st: 0.15 }, 0.08, 'out'], [20.9, { armL: [40, -125], armR: [40, -125], st: 0 }, 0.2]]), face: t < 20.3 ? { eyes: 'squeeze', mouth: 'teeth', brow: -0.8 } : { eyes: 'happy', mouth: 'smile', brow: 0.6 } }, camPos); }
  // ======== 21.56 - 24.22 "rowed toward the enemy, and started banging DRUMS": rowers in sync; the general beats a little drum with his fan ========
  if (W(t, 21.56, 24.22)) { onLead(GEN, 1.9, 0.2); const drum = t > 22.86, hit = drum ? Math.abs(Math.sin(t * 9)) : 0;
    act(GEN, { perf: 'cheer', armR: drum ? [lerp(60, 130, hit), -20] : [100, -20], armL: [40, -125], prop: 'fan', propHand: 'R', propFront: true, st: drum ? -0.05 * (1 - hit) : 0, face: drum ? { eyes: 'closed', mouth: 'grin', brow: 0.6 } : { eyes: 'lid', lid: 0.35, mouth: 'smirk1', brow: 0.4, look: [-0.8, 0] } }, camPos); if (GEN.shadow) GEN.shadow.visible = false;
    if (drum) { DRUM3.visible = true; const w = Wd.boats[LEAD].localToWorld(V(1.55, 0.25, 0.45)); DRUM3.position.copy(w); toCamObj(DRUM3, 0.3, camPos); }
    ROW.forEach((R2, i) => { onLead(R2, -1.6 + i * 1.0, i % 2 ? 0.55 : -0.55); const ph = t * 6; act(R2, { armL: [70 + 40 * Math.sin(ph), 20], armR: [70 + 40 * Math.sin(ph), 20], prop: 'paddle', propHand: 'R', lean: 12 * Math.sin(ph), st: 0.04 * Math.sin(ph), face: { eyes: 'squeeze', mouth: 'teeth', brow: -0.6 } }, camPos); if (R2.shadow) R2.shadow.visible = false; }); }
  // ======== 24.22 - 27.06 the WALL: the commander squints at shadows in the fog… "FIRE EVERYTHING!" (his line: lip-sync, stretched tall, sword up) ========
  if (W(t, 24.22, 27.06) || W(t, 35.42, 38.96)) { CMD.place(3.5, FORT_Y, FORT_Z - 2.6); const fire = t >= 26.14 && t < 27.06, see = t >= 35.42;
    const pose = fire ? { armR: [168, 10], armL: [120, -20], prop: 'sword', propHand: 'R', propFront: true, st: 0.22 + 0.05 * bounce(t, 26.14, 14, 3), lean: -8 } : see ? { armL: [40, -125], armR: [95, -150], turn: -0.6, st: t > 37.9 ? 0.2 * sstep(37.9, 38.05, t) : 0 } : { armR: [100, -150], armL: [40, -125], lean: 16, turn: -0.5 };
    act(CMD, { perf: fire || t > 37.9 ? null : see ? 'panic' : 'confused', ...pose, open: fire, face: fire ? lip(t, { eyes: 'tiny', brow: -1.6 }) : see ? (t > 37.9 ? { eyes: 'tiny', mouth: 'scream', brow: 1.7 } : { eyes: 'lid', lid: 0.55, squint: 0.3, mouth: 'line', brow: -0.8, look: [-0.9, 0.5] }) : { eyes: 'lid', lid: 0.7, squint: 0.35, mouth: 'flat', brow: -1.2, look: [-0.9, 0.6] } }, camPos); }
  // ======== 29.0 - 30.24 "thunk, THUNK, THUNK": three arrows hit the hero scarecrow — its grin gets bigger each time; the general sips tea beside it ========
  if (W(t, 28.9, 30.3)) { const sw = onLead(SCH, 0.2, -0.3); const hits = [29.0, 29.3, 29.76].filter((h) => t >= h).length;
    act(SCH, { armL: [88, 4], armR: [92, -4], st: 0.08 * Math.max(bounce(t, 29.0, 22, 6), bounce(t, 29.3, 22, 6), bounce(t, 29.76, 22, 6), 0), open: hits >= 3, face: { eyes: 'dot', mouth: ['smirk1', 'smile', 'smile', 'bigsmile'][hits], brow: 0.3 + hits * 0.3 } }, camPos); if (SCH.shadow) SCH.shadow.visible = false;
    [29.0, 29.3, 29.76].forEach((h, i) => { const a = HERO_ARROWS[i]; if (t < h - 0.12) return; a.visible = true; const tgt = SCH.pos.clone().add(V(-0.2 + i * 0.2, 0.72 + i * 0.13, 0)); const u = clamp((t - (h - 0.12)) / 0.12, 0, 1); const from = tgt.clone().add(V(2.6, 1.4, -1.2)); a.position.copy(from).lerp(tgt, u); a.lookAt(tgt.clone().add(tgt.clone().sub(from).normalize())); toCamObj(a, 0.05, camPos); if (u >= 1) a.position.add(V(0, 0, 0)); });
    onLead(GEN, 1.4, -0.05); act(GEN, { armR: [120, -150], armL: [40, -125], face: { eyes: 'closed', mouth: 'smile', brow: 0.5 } }, camPos); if (GEN.shadow) GEN.shadow.visible = false; CUP3.visible = true; CUP3.position.copy(GEN.toWorld(GEN.handR)); toCamObj(CUP3, 0.12, camPos); }
  // ======== 30.24 - 32.96 "When one side got too HEAVY, he just TURNED the boats around": the boat heels over, rowers slide; one fan-tap and it spins ========
  if (W(t, 30.24, 32.96)) { onLead(GEN, 1.0, 0.45); const spin = W(t, 31.82, 32.46);
    act(GEN, { perf: t < 31.5 ? 'scared' : t > 31.9 ? 'smug' : null, ...(t < 31.6 ? { armL: [40, -125], armR: [100, -20], rz: -8, face: { eyes: 'lid', lid: 0.3, mouth: 'line', brow: 1.0, look: [-0.6, 0.6] } } : { armR: [95, 0], armL: [40, -125], lean: 10, face: { eyes: 'lid', lid: 0.4, mouth: 'smirk1', brow: 0.6, look: [-0.8, 0] } }), prop: 'fan', propHand: 'R', propFront: true }, camPos); if (GEN.shadow) GEN.shadow.visible = false;
    ROW.forEach((R2, i) => { const slide = t < 31.82 ? -0.45 * sstep(30.6, 31.2, t) : 0; onLead(R2, -1.8 + i * 1.0, -0.2 + slide); act(R2, { armL: [150, 20], armR: [150, 20], rz: t < 31.82 ? 22 * sstep(30.6, 31.2, t) : spin ? 40 * Math.sin(t * 25 + i) : 0, face: spin || t > 32.46 ? { eyes: 'tiny', mouth: 'wobble', brow: 1.4, look: [Math.sin(t * 20 + i), 0] } : { eyes: 'wide', mouth: 'o', brow: 1.3 } }, camPos); if (R2.shadow) R2.shadow.visible = false; }); }
  // ======== 32.96 - 35.42 "straw doesn't STOP an arrow. It CATCHES it.": an arrow PINGS off a pot lid… the next one sinks into a straw bale and stays ========
  if (W(t, 32.96, 35.42)) { const b = Wd.boats[LEAD], bp = b.position; ROW[0].place(bp.x - 1.4, bp.y - 0.25, bp.z - 0.4); act(ROW[0], { armL: [90, -10], armR: [90, -10], face: t > 33.8 ? { eyes: 'squeeze', mouth: 'teeth', brow: 1.0 } : { eyes: 'wide', mouth: 'line', brow: 1.0, look: [0, -0.4] } }, camPos); if (ROW[0].shadow) ROW[0].shadow.visible = false;
    LID.visible = true; const hp = ROW[0].toWorld(ROW[0].handR); LID.position.copy(hp).add(V(0.15, 0.2, -0.15)); LID.rotation.set(Math.PI / 2 - 0.75 + 0.4 * bounce(t, 33.8, 30, 6), 0.6, 0); toCamObj(LID, 0.15, camPos);
    BALE.visible = true; BALE.position.copy(bp).add(V(0.6, 0.0, -0.7)); BALE.rotation.set(0, 0, Math.PI / 2);
    const a0 = HERO_ARROWS[0], a1 = HERO_ARROWS[1]; a0.visible = t > 33.5; { const u = clamp((t - 33.5) / 0.3, 0, 1), tg = LID.position.clone(); const f0 = tg.clone().add(V(2.8, 1.3, -0.6)); if (u < 1) { a0.position.copy(f0).lerp(tg, u); a0.lookAt(tg.clone().add(tg.clone().sub(f0).normalize())); } else { const d = t - 33.8; a0.position.copy(tg).add(V(1.6 * d, 2.0 * d - 4 * d * d, -0.6 * d)); a0.rotation.set(d * 9, d * 4, 0); } }
    a1.visible = t > 34.36; a1.scale.setScalar(1.7); { const u = clamp((t - 34.36) / 0.3, 0, 1), tg = BALE.position.clone().add(V(0, 0.12, -0.62)); const f1 = tg.clone().add(V(-2.6, 1.3, -0.9)); a1.position.copy(f1).lerp(tg, u); a1.lookAt(tg.clone().add(tg.clone().sub(f1).normalize())); BALE.scale.set(1, 1 + 0.06 * bounce(t, 34.66, 30, 5), 1); } }
  // ======== 35.42 - 38.96 "in fog, twenty scarecrows look like TWENTY THOUSAND men": the shadows in the fog multiply… the commander's jaw drops ========
  if (W(t, 35.42, 38.96)) { const n = Math.round(lerp(20, 320, sstep(36.3, 38.3, t))); let k = 0; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), one = V(1, 1, 1);
    for (let i = 0; i < n; i++) { const a = (i * 137.5) % 360, x = -40 + ((i * 53) % 80) + Math.sin(a) * 1.5, z = -14 - ((i * 31) % 16), s = 2.6 + (i % 5) * 0.5; Q.setFromAxisAngle(V(0, 1, 0), Math.atan2(camPos.x - x, camPos.z - z)); M.compose(V(x, 0.2, z), Q, V(s, s, 1)); SHADOWS.setMatrixAt(k++, M); }
    SHADOWS.count = k; SHADOWS.instanceMatrix.needsUpdate = true; }
  // ======== 38.96 - 41.9 SUNRISE: the boats row home bristling like porcupines; the ARROWS counter spins up to 112,000 ========
  if (W(t, 38.96, 43.44)) { Wd.arrowSign.visible = true; const b = Wd.boats[LEAD]; b.updateMatrixWorld(true); Wd.arrowSign.position.copy(b.localToWorld(V(1.3, 2.95, 0.3))); Wd.arrowSign.scale.setScalar(1.0); Wd.arrowSign.lookAt(camPos.x, Wd.arrowSign.position.y, camPos.z);
    const v = Math.round(112000 * EZ.out(clamp((t - 39.3) / 1.3, 0, 1))); Wd.arrowSign.userData.set(v.toLocaleString('en-US')); }
  // ======== 41.9 - 43.44 "THANKS FOR THE ARROWS!" (his line: lip-sync) — waving the fan at the fortress ========
  if (W(t, 38.96, 43.44)) { onLead(GEN, 1.9, 0.2); const yell = t >= 42.3; act(GEN, { perf: yell ? null : 'cheer', ...(yell ? { armR: [132 + 14 * Math.sin(t * 16), 30 + 15 * Math.sin(t * 16)], armL: [70, -95], st: 0.12, lean: -6, propBack: true } : { armR: [100, -20], armL: [40, -125], propFront: true }), prop: 'fan', propHand: 'R',
      open: yell, face: yell ? lip(t, { eyes: 'happy', brow: 0.9 }) : { eyes: 'lid', lid: 0.3, mouth: 'grin', brow: 0.7, look: [-0.8, 0] } }, camPos); if (GEN.shadow) GEN.shadow.visible = false; }
  // ======== 43.44 - 45.08 "His rival FAINTED.": he sees the porcupine boats — stiff as a plank, he topples backwards off the dock — SPLASH ========
  if (W(t, 43.44, 45.08)) { const fall = sstep(44.06, 44.42, t), drop = t > 44.42 ? Math.min(1.6, (t - 44.42) * 4) : 0; RIVAL.place(1.25 + 0.9 * fall, 1.125 - drop, 0.9);
    act(RIVAL, { perf: t < 43.6 ? 'scared' : null, armL: t > 44.06 ? [10, 0] : [150, 10], armR: t > 44.06 ? [10, 0] : [150, 10], st: t < 44.06 ? 0.25 * sstep(43.6, 43.8, t) : 0.08, rz: 96 * fall, face: t < 44.06 ? { eyes: 'tiny', mouth: 'scream', brow: 1.7 } : { eyes: 'closed', mouth: 'line', brow: 1.0 } }, camPos); if (RIVAL.shadow) RIVAL.shadow.visible = drop < 0.3; }
  // ======== 45.08 - 48.06 "the next battle THROWING ROCKS": no arrows left — the archers hurl stones; one bonks the commander ========
  if (t >= 45.08) { CMD.place(3.5, FORT_Y, FORT_Z - 2.6); const bonk = t > 47.14; act(CMD, { perf: bonk ? null : 'angry', perfKeep: 'R', ...(bonk ? { armL: [60, -60], armR: [60, -60], st: -0.32 + 0.1 * bounce(t, 47.2, 16, 4), sx: 1.15 } : { armR: [160 - 120 * Math.max(0, Math.sin(t * 6)), 20], armL: [40, -60], lean: 6 }),
      face: bonk ? { eyes: 'tiny', mouth: 'wobble', brow: 1.4, look: [Math.sin(t * 14) * 0.9, -0.5] } : { eyes: 'lid', lid: 0.45, lidTilt: -0.4, mouth: 'teeth', brow: -1.2, look: [0, 0.5] } }, camPos);
    const M = new THREE.Matrix4(), one = V(1, 1, 1), Q = new THREE.Quaternion(); let n = 0; for (let i = 0; i < 26; i++) { const t0 = 45.2 + i * 0.11, u = (t - t0) / 1.2; if (u < 0 || u > 1) continue; const ox = -30 + (i * 23) % 60, o = V(ox, FORT_Y + 1.4, FORT_Z + 0.4), e = V(ox * 0.7, -0.5, FORT_Z + 12 + (i % 5) * 2); const p = o.clone().lerp(e, u); p.y += 5 * u * (1 - u) * 2; Q.setFromEuler(new THREE.Euler(u * 6, u * 4, 0)); M.compose(p, Q, one); ROCKS.setMatrixAt(n++, M); }
    if (t > 46.9) { const u = clamp((t - 46.9) / 0.25, 0, 1), hd = CMD.headWorld().add(V(0, 0.4, 0)); const p = hd.clone().add(V(2.5 * (1 - u), 2.2 * (1 - u) + Math.sin(u * Math.PI) * 0.6, 0)); if (t > 47.15) p.copy(hd).add(V(0.5 * (t - 47.15), -2 * (t - 47.15) ** 2 + 0.6 * (t - 47.15), 0.3)); M.compose(p, Q, V(1.4, 1.4, 1.4)); ROCKS.setMatrixAt(n++, M); }
    ROCKS.count = n; ROCKS.instanceMatrix.needsUpdate = true; }
}
function fx(t) {
  if (Wd.incense) { const inPal = W(t, 5.34, 12.04); Wd.incense.forEach((B2, k) => { const o = B2.getWorldPosition(V()).add(V(0, 1.15, 0)); (k ? B.smokeR : B.smokeL).update(t, 5.34, o, 2.0, inPal); }); (Wd.shafts || []).forEach((sh, k) => (sh.material.opacity = 0.42 + 0.12 * Math.sin(t * 0.8 + k))); }
  B.feathers.update(t, 9.4, () => RIVAL.toWorld(RIVAL.handL || [0, 0]).add(V(0, 0.2, 0)), 0, W(t, 9.4, 12.04));
  B.straw.update(t, 19.3, () => SCH.pos.clone().add(V(0.4, 1.2, 0)), 0, W(t, 19.3, 20.2)); B.splashS.update(t, 21.0, V(4.6, 0.2, 2.6), 0, W(t, 21.0, 21.56));
  B.splashS.update(t, 14.1, V(1.0, 0.1, -3.2), 0, W(t, 14.05, 14.62));
  for (const [h, b] of [[29.0, 0], [29.3, 1], [29.76, 2]]) if (W(t, h, h + 0.5)) B.straw2.update(t, h, () => SCH.pos.clone().add(V(-0.2 + b * 0.2, 0.72 + b * 0.13, 0)), 0, true);
  B.spark.update(t, 33.8, () => LID.position.clone(), 0, W(t, 33.8, 34.3)); B.straw2.update(t, 34.66, () => BALE.position.clone().add(V(0, 0.1, -0.4)), 0, W(t, 34.66, 35.3));
  B.splash.update(t, 44.48, V(2.7, 0.1, 0.9), 0, W(t, 44.48, 45.08)); B.stars.update(t, 47.15, () => CMD.headWorld().add(V(0, 0.2, 0)), 0.45, t > 47.15);
  B.sweat.update(t, 8.5, () => GEN.headWorld().add(V(0, 0.15, 0)), 0.5, W(t, 8.5, 9.16)); B.dust.update(t, 47.15, () => CMD.headWorld().add(V(0, 0.4, 0)), 0, W(t, 47.15, 47.8));
}

// =================== CAMERA (a travelling camera; cuts only on new beats) ===================
const CINE = new Cine({ blend: 0.6 });
const shot = (t0, t1, o) => CINE.shot(t0, t1, { cut: true, ease: 'inOut', shake: 0.03, push: 1.15, ...o });
const pov = (t0, t1, from, at, o = {}) => shot(t0, t1, { rig: 'pov', from, at, fov: 40, push: 1.04, drift: [0.012, -0.008], ...o });
const L = (a, b, t0, t1, e = 'io') => (t) => a.clone().lerp(b, EZ[e](clamp((t - t0) / (t1 - t0), 0, 1)));
const lead = (x, y, z) => () => { const b = Wd.boats[LEAD]; b.updateMatrixWorld(true); return b.localToWorld(V(x, y, z)); };
const head = (C, dy = -0.3) => () => C.headWorld().add(V(0, dy, 0));
const fly = (keys) => (t) => { const P = keys.map(([, v]) => (typeof v === 'function' ? v(t) : v)); let i = 0; while (i < keys.length - 2 && t >= keys[i + 1][0]) i++;
  const u = clamp((t - keys[i][0]) / (keys[i + 1][0] - keys[i][0]), 0, 1), u2 = u * u, u3 = u2 * u, p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
  return V().addScaledVector(p0, -0.5 * u3 + u2 - 0.5 * u).addScaledVector(p1, 1.5 * u3 - 2.5 * u2 + 1).addScaledVector(p2, -1.5 * u3 + 2 * u2 + 0.5 * u).addScaledVector(p3, 0.5 * u3 - 0.5 * u2); };
const bz = (t) => fleetPos(LEAD, t).z;
const bw = (x, y, z) => () => Wd.boats[LEAD].position.clone().add(V(x, y, z));   // world offset from the lead boat (ignores its spin)
function camera() {
  const S = PAL, LK = (a, b, t0, t1) => (t) => lead(...a)().lerp(lead(...b)(), sstep(t0, t1, t));
  pov(0, 5.34, fly([[0, V(-10, 10, 4)], [1.8, V(-6, 7, -5)], [3.4, V(-1.5, 4.0, -12.5)], [3.98, V(2.4, 2.6, -18.6)], [5.34, V(1.3, 1.95, -18.6)]]), fly([[0, V(-3, 1.5, -18)], [1.8, V(-1, 4, -30)], [3.4, V(0, 6.5, -38)], [3.98, V(-0.4, 2.0, -16)], [5.34, V(-0.35, 1.75, -15.9)]]), { fov: 44, push: 1.0, zoomK: [[4.7, 1.15, 0.08]] });   // HOOK: one flight
  pov(5.34, 8.26, fly([[5.34, V(S.x + 2.4, S.y + 1.2, S.z + 4.5)], [6.9, V(S.x + 1.4, S.y + 2.2, S.z + 0.4)], [8.26, V(S.x - 0.3, S.y + 2.9, S.z - 4.0)]]), fly([[5.34, V(S.x, S.y + 2.4, S.z - 8)], [6.9, V(S.x + 0.5, S.y + 3.0, S.z - 7.8)], [8.26, V(S.x + 0.6, S.y + 3.0, S.z - 7.6)]]), { fov: 44, push: 1.0 });   // arc in on the throne + decree
  pov(8.26, 9.16, (t) => { const a = lerp(0.35, -0.3, (t - 8.26) / 0.9); return head(GEN, -0.4)().add(V(Math.sin(a) * 2.0, 0.1, Math.cos(a) * 2.0)); }, head(GEN, -0.4), { fov: 32, push: 1.0, zoomK: [[8.5, 1.3, 0.06]] });   // or lose his HEAD (orbit + crash zoom)
  pov(9.16, 12.04, (t) => { const rx = lerp(-5.5, 0.55, clamp((t - 9.16) / 2.1, 0, 1)); return V(S.x + rx + 1.3, S.y + 1.7, S.z + 6.6 - 1.0 * sstep(11.0, 12.04, t)); }, (t) => V(S.x + lerp(-5.5, 0.55, clamp((t - 9.16) / 2.1, 0, 1)) + 0.6, S.y + 1.6, S.z + 1.4), { fov: 44, push: 1.0, zoomK: [[11.5, 1.12, 0.1]] });   // truck along with the tiptoeing rival
  pov(12.04, 14.62, (t) => { const a = lerp(0.75, 0.2, (t - 12.04) / 2.58); return V(0.3 + Math.sin(a) * 4.3, 2.15, -1.0 + Math.cos(a) * 4.3); }, () => V(0.1, 1.9, -1.0), { fov: 48, push: 1.0 });   // orbit round the lazy fisherman
  pov(14.62, 19.06, fly([[14.62, V(9, 4.5, 11)], [16.8, V(4.6, 2.7, 5.6)], [17.4, V(3.0, 2.1, 3.3)], [19.06, V(2.1, 1.8, 2.1)]]), fly([[14.62, V(0, 1.4, -1.5)], [17.4, V(0.3, 1.6, -0.8)], [19.06, V(0.3, 1.55, -0.8)]]), { fov: 44, push: 1.0 });   // the fog rolls in… no feet
  pov(19.06, 21.56, (t) => V(-3.2, 2.3, 5.6).lerp(V(0.6, 1.9, 5.4), sstep(19.06, 21.56, t)), (t) => V(1.4, 1.5, 1.6).lerp(V(3.2, 1.1, 2.6), sstep(20.25, 20.9, t)), { fov: 46, push: 1.0 });   // truck right with the flung scarecrow
  pov(21.56, 27.06, fly([[21.56, V(-1.2, 1.9, 0.8)], [23.4, (t) => V(0.0, 2.3, bz(t) + 5.3)], [24.6, V(6, 5.5, -22)], [25.7, V(7.6, FORT_Y + 2.8, -32)], [26.14, V(6.0, FORT_Y + 2.1, -35.6)], [27.06, V(5.5, FORT_Y + 2.0, -36.2)]]),
    fly([[21.56, (t) => fleetPos(LEAD, t).clone().add(V(0.6, 0.9, 0))], [22.0, head(GEN, -0.35)], [23.4, head(GEN, -0.35)], [24.6, V(4, 7, -36)], [25.7, head(CMD, -0.25)], [27.06, head(CMD, -0.25)]]), { fov: 42, push: 1.0, zoomK: [[22.86, 1.1, 0.08], [26.14, 1.35, 0.06]] });   // row → rise → FIRE EVERYTHING!
  pov(27.06, 30.24, fly([[27.06, V(6.8, FORT_Y + 4.2, -33.5)], [28.0, V(4.5, FORT_Y + 0.5, -27)], [28.9, lead(1.0, 1.5, -3.4)], [30.24, lead(0.5, 1.4, -2.6)]]), fly([[27.06, V(-2, 0.6, -18)], [28.0, V(-2, 1, -17)], [28.9, lead(0.4, 1.05, -0.3)], [30.24, lead(0.4, 1.05, -0.3)]]), { fov: 44, push: 1.0, zoomK: [[29.3, 1.08, 0.06], [29.76, 1.16, 0.06]] });   // arrows rain… thunk thunk THUNK
  pov(30.24, 32.96, (t) => { const a = lerp(0.85, -0.55, sstep(30.24, 32.96, t)); return bw(0.2, 0.55, 0)().add(V(Math.sin(a) * 5.6, 2.4, Math.cos(a) * 5.6)); }, bw(0.2, 0.55, 0), { fov: 46, push: 1.0 });   // orbit while the boat heels and spins
  pov(32.96, 35.42, (t) => bw(-1.1, 1.6, -4.4)().lerp(bw(2.4, 1.4, -3.8)(), sstep(34.0, 34.5, t)).add(V(0, -0.1 * (t - 32.96), 0.3 * (t - 32.96))), (t) => bw(-1.3, 0.9, -0.4)().lerp(bw(0.6, 0.35, -0.7)(), sstep(34.0, 34.5, t)), { fov: 44 });   // ping vs. catch
  pov(35.42, 38.96, (t) => L(V(5.6, FORT_Y + 2.3, FORT_Z - 8.6), V(4.6, FORT_Y + 2.7, FORT_Z - 7.4), 35.42, 37.9)(t).lerp(V(4.2, FORT_Y + 2.0, FORT_Z - 4.6), EZ.out(clamp((t - 37.86) / 0.22, 0, 1))), (t) => V(3, 2.4, -13).lerp(head(CMD, -0.15)(), EZ.out(clamp((t - 37.84) / 0.2, 0, 1))), { fov: 54, push: 1.0, zoomK: [[37.95, 1.25, 0.06]] });   // over the shoulder into the fog… CRASH-dolly onto his face (the army behind him)   // crane over the commander's shoulder into the fog
  pov(38.96, 43.44, fly([[38.96, (t) => V(-10, 7, bz(t) + 9)], [40.6, (t) => V(-4, 4.2, bz(t) + 6)], [41.9, (t) => V(-0.4, 2.1, bz(t) + 3.4)], [43.44, (t) => V(-0.45, 1.95, bz(t) + 2.8)]]),
    fly([[38.96, (t) => fleetPos(LEAD, t).clone().add(V(1, 1, 0))], [40.6, (t) => fleetPos(LEAD, t).clone().add(V(1, 1.2, 0))], [41.9, head(GEN, -0.3)], [43.44, head(GEN, -0.3)]]), { fov: 40, push: 1.0 });   // sunrise fleet → THANKS FOR THE ARROWS!
  pov(43.44, 45.08, (t) => V(lerp(0.2, 0.6, sstep(43.44, 45.08, t)), 2.0 - 0.35 * sstep(43.44, 44.06, t) + 1.9 * sstep(44.06, 44.8, t), lerp(5.4, 4.7, sstep(43.44, 45.08, t))), (t) => V(lerp(1.7, 2.3, sstep(44.06, 44.7, t)), lerp(1.6, 0.15, sstep(44.06, 44.7, t)), 0.9), { fov: 46, push: 1.0 });   // follow the fall to the SPLASH
  pov(45.08, 48.2, (t) => L(V(12, 3.5, FORT_Z + 18), V(5.8, FORT_Y + 2.1, FORT_Z + 2.6), 45.08, 46.9, 'out')(t).add(V(-0.6, 0.1, -2.2).multiplyScalar(Math.max(0, t - 46.9) ** 1.3)), (t) => V(3.5, FORT_Y + 1.2, FORT_Z - 2).lerp(CMD.headWorld().add(V(0, -0.2, 0)), sstep(45.5, 46.9, t)), { fov: 44, zoomK: [[47.15, 1.3, 0.06]] });   // throwing rocks — BONK
}


// =================== REFERENCE-STYLE CAMERA (test 0-15 s): one clean shot per line, slow push, telephoto + DOF, soft dissolves ===================
const CINE2 = new Cine({ blend: 0.6 });
const sh2 = (t0, t1, from, at, o = {}) => CINE2.shot(t0, t1, { rig: 'pov', cut: true, ease: 'inOut', shake: 0, from, at, fov: 34, push: 1.05, drift: [0.006, -0.004], ...o });
function camera2() { const S = PAL;
  sh2(0, 2.1, (t) => V(-17.5, 1.5, -21).lerp(V(-15.5, 1.4, -19.5), sstep(0, 2.1, t)), (t) => fleetPos(LEAD, t).clone().add(V(-2.5, 0.9, 0)), { fov: 32, ap: 0.008 });   // the fleet glides past, low on the water
  sh2(2.1, 3.95, (t) => fleetPos(LEAD, t).clone().add(V(-0.8, 1.15, 5.2)), () => V(0, 7.5, FORT_Z + 2), { fov: 34, push: 1.06, ap: 0.010 });   // …toward the enemy fortress (boats soft in front)
  sh2(3.95, 5.34, () => lead(3.9, 1.55, 2.3)(), head(GEN, -0.35), { fov: 34, push: 1.06, ap: 0.014 });   // the general at the bow: he WANTED them shot
  sh2(5.34, 6.95, () => V(S.x, S.y + 1.55, S.z + 8.5), () => V(S.x, S.y + 2.0, S.z - 6.5), { fov: 34, push: 1.07, ap: 0.006 });   // the throne hall, straight down the carpet
  sh2(6.95, 8.2, () => V(S.x + 0.75, S.y + 2.3, S.z - 2.4), () => V(S.x + 0.75, S.y + 2.45, S.z - 7.9), { fov: 52, push: 1.05, ap: 0.008 });   // the king + the decree
  sh2(8.2, 9.1, () => head(GEN, -0.12)().add(V(0.15, 0.05, 1.9)), head(GEN, -0.12), { fov: 30, push: 1.08, ap: 0.016 });   // or lose his head: the gulp
  sh2(9.1, 11.2, (t) => V(S.x + lerp(-5.5, 0.55, clamp((t - 9.16) / 2.1, 0, 1)) + 0.4, S.y + 1.5, S.z + 6.8), (t) => V(S.x + lerp(-5.5, 0.55, clamp((t - 9.16) / 2.1, 0, 1)), S.y + 1.35, S.z + 1.2), { fov: 36, push: 1.0, ap: 0.012 });   // the rival tiptoes with the feather sack
  sh2(11.2, 12.04, () => V(S.x + 0.95, S.y + 1.75, S.z + 5.6), () => V(S.x + 0.95, S.y + 1.65, S.z + 1.5), { fov: 34, push: 1.06, ap: 0.012 });   // …and plucks the general's own feather
  sh2(12.04, 13.75, (t) => V(3.4, 1.7, 3.6).lerp(V(2.7, 1.7, 2.8), sstep(12.04, 13.75, t)), () => V(0.0, 1.55, -0.9), { fov: 36, push: 1.0, ap: 0.012 });   // two days of nothing on the dock
  sh2(13.75, 14.7, () => head(GEN, -0.3)().add(V(1.7, -0.1, 2.5)), head(GEN, -0.45), { fov: 34, push: 1.05, ap: 0.014 }); }   // fishing
const shotCam2 = dynamicCam(CINE2); let LAST = null;
const camOf2 = (i, t) => { const c = shotCam2(i, t); LAST = { c, i }; return c; };
// =================== DYNAMIC CAMERA RAIL ===================
const shotCam = dynamicCam(CINE);
const WHIP = [5.34, 12.04, 14.62, 38.96];   // whip-pans ONLY where the place or the time of day jumps (into / out of the palace, night falls, sunrise)
// everywhere else the SAME camera flies on to the next subject: a fast curved move (through a 'via' point that clears walls and people)
const MOVE = { '8.26': { d: 0.42, via: () => V(PAL.x - 1.7, PAL.y + 2.5, PAL.z - 2.2) }, '9.16': { d: 0.5, via: () => V(PAL.x - 1.8, PAL.y + 3.1, PAL.z + 3.0) },
  '19.06': { d: 0.55, via: () => V(-0.6, 3.3, 3.4) }, '21.56': { d: 0.55, via: 'up' }, '27.06': { d: 0.55 }, '30.24': { d: 0.5, via: () => bw(2.5, 3.6, 1.0)() },
  '32.96': { d: 0.55, via: () => bw(-3.5, 3.8, 0)() }, '35.42': { d: 0.8, via: () => V(5.5, FORT_Y + 6, FORT_Z + 2) }, '37.9': { d: 0.22 },
  '43.44': { d: 0.45, via: 'up' }, '45.08': { d: 0.7, via: 'up' } };
const TV = (c) => ({ pos: V(...c.pos), look: V(...c.look), fov: c.fov, roll: c.roll });
let FXS = { blur: 0, zoom: 0 };
function camAt(t) {
  const S = CINE.shots; let i = 0; while (i < S.length - 1 && t >= S[i + 1].t0) i++; FXS = { blur: 0, zoom: 0 };
  const WH = 0.3, WA = 0.2, WB = 0.26;
  for (const [b, ia, ib] of [[S[i].t0, i - 1, i], [S[i + 1] ? S[i + 1].t0 : 1e9, i, i + 1]]) {
    if (ia < 0 || ib >= S.length) continue; const whip = WHIP.some((w) => Math.abs(w - b) < 0.02), sgn = Math.abs(b - 27.06) < 0.02 ? 1 : ib % 2 ? 1 : -1;   // 27.06: swing away from the tower
    if (whip && t >= b - WA && t < b + WB) {   // WHIP-PAN between places
      const before = t < b, C = TV(shotCam(before ? ia : ib, t)), fwd = C.look.clone().sub(C.pos), dist = fwd.length(); fwd.normalize();
      const right = V().crossVectors(fwd, V(0, 1, 0)).normalize(), k = before ? EZ.in((t - (b - WA)) / WA) : 1 - EZ.out((t - b) / WB);
      C.look.addScaledVector(right, (before ? 1 : -1) * sgn * dist * 1.7 * k); C.roll += sgn * 0.22 * k; C.fov += 6 * k; FXS.blur = k;
      return C; }
    const mv = MOVE[b.toFixed(2)] || { d: 0.5, via: 'up' };
    if (!whip && Math.abs(t - b) < mv.d / 2) {   // the camera FLIES on to the next subject (one continuous camera, no cut)
      const u = (t - (b - mv.d / 2)) / mv.d, w = EZ.io(u), A = TV(shotCam(ia, t)), B = TV(shotCam(ib, t)), gap = A.pos.distanceTo(B.pos);
      const via = mv.via === 'up' ? A.pos.clone().lerp(B.pos, 0.5).add(V(0, 0.6 + 0.12 * gap, 0)) : mv.via ? mv.via() : A.pos.clone().lerp(B.pos, 0.5);
      const c = via.clone().multiplyScalar(2).sub(A.pos.clone().add(B.pos).multiplyScalar(0.5));   // control point so the path passes THROUGH 'via'
      const pos = A.pos.clone().multiplyScalar((1 - w) ** 2).addScaledVector(c, 2 * w * (1 - w)).addScaledVector(B.pos, w * w);
      const dA = A.look.clone().sub(A.pos), dB = B.look.clone().sub(B.pos), dl = lerp(dA.length(), dB.length(), w), dir = dA.normalize().lerp(dB.normalize(), w).normalize();   // turn the VIEW direction (never stare at the floor mid-move)
      FXS.zoom = 0.55 * Math.sin(Math.PI * u); return { pos, look: pos.clone().addScaledVector(dir, dl), fov: lerp(A.fov, B.fov, w) + 4 * Math.sin(Math.PI * u), roll: lerp(A.roll, B.roll, w) + sgn * 0.08 * Math.sin(Math.PI * u) }; } }
  return TV(shotCam(i, t)); }
const camOf = (i, t) => { const c = camAt(t); return { pos: c.pos.toArray(), look: c.look.toArray(), fov: c.fov, roll: c.roll }; };
const RAIL = { shots: [{ t0: 0 }] };   // one continuous camera: the renderer never crossfades

// =================== RENDER (a different light for every place) ===================
// =================== DEPTH OF FIELD (reference look: the subject sharp, the world behind it softly blurred) ===================
// a depth pre-pass that respects the cut-out cards (alpha-tested), then a gather blur whose taps ignore in-focus pixels (no halos round the characters)
const DOF_RT = new THREE.WebGLRenderTarget(R.domElement.width, R.domElement.height);
const DEPTH_DEF = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), DEPTH_MATS = new WeakMap();
const depthMatFor = (mat) => { if (!mat || Array.isArray(mat) || !(mat.map && mat.alphaTest > 0)) return DEPTH_DEF; let d = DEPTH_MATS.get(mat); if (!d) { d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: mat.map, alphaTest: mat.alphaTest, side: THREE.DoubleSide }); DEPTH_MATS.set(mat, d); } return d; };
class DOFPass extends Pass {
  constructor() { super(); this.needsSwap = true;
    this.u = { tDiffuse: { value: null }, tDepth: { value: DOF_RT.texture }, uNear: { value: 0.1 }, uFar: { value: 1000 }, uFocus: { value: 5 }, uAp: { value: 0.012 }, uMax: { value: 0.016 }, uAspect: { value: R.domElement.width / R.domElement.height } };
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
const composer = makeComposer({ sat: 1.32, con: 1.12, bloom: 0.16 });
const DOF = new DOFPass(); composer.insertPass(DOF, 1);
const BLUR = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uDir: { value: 0 }, uZoom: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform sampler2D tDiffuse; uniform float uDir; uniform float uZoom; varying vec2 vUv; void main(){ vec4 c = vec4(0.0); for (int i = 0; i < 16; i++) { float f = float(i) / 15.0 - 0.5; vec2 uv = vUv + vec2(uDir * f, 0.0); uv = 0.5 + (uv - 0.5) * (1.0 - uZoom * (f + 0.5)); c += texture2D(tDiffuse, clamp(uv, 0.001, 0.999)); } gl_FragColor = c / 16.0; }' });
composer.addPass(BLUR);
const SKY = makeSky();
const fogClear = new THREE.FogExp2(0x1c3050, 0.0075), fogNight = new THREE.FogExp2(0x142232, 0.028), fogDawn = new THREE.FogExp2(0xe8cc98, 0.008);
const look = (t, cpos) => { const m = MOOD(t), night = m === 'night', dawn = m === 'dawn';
  SKY.update(cpos, night, composer.grade, dawn ? { top: 0x6a9ad8, bot: 0xf6c878, cloud: 0xfff0c8 } : null);
  const tg = sun.target.position; const d = V(cpos.x - tg.x, 0, cpos.z - tg.z).normalize().applyAxisAngle(V(0, 1, 0), 0.8); sun.position.copy(tg).addScaledVector(d, 45).add(V(0, dawn ? 14 : 55, 0));
  if (night) { scene.fog = t < 5.34 ? fogClear : fogNight; R.toneMappingExposure = t < 5.34 ? 1.25 : 1.05; composer.grade.uniforms.uTint.value.set(0.92, 0.97, 1.03); }
  if (LAST) { const sh = CINE2.shots[LAST.i] || {}; DOF.u.uFocus.value = V(...LAST.c.pos).distanceTo(V(...LAST.c.look)); DOF.u.uAp.value = sh.ap ?? 0.012; DOF.enabled = DOF.u.uAp.value > 0; }
  if (dawn) { scene.fog = fogDawn; sun.color.set(0xffc898); sun.intensity = 2.2; hemi.color.set(0xffe0c8); composer.grade.uniforms.uTint.value.set(1.05, 0.99, 0.92); }
  if (m === 'day' && t < 15) { composer.grade.uniforms.uTint.value.set(1.02, 1.0, 0.97); if (W(t, 5.34, 12.04)) R.toneMappingExposure = 0.78; }
  composer.grade.uniforms.uSat.value = W(t, 5.34, 12.04) ? 1.12 : dawn ? 1.12 : 1.25;
  BLUR.uniforms.uDir.value = 0.14 * FXS.blur; BLUR.uniforms.uZoom.value = 0.07 * FXS.zoom; BLUR.enabled = FXS.blur > 0.02 || FXS.zoom > 0.02; };
makeRenderer({ CINE: CINE2, camOf: camOf2, setup, fx, look, composer, DURATION: 14.6, minY: 0.3, dis: 0.3, dissolveZoom: 0, impacts: [] });
window.__d = () => ({ GEN, KING, RIVAL, CMD, cam, scene, CINE, Wd });
window.__camAt = (f) => { const t = f / 30; let i = 0; while (i < CINE2.shots.length - 1 && t >= CINE2.shots[i + 1].t0) i++; return { ...camOf2(i, t), shot: i }; };
(async () => {
  await loadModels(['boulder_01', 'rock_moss_set_01', 'wooden_crate_01']);
  if (PAINT.on) { const PM = { boulder_01: pbr('rock_face', [1, 1], { tint: '#8a7c6c' }), rock_moss_set_01: pbr('rock_face', [1, 1], { tint: '#7c7a62' }), wooden_crate_01: pbr('wood_crate', [1, 1], { tint: '#a8743e' }) }; for (const id in PM) models[id]?.traverse((m) => { if (m.isMesh) m.material = PM[id]; }); }
  await sky('kloofendal_48d_partly_cloudy_puresky', { env: 0.85 });
  build(); camera(); camera2(); await ready(); window.ready = true;
})();
