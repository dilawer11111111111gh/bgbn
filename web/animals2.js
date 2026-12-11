// animals2.js : Pixar-style acting animals built the library way (toon parts + the human Pixar eye rig + expression-driven lids/brows/mouth + jaw for speech).
//   makeMonkey(o) / makeCamel(o)  ->  { root, head, update(pose), headWorld(), faceWorld(), mouthWorld(), handWorld(s) }
//   animalPerf(beats, seed)  ->  at(t) -> face/body state (beats {t, emo, trans?, int?, look?}); same idea as perform.js Performer (eyes lead, springy transitions, saccades, double blinks, mood breathing)
import * as THREE from 'three';
import * as C from './core.js';
import { loft } from './nature.js';
import { eyeTexPX, shade } from './person.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const hash = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const mc = new Map(); const tm = (hex, o = {}) => { const k = hex + JSON.stringify(o); let m = mc.get(k); if (!m) { m = C.toon({ color: new THREE.Color(hex), ...o }); mc.set(k, m); } return m; };
const ell = (rx, ry, rz, mat, seg = 24) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, seg, Math.max(10, (seg * 0.7) | 0)), mat); m.scale.set(rx, ry, rz); return m; };
const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };

// ------------------------------------------------------------------ emotions (face + body)
const F0 = { lid: 0.12, lidTilt: 0, low: 0, wide: 0, browTilt: 0, browUp: 0, smile: 0, pupil: 1, tear: 0, quiver: 0, closed: 0 };
const B0 = { ears: 0, tail: 0, headP: 0, tremble: 0, breath: 1, slump: 0, bounce: 0 };
const E = (f, b = {}, look) => ({ f, b, look });
export const AEMO = {
  neutral: E({}), calm: E({ lid: 0.3, smile: 0.12 }, { breath: 0.7 }),
  happy: E({ low: 0.3, smile: 0.7, browUp: 0.25 }, { breath: 1.1, bounce: 0.3 }),
  joy: E({ low: 0.5, smile: 1, browUp: 0.5 }, { bounce: 1, breath: 1.3 }),
  grin: E({ low: 0.35, smile: 1, browUp: 0.1, browTilt: -0.25, lid: 0.25 }, { headP: -0.05, breath: 1.0 }),           // sly showing-teeth grin
  greedy: E({ lid: 0.35, low: 0.3, smile: 0.9, browTilt: -0.45, browUp: 0.2 }, { headP: 0.04, bounce: 0.2 }),
  smug: E({ lid: 0.45, low: 0.25, browTilt: -0.2, browUp: 0.3, smile: 0.6 }, { headP: -0.1, breath: 0.8 }),
  bossy: E({ lid: 0.3, lidTilt: -0.3, browTilt: -0.6, browUp: 0.1, smile: 0.2 }, { headP: -0.12, breath: 1.2 }),
  angry: E({ lid: 0.28, lidTilt: -0.85, browTilt: -1, browUp: -0.4, smile: -0.6 }, { headP: 0.05, breath: 1.6, tremble: 0.15 }),
  tired: E({ lid: 0.55, browTilt: 0.35, smile: -0.2 }, { ears: 0.5, tail: 0.6, headP: 0.18, breath: 0.7, slump: 0.6 }),
  exhausted: E({ lid: 0.65, lidTilt: 0.3, browTilt: 0.6, smile: -0.35 }, { ears: 0.7, tail: 0.8, headP: 0.3, breath: 1.4, slump: 1 }),
  pleading: E({ wide: 0.25, browTilt: 0.9, browUp: 0.5, smile: -0.25, pupil: 1.2 }, { ears: 0.4, headP: 0.1, breath: 1.1 }),
  worried: E({ browTilt: 0.75, browUp: 0.35, smile: -0.35, lidTilt: 0.25 }, { ears: 0.4, headP: 0.06, breath: 1.4 }),
  sad: E({ lid: 0.38, lidTilt: 0.65, browTilt: 0.85, smile: -0.55 }, { ears: 0.65, tail: 0.85, headP: 0.2, breath: 0.6, slump: 0.6 }),
  shock: E({ wide: 1, browUp: 1, pupil: 0.6, smile: -0.15 }, { headP: -0.12, breath: 1.6 }),
  frozen: E({ wide: 1, browUp: 0.9, browTilt: 0.4, pupil: 0.5, smile: -0.4, quiver: 0.5 }, { headP: -0.05, tremble: 0.25, breath: 0.2 }),
  guilty: E({ lid: 0.42, lidTilt: 0.5, browTilt: 0.8, smile: -0.45 }, { ears: 0.8, tail: 0.9, headP: 0.28, breath: 0.6, slump: 0.8 }, [0.35, 0.6]),
  calmWise: E({ lid: 0.42, low: 0.22, browTilt: 0.2, smile: 0.35 }, { headP: 0.02, breath: 0.6 }),
  gentle: E({ lid: 0.35, low: 0.3, browTilt: 0.45, smile: 0.5 }, { headP: 0.05, breath: 0.6 }),
  warm: E({ low: 0.4, smile: 0.75, browUp: 0.2, browTilt: 0.3 }, { headP: 0, breath: 0.8 }),
  proud: E({ lid: 0.25, low: 0.2, smile: 0.6, browUp: 0.1 }, { headP: -0.12, breath: 0.9 }),
  curious: E({ wide: 0.3, browUp: 0.55, browTilt: 0.2, smile: 0.1 }, { headP: -0.08 }),
  hopeful: E({ wide: 0.2, browUp: 0.55, browTilt: 0.45, smile: 0.35 }, { headP: -0.06 }),
  relief: E({ lid: 0.4, low: 0.25, browTilt: 0.45, smile: 0.55 }, { headP: 0.04, breath: 0.55 }),
  sleep: E({ closed: 1, smile: 0.15 }, { breath: 0.45, headP: 0.1 }),
};
const stateOf = (b) => { const e = AEMO[b.emo] || AEMO.neutral, k = b.int ?? 1, f = {}, bd = {};
  for (const n in F0) f[n] = F0[n] + ((e.f[n] ?? F0[n]) - F0[n]) * k; for (const n in B0) bd[n] = B0[n] + ((e.b[n] ?? B0[n]) - B0[n]) * k; return { f, b: bd, look: b.look || e.look || [0, 0] }; };
const spring = (u) => (u <= 0 ? 0 : u >= 3 ? 1 : 1 - Math.exp(-4.2 * u) * Math.cos(5.2 * u));
export function animalPerf(beats, seed = 1) {
  const S = beats.map(stateOf);
  const raw = (t) => { let i = -1; for (let j = 0; j < beats.length; j++) if (t >= beats[j].t) i = j; if (i <= 0) return S[Math.max(0, i)];
    const cur = S[i], prv = S[i - 1], tr = beats[i].trans || (/shock|frozen/.test(beats[i].emo) ? 0.16 : 0.4), u = (t - beats[i].t) / tr, k = spring(u), kl = cl(u), kg = cl(u * 1.7), f = {}, b = {};
    for (const n in cur.f) f[n] = n === 'closed' ? (kl > 0.5 ? cur.f[n] : prv.f[n]) : lerp(prv.f[n], cur.f[n], k); for (const n in cur.b) b[n] = lerp(prv.b[n], cur.b[n], k);
    return { f, b, look: [lerp(prv.look[0], cur.look[0], kg), lerp(prv.look[1], cur.look[1], kg)] }; };
  const sac = (t, ax, amp) => { const q = t / (0.9 + hash(seed, ax) * 0.7) + hash(seed, ax + 5) * 3, n = Math.floor(q), fr = q - n, k = cl(fr / 0.06); return lerp(hash(n - 1, seed + ax) - 0.5, hash(n, seed + ax) - 0.5, k) * amp; };
  const blinkOf = (t, f) => { if (f.wide > 0.85) return 0; const per = 2.6 + hash(seed, 3) * 1.7, n = Math.floor(t / per), ph = t - n * per - hash(n, seed) * 0.9, one = (p) => (p > 0 && p < 0.15 ? Math.sin((p / 0.15) * Math.PI) : 0); return Math.max(one(ph), hash(n, seed + 9) > 0.66 ? one(ph - 0.26) : 0); };
  return (t, o = {}) => { const st = raw(t), lag = raw(t - 0.2), f = { ...st.f }, b = st.b, amp = f.wide > 0.6 ? 0.12 : 0.32;
    const look = o.lookAt || st.look; f.blink = blinkOf(t, f); f.look = [cl(look[0] + sac(t, 0, amp), -1, 1), cl(look[1] + sac(t, 1, amp * 0.6), -1, 1)];
    return { F: f, ears: b.ears, tail: b.tail, tremble: b.tremble, slump: b.slump, bounce: b.bounce, headP: b.headP + lag.look[1] * 0.12 + Math.sin(t * 0.9 + seed) * 0.02, headY: lag.look[0] * 0.25 + Math.sin(t * 0.6 + seed * 2) * 0.03,
      breath: Math.sin(t * Math.PI * 2 * 0.28 * b.breath + seed) * (0.4 + b.breath * 0.6) }; };
}

// ------------------------------------------------------------------ Pixar eye (same build as person.js buildFacePX)
function pxEye(parent, o) {
  const ER = o.ER, g = new THREE.Group(); g.position.set(...o.p); g.scale.set(o.sx || 1, 1.04 * (o.sy || 1), 0.92); g.rotation.set(0, o.ry || 0, o.rz || 0); parent.add(g);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(ER, 40, 28), C.toon({ color: new THREE.Color(0xffffff), map: eyeTexPX(o.iris || '#5a3a20', '#f6f2ee', o.pupil ?? 0.5), unlit: 0.55, noInk: 1, spec: 1.1, shin: 160 }));
  ball.frustumCulled = false; g.add(ball);
  const glM = tm('#ffffff', { unlit: 1, noInk: 1 }), gl = new THREE.Group(); g.add(gl);
  gl.add(at(ell(ER * 0.17, ER * 0.19, ER * 0.08, glM, 12), -ER * 0.33, ER * 0.36, ER * 0.88)); gl.add(at(ell(ER * 0.075, ER * 0.075, ER * 0.04, glM, 10), ER * 0.3, -ER * 0.28, ER * 0.93));
  const lidM = tm(o.lid, { side: THREE.DoubleSide, unlit: 0.06 });
  const up = new THREE.Mesh(new THREE.SphereGeometry(ER * 1.09, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2), lidM); up.frustumCulled = false; g.add(up);
  const lo = new THREE.Mesh(new THREE.SphereGeometry(ER * 1.07, 36, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lidM); lo.frustumCulled = false; g.add(lo);
  const lashM = tm(o.lash || '#1a1012', { noInk: 1 }), ln = new THREE.Mesh(new THREE.TorusGeometry(ER * 1.09, ER * (o.lashW || 0.12), 8, 36, Math.PI), lashM); ln.rotation.x = Math.PI / 2; ln.scale.set(1, 1, 0.55); up.add(ln);
  if (o.lashes) for (const k of [0.1, 0.3, 0.5, 0.7, 0.9]) { const fl = ell(ER * 0.05, ER * 0.32, ER * 0.05, lashM, 8); const a = Math.PI * k; fl.position.set(Math.cos(a) * ER * 1.12, ER * 0.1, Math.sin(a) * ER * 1.12 * 0.55); fl.rotation.z = (k - 0.5) * -1.2; fl.rotation.x = -0.6; up.add(fl); }
  return { g, ball, up, lo, ER, s: o.side || 1 };
}
function eyeUpdate(e, F) {
  const lk = F.look || [0, 0]; e.ball.rotation.set(-lk[1] * 0.38, lk[0] * 0.5, 0, 'YXZ');
  const lid = cl(F.closed > 0.5 ? 1 : Math.max(F.lid, F.blink || 0), 0, 1), wide = F.wide;
  e.up.rotation.set(lerp(-0.66 - 0.42 * wide, 0.52, lid), 0, -F.lidTilt * e.s * 0.32 * (1 - (F.blink || 0)));
  e.lo.rotation.set(lerp(0.9 - 0.18 * wide, 0.5, F.closed > 0.5 ? 1 : (F.blink || 0) * 0.3) - F.low * 0.42, 0, 0);
  e.ball.scale.setScalar(1);
}
// a soft line (mouth / brow) rebuilt each frame from 3-5 points
function strip(parent, mat) { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); m.frustumCulled = false; parent.add(m); return { m, set(pts, r) { m.geometry.dispose(); m.geometry = loft(pts, pts.map((_, i) => r * (i === 0 || i === pts.length - 1 ? 0.75 : 1)), 8); } }; }
const bez = (a, b, c, n = 7) => { const o = []; for (let i = 0; i < n; i++) { const u = i / (n - 1); o.push(V().addScaledVector(a, (1 - u) * (1 - u)).addScaledVector(b, 2 * u * (1 - u)).addScaledVector(c, u * u)); } return o; };
const bez3 = (p0, p1, p2, p3, n = 12) => { const o = []; for (let i = 0; i < n; i++) { const u = i / (n - 1), a = (1 - u) ** 3, b = 3 * (1 - u) ** 2 * u, c = 3 * (1 - u) * u * u, d = u ** 3; o.push(V().addScaledVector(p0, a).addScaledVector(p1, b).addScaledVector(p2, c).addScaledVector(p3, d)); } return o; };
const tube = (parent, mat) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); m.frustumCulled = false; parent.add(m); return (pts, rad) => { m.geometry.dispose(); m.geometry = loft(pts, rad, 12); }; };

// =====================================================================================  MONKEY
// pose: { t, F (face), talk 0..1, sit 0..1, crouch, lean, headY, headP, headR, armL:{x,z,el}, armR, legSpread, hop, tremble, ears, tail, breath, sweat }
// arm angles (radians): x = forward swing (+ = forward/up), z = out to the side, el = elbow bend.  armL = monkey's LEFT (screen right when facing camera)
export function makeMonkey(o = {}) {
  const FUR = o.fur || '#8a5a34', FUR2 = shade(FUR, 0.8), FACE = o.face || '#f0c9a0', IN = '#e8a890', DARK = '#2a1810';
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const furM = tm(FUR, { spec: 0.12, shin: 20 }), faceM = tm(FACE, { skin: 1, spec: 0.15, shin: 30 }), darkM = tm(DARK, { noInk: 1 });
  const hips = new THREE.Group(); body.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  torso.add(at(ell(0.17, 0.21, 0.15, furM), 0, 0.2, 0)); torso.add(at(ell(0.12, 0.15, 0.08, faceM), 0, 0.17, 0.085));
  hips.add(at(ell(0.15, 0.1, 0.13, furM), 0, 0.02, 0));
  // head
  const neck = new THREE.Group(); neck.position.set(0, 0.4, 0.01); torso.add(neck);
  const head = new THREE.Group(); head.position.set(0, 0.17, 0.02); neck.add(head);
  head.add(ell(0.2, 0.185, 0.18, furM));
  for (const s of [-1, 1]) head.add(at(ell(0.095, 0.11, 0.07, faceM), s * 0.068, 0.025, 0.12));    // heart-shaped face mask round the eyes
  head.add(at(ell(0.15, 0.1, 0.1, faceM), 0, -0.06, 0.1));
  const tuft = tm(FUR2); for (let i = -1; i <= 1; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.11, 8), tuft); c.position.set(i * 0.045, 0.19, 0.02); c.rotation.set(-0.3, 0, -i * 0.5); head.add(c); }
  const ears = []; for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(s * 0.19, 0.02, -0.01); head.add(p); p.add(at(ell(0.03, 0.085, 0.075, furM), s * 0.035, 0, 0)); const ie = at(ell(0.012, 0.06, 0.05, tm(IN, { skin: 1, noInk: 1 })), s * 0.06, 0, 0.0); p.add(ie); ears.push({ p, s }); }
  // muzzle + jaw
  const muz = new THREE.Group(); muz.position.set(0, -0.075, 0.15); head.add(muz);
  muz.add(ell(0.105, 0.065, 0.075, faceM));
  for (const s of [-1, 1]) muz.add(at(ell(0.011, 0.008, 0.006, darkM, 10), s * 0.018, 0.035, 0.072));
  const jaw = new THREE.Group(); jaw.position.set(0, -0.025, 0.0); muz.add(jaw);
  jaw.add(at(ell(0.08, 0.04, 0.06, faceM), 0, -0.03, 0.01));
  const cav = at(ell(0.06, 0.03, 0.03, tm('#5a1a20', { noInk: 1, unlit: 0.2 })), 0, -0.008, 0.055); muz.add(cav);
  const tongue = at(ell(0.035, 0.012, 0.02, tm('#e06a78', { noInk: 1 })), 0, -0.02, 0.06); muz.add(tongue);
  const teeth = at(ell(0.05, 0.012, 0.012, tm('#fbf6ee', { noInk: 1, unlit: 0.3 })), 0, 0.005, 0.073); muz.add(teeth);
  const mouth = strip(muz, tm('#3a1a14', { noInk: 1 }));
  // eyes + brows
  const eyes = [-1, 1].map((s) => pxEye(head, { p: [s * 0.068, 0.03, 0.15], ER: 0.05, iris: o.iris || '#6a3a14', lid: FACE, side: s, ry: s * 0.12 }));
  const brows = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 0.07, 0.105, 0.165); head.add(p); p.add(ell(0.05, 0.013, 0.016, tm(FUR2, { noInk: 0.6 }))); return { p, s }; });
  // limbs
  const limbM = furM, handM = tm(shade(FACE, 0.92), { skin: 1 });
  const arms = [-1, 1].map((s) => { const sh = new THREE.Group(); sh.position.set(s * 0.15, 0.33, 0); torso.add(sh);
    const up = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.24, 12), limbM); up.position.y = -0.12; sh.add(up); sh.add(ell(0.045, 0.045, 0.045, limbM));
    const el = new THREE.Group(); el.position.y = -0.24; sh.add(el); el.add(ell(0.039, 0.039, 0.039, limbM));
    const lo = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.032, 0.22, 12), limbM); lo.position.y = -0.11; el.add(lo);
    const hand = new THREE.Group(); hand.position.y = -0.24; el.add(hand); hand.add(ell(0.045, 0.05, 0.03, handM));
    for (let k = 0; k < 3; k++) hand.add(at(ell(0.012, 0.03, 0.012, handM, 10), (k - 1) * 0.02, -0.05, 0.005)); hand.add(at(ell(0.012, 0.025, 0.012, handM, 10), s * -0.04, -0.015, 0.015));
    return { sh, el, hand, s }; });
  const legs = [-1, 1].map((s) => { const hp = new THREE.Group(); hp.position.set(s * 0.085, 0, 0.02); hips.add(hp);
    const th = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.2, 12), limbM); th.position.y = -0.1; hp.add(th);
    const kn = new THREE.Group(); kn.position.y = -0.2; hp.add(kn); kn.add(ell(0.046, 0.046, 0.046, limbM));
    const sn = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.036, 0.19, 12), limbM); sn.position.y = -0.095; kn.add(sn);
    const ft = new THREE.Group(); ft.position.y = -0.2; kn.add(ft); ft.add(at(ell(0.045, 0.028, 0.085, handM), 0, -0.01, 0.04)); return { hp, kn, ft, s }; });
  const tail = tube(body, furM);
  const out = { root, head, eyes, arms, kind: 'monkey' };
  out.headWorld = () => head.localToWorld(V(0, 0, 0)); out.faceWorld = () => head.localToWorld(V(0, -0.01, 0.2)); out.faceDir = () => V(0, 0, 1).transformDirection(head.matrixWorld);
  out.mouthWorld = () => muz.localToWorld(V(0, -0.02, 0.08)); out.handWorld = (s = 1) => arms[s > 0 ? 1 : 0].hand.localToWorld(V(0, -0.04, 0.03)); out.bodyWorld = () => torso.localToWorld(V(0, 0.2, 0));
  out.update = (p) => {
    const t = p.t || 0, F = p.F || { ...F0 }, sit = cl(p.sit ?? 1), hop = p.hop || 0, br = p.breath || 0;
    // legs: sit = thighs forward, shins down; stand = straight-ish
    const hipY = lerp(0.42, 0.1, sit) + hop * 0.35 - (p.crouch || 0) * 0.12, tr = p.tremble ? Math.sin(t * 55) * 0.006 * p.tremble : 0;
    hips.position.set(tr, hipY, 0); hips.rotation.x = lerp(0.05, -0.12, sit) + (p.lean || 0);
    legs.forEach((L) => { const spread = p.legSpread ?? 0.25; L.hp.rotation.set(lerp(-0.15, -1.45, sit) - hop * 0.5 + (p.stepA ? p.stepA * L.s : 0), 0, -L.s * lerp(0.05, spread, sit)); L.kn.rotation.x = lerp(0.3, 1.5, sit) + hop * 0.6; L.ft.rotation.x = lerp(-0.15, -0.1, sit); });
    torso.rotation.set(-0.05 + (p.slump || 0) * 0.18 + br * 0.015, p.twist || 0, 0); torso.scale.set(1 + br * 0.012, 1 + br * 0.008, 1 + br * 0.012);
    neck.rotation.set((p.headP || 0) * 0.5, (p.headY || 0) * 0.5, 0); head.rotation.set((p.headP || 0) * 0.6, (p.headY || 0) * 0.6, p.headR || 0);
    for (const A of arms) { const a = A.s < 0 ? p.armR : p.armL, d = { x: 0.25, z: 0.18, el: 0.5 }, q = a || d; A.sh.rotation.set(-(q.x ?? 0.25), q.y || 0, A.s * (q.z ?? 0.18)); A.el.rotation.set(-(q.el ?? 0.5), 0, 0); A.hand.rotation.set(q.wrist || 0, 0, 0); }
    ears.forEach(({ p: E, s }) => { E.rotation.set(0, 0, s * (-(p.ears || 0) * 0.5 + 0.05 * Math.sin(t * 1.3 + s))); });
    eyes.forEach((e) => eyeUpdate(e, F));
    brows.forEach(({ p: B, s }) => { B.position.y = 0.105 + F.browUp * 0.03 + F.wide * 0.012 - (F.browTilt < 0 ? -F.browTilt * 0.006 : 0); B.rotation.z = -s * F.browTilt * 0.42; });
    // mouth: open from talk, shape from smile
    const op = cl(p.talk || 0), sm = F.smile + (F.quiver ? Math.sin(t * 38) * 0.08 * F.quiver : 0);
    jaw.rotation.x = op * 0.4; cav.scale.set(0.05 * (1 + 0.15 * sm), 0.004 + op * 0.028, 0.025); cav.position.y = -0.012 - op * 0.02; tongue.visible = op > 0.15; tongue.position.y = -0.02 - op * 0.03;
    teeth.visible = sm > 0.65 || op > 0.25; teeth.scale.set(0.05 * (0.6 + 0.5 * cl(sm)), 0.012, 0.012);
    const cy = -0.006 - (sm < 0 ? sm * 0.018 : 0), my = cy - sm * 0.022; mouth.set(bez(V(-0.06, cy + sm * 0.02, 0.06), V(0, my, 0.078), V(0.06, cy + sm * 0.02, 0.06)), 0.0055);
    mouth.m.visible = op < 0.2;
    // tail: S curve with sway (droops with mood)
    const sw = Math.sin(t * 1.6) * 0.15, dr = p.tail || 0, b0 = V(0, hipY - 0.02, -0.12);
    tail(bez3(b0, V(0, hipY - 0.08, -0.4), V(0.25 * sw - 0.1, hipY + lerp(0.35, -0.05, dr), -0.62), V(0.12 + sw * 0.4, hipY + lerp(0.55, 0.0, dr), -0.42), 16), Array.from({ length: 16 }, (_, i) => 0.03 - i * 0.0012));
    body.updateWorldMatrix(true, true);
  };
  out.update({ t: 0 });
  return out;
}

// =====================================================================================  CAMEL (one hump, old, heavy-lidded with long lashes)
// pose: { t, F, talk, walk (phase), walkK, lie 0..1, headLow 0..1 (head down to talk to someone small), headY, headP, breath, ears, tail, young }
export function makeCamel(o = {}) {
  const S = o.scale || 1, FUR = o.fur || '#c9965a', FUR2 = shade(FUR, 0.82), PALE = o.pale || '#e2bf8a', DARK = '#2a1a12';
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.scale.setScalar(S);
  const furM = tm(FUR, { spec: 0.1, shin: 16 }), fur2 = tm(FUR2), paleM = tm(PALE, { skin: 1 }), darkM = tm(DARK, { noInk: 1 });
  const trunk = new THREE.Group(); body.add(trunk);
  trunk.add(ell(0.4, 0.37, 0.82, furM)); trunk.add(at(ell(0.33, 0.24, 0.6, paleM), 0, -0.17, 0.05));
  const hump = at(ell(0.3, 0.33, 0.38, furM), 0, 0.36, -0.08); trunk.add(hump); trunk.add(at(ell(0.18, 0.12, 0.22, fur2), 0, 0.62, -0.08));
  trunk.add(at(ell(0.3, 0.3, 0.3, furM), 0, 0.05, 0.62));
  // saddle cloth + little date bag (left side)
  const cloth = at(ell(0.42, 0.06, 0.34, tm('#b8402e', { spec: 0.2 })), 0, 0.2, 0.32); cloth.rotation.x = -0.25; trunk.add(cloth);
  const bag = new THREE.Group(); bag.position.set(0.4, 0.0, 0.32); trunk.add(bag); bag.add(at(ell(0.07, 0.12, 0.1, tm('#d8b878')), 0.02, 0, 0));
  bag.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.07, 0.02, 14), tm('#a8884a')), 0.02, 0.11, 0));
  const dates = []; for (let i = 0; i < 3; i++) { const d = ell(0.022, 0.034, 0.022, tm('#5a2a14', { spec: 0.6, shin: 60 }), 12); d.position.set(0.02 + (i - 1) * 0.03, 0.135, (i % 2) * 0.02); bag.add(d); dates.push(d); }
  // legs
  const legs = [[0.22, 0.5], [-0.22, 0.5], [0.22, -0.55], [-0.22, -0.55]].map(([x, z], i) => {
    const hp = new THREE.Group(); hp.position.set(x, -0.2, z); trunk.add(hp); const front = z > 0;
    hp.add(at(ell(0.12, 0.2, 0.14, furM), 0, -0.05, 0));
    const up = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.06, 0.55, 12), furM); up.position.y = -0.275; hp.add(up);
    const kn = new THREE.Group(); kn.position.y = -0.55; hp.add(kn); kn.add(ell(0.075, 0.075, 0.08, fur2));
    const lo = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.045, 0.55, 12), furM); lo.position.y = -0.275; kn.add(lo);
    const ft = new THREE.Group(); ft.position.y = -0.56; kn.add(ft); ft.add(at(ell(0.1, 0.045, 0.13, tm('#8a6a48')), 0, 0.0, 0.03));
    return { hp, kn, ft, front, i }; });
  // neck + head
  const neckT = tube(body, furM);
  const head = new THREE.Group(); body.add(head);
  head.add(ell(0.15, 0.145, 0.17, furM));
  const snout = at(ell(0.115, 0.115, 0.22, furM), 0, -0.04, 0.2); head.add(snout);
  head.add(at(ell(0.1, 0.075, 0.12, paleM), 0, -0.07, 0.33));
  const lip = at(ell(0.105, 0.05, 0.1, tm(shade(PALE, 0.95))), 0, -0.1, 0.36); head.add(lip);          // droopy upper lip
  for (const s of [-1, 1]) { const n = at(ell(0.03, 0.01, 0.018, darkM, 10), s * 0.055, -0.03, 0.42); n.rotation.z = s * 0.6; head.add(n); }
  const jaw = new THREE.Group(); jaw.position.set(0, -0.12, 0.12); head.add(jaw); jaw.add(at(ell(0.085, 0.05, 0.2, paleM), 0, -0.02, 0.14));
  const cav = at(ell(0.07, 0.03, 0.12, tm('#5a1a20', { noInk: 1 })), 0, -0.125, 0.3); head.add(cav);
  const mouthL = [-1, 1].map((s) => strip(head, tm('#3a2014', { noInk: 1 })));
  const ears = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 0.1, 0.13, -0.06); head.add(p); p.add(at(ell(0.03, 0.065, 0.025, furM), 0, 0.05, 0)); return { p, s }; });
  head.add(at(ell(0.12, 0.08, 0.1, fur2), 0, 0.14, -0.02));   // forelock tuft
  const eyes = [-1, 1].map((s) => pxEye(head, { p: [s * 0.1, 0.045, 0.09], ER: 0.064, iris: o.iris || '#3a2410', lid: FUR, side: s, ry: s * 0.55, lashes: true, lashW: 0.14, lash: '#1a0e08' }));
  const brows = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 0.105, 0.11, 0.1); p.rotation.y = s * 0.55; head.add(p); p.add(ell(0.055, 0.016, 0.02, tm(FUR2, { noInk: 0.6 }))); return { p, s }; });
  const tailT = tube(body, fur2);
  const out = { root, head, eyes, dates, bag, kind: 'camel' };
  out.headWorld = () => head.localToWorld(V(0, 0, 0)); out.faceWorld = () => head.localToWorld(V(0, -0.02, 0.25)); out.faceDir = () => V(0, 0, 1).transformDirection(head.matrixWorld);
  out.mouthWorld = () => head.localToWorld(V(0, -0.14, 0.42)); out.bodyWorld = () => trunk.localToWorld(V(0, 0.2, 0));
  out.update = (p) => {
    const t = p.t || 0, F = p.F || { ...F0 }, lie = cl(p.lie || 0), wk = (p.walkK ?? 0) * (1 - lie), w = (p.walk || 0) * Math.PI * 2, br = p.breath || 0;
    const off = [0, 0.5, 0.5, 0];
    legs.forEach((L) => { const ph = w + off[L.i] * Math.PI * 2, sw = Math.sin(ph) * 0.42 * wk, lift = Math.max(0, Math.cos(ph)) * wk;
      const fold = L.front ? [1.25, -2.55] : [-1.25, 2.55];
      L.hp.rotation.x = lerp(sw, fold[0], lie); L.kn.rotation.x = lerp(lift * (L.front ? -0.7 : 0.7) * 0.8 + (L.front ? 0 : 0.05), fold[1], lie); L.ft.rotation.x = lerp(0, L.front ? 1.3 : -1.3, lie); });
    const bob = wk * 0.035 * Math.abs(Math.sin(w * 2));
    trunk.position.set(0, lerp(1.32, 0.56, lie) + bob, 0); trunk.rotation.set(lie * 0.04 + wk * 0.02 * Math.sin(w), 0, wk * 0.02 * Math.sin(w)); trunk.scale.set(1 + br * 0.01, 1 + br * 0.012, 1);
    // neck curve: shoulders -> head; headLow brings the head down near the ground in front
    const hl = cl(p.headLow || 0), sh = V(0, trunk.position.y + 0.15, 0.72);
    const hp = V(0, lerp(lerp(2.15, 1.55, lie * 0.6), lerp(0.85, 0.75, lie), hl), lerp(1.25, 1.55, hl)).add(V(Math.sin(p.headY || 0) * 0.25, -(p.headP || 0) * 0.3, 0));
    const c1 = sh.clone().add(V(0, 0.35 - hl * 0.25, 0.3 + hl * 0.15)), c2 = hp.clone().add(V(0, -0.25 + hl * 0.35, -0.35 + hl * 0.05));
    const pts = bez3(sh, c1, c2, hp, 12); neckT(pts, pts.map((_, i) => lerp(0.2, 0.105, i / 11)));
    head.position.copy(hp); head.rotation.set(lerp(0.15, 0.55, hl) + (p.headP || 0) * 0.5, (p.headY || 0), (p.headR || 0));
    eyes.forEach((e) => eyeUpdate(e, F));
    brows.forEach(({ p: B, s }) => { B.position.y = 0.11 + F.browUp * 0.03 + F.wide * 0.012; B.rotation.z = -s * F.browTilt * 0.4; });
    ears.forEach(({ p: E, s }) => { E.rotation.set(-0.2 - (p.ears || 0) * 0.6, 0, s * (0.5 + (p.ears || 0) * 0.5 + 0.05 * Math.sin(t * 1.1 + s))); });
    const op = cl(p.talk || 0), sm = F.smile + (F.quiver ? Math.sin(t * 38) * 0.08 * F.quiver : 0);
    jaw.rotation.x = op * 0.4; cav.scale.set(0.07, 0.004 + op * 0.04, 0.12); cav.position.y = -0.125 - op * 0.02; lip.position.y = -0.1 + op * 0.006;
    mouthL.forEach((m, k) => { const s = k ? 1 : -1; m.set(bez(V(s * 0.085, -0.115 + sm * 0.03, 0.2), V(s * 0.095, -0.13 - sm * 0.006, 0.3), V(s * 0.06, -0.135, 0.42)), 0.006); m.m.visible = op < 0.25; });
    tailT(bez3(V(0, trunk.position.y + 0.1, -0.8), V(0, trunk.position.y - 0.05, -0.95), V(Math.sin(t * 1.4) * 0.06, trunk.position.y - 0.35 - (p.tail || 0) * 0.1, -0.92), V(Math.sin(t * 1.4 + 0.5) * 0.08, trunk.position.y - 0.55, -0.88), 10), Array.from({ length: 10 }, (_, i) => 0.035 - i * 0.002 + (i > 7 ? 0.012 : 0)));
    body.updateWorldMatrix(true, true);
  };
  out.update({ t: 0 });
  return out;
}
