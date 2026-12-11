// person.js v9 (face rig + body language on top of v6; see 'V9 FACE/BODY KEYS' below) : 3D toon characters with REAL face geometry (eyeballs+eyelids, brows, nose, lips), per-character face shape + skin tone,
// fingered hands with grips, analytic IK for arms AND legs (feet land ON stairs/slopes), coat/kameez panels that follow the legs.
// API is backward compatible with v5 (pose keys: expr, expr2, mix, blink, head, look, lean, twist, armL, armR, walk, gait, sitK, sitF, sitKn, t).
// New pose keys: hands (handL/handR IK targets + grip), ground(x,z), cyc, crouch, shrug, breath, fx (additive face), footTarget.
import * as THREE from 'three';
import * as C from './core.js';

const rad = (d) => (d * Math.PI) / 180, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mcache = new Map();
export function M(hex, o = {}) { const k = hex + JSON.stringify(o); let m = mcache.get(k); if (!m) { m = C.toon({ color: new THREE.Color(hex), ...o }); mcache.set(k, m); } return m; }
export const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = (s) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * k))).toString(16).padStart(2, '0'); return `#${f(16)}${f(8)}${f(0)}`; };
export const mixHex = (a, b, t) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); const f = (s) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, '0'); return `#${f(16)}${f(8)}${f(0)}`; };

// ---- skin palette: choose by the story's people. NEVER leave everyone pale. ----
export const SKIN = { peach: '#f2c9ac', fair: '#e9c2a4', ruddy: '#d9a08a', olive: '#c9a074', wheatish: '#c99569', tan: '#b4805a', brown: '#94603f', darkBrown: '#6b4229', deep: '#47291a' };
// ---- face shape presets (face: {...} keys). Use a DIFFERENT preset per character, then tweak numbers. ----
export const FACES = {
  oval: { w: 1.0, jaw: 0.82, chin: 0.02, cheek: 0.3, brow: 0.35, noseL: 1.0, noseW: 1.0, eyeGap: 0.098, eyeSize: 1.0, lipFull: 1.0, mouthW: 1.0, ear: 1.0 },
  square: { w: 1.07, jaw: 1.0, chin: -0.02, cheek: 0.2, brow: 0.7, noseL: 1.05, noseW: 1.15, eyeGap: 0.1, eyeSize: 0.92, lipFull: 0.85, mouthW: 1.12, ear: 1.05 },
  long: { w: 0.92, jaw: 0.78, chin: 0.1, cheek: 0.25, brow: 0.5, noseL: 1.25, noseW: 0.92, eyeGap: 0.094, eyeSize: 0.95, lipFull: 0.9, mouthW: 0.95, ear: 1.1 },
  round: { w: 1.1, jaw: 0.9, chin: -0.06, cheek: 0.55, brow: 0.2, noseL: 0.85, noseW: 1.05, eyeGap: 0.105, eyeSize: 1.05, lipFull: 1.15, mouthW: 0.95, ear: 0.95 },
  narrow: { w: 0.88, jaw: 0.7, chin: 0.06, cheek: 0.15, brow: 0.55, noseL: 1.15, noseW: 0.85, eyeGap: 0.09, eyeSize: 0.9, lipFull: 0.8, mouthW: 0.9, ear: 1.1 },
  heavy: { w: 1.12, jaw: 1.0, chin: -0.04, cheek: 0.5, brow: 0.8, noseL: 1.0, noseW: 1.3, eyeGap: 0.104, eyeSize: 0.88, lipFull: 1.05, mouthW: 1.15, ear: 1.1 },
};


// ---------- fabric patterns (canvas textures): stripes, vstripes, check, dots, floral, stars, zigzag, border (embroidered hem band), embroid ----------
const ftc = new Map();
export function fabricTex(type, c1, c2, n = 6) {
  const k = [type, c1, c2, n].join('|'); if (ftc.has(k)) return ftc.get(k);
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'); g.fillStyle = c1; g.fillRect(0, 0, S, S); g.fillStyle = c2; g.strokeStyle = c2; g.lineWidth = 6;
  const flower = (x, y, r) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; g.beginPath(); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.75, 0, 7); g.fill(); } g.fillStyle = c1; g.beginPath(); g.arc(x, y, r * 0.55, 0, 7); g.fill(); g.fillStyle = c2; };
  if (type === 'stripes') for (let i = 0; i < n; i += 2) g.fillRect(0, (i / n) * S, S, S / n);
  else if (type === 'vstripes') for (let i = 0; i < n; i += 2) g.fillRect((i / n) * S, 0, S / n, S);
  else if (type === 'check') { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if ((i + j) % 2) g.fillRect((i / n) * S, (j / n) * S, S / n, S / n); }
  else if (type === 'dots') { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.beginPath(); g.arc(((i + 0.5 + (j % 2) * 0.5) / n) * S, ((j + 0.5) / n) * S, S / n * 0.2, 0, 7); g.fill(); } }
  else if (type === 'floral') { for (let i = 0; i < n / 2 + 1; i++) for (let j = 0; j < n / 2 + 1; j++) flower(((i + 0.25 + (j % 2) * 0.5) / (n / 2)) * S, ((j + 0.5) / (n / 2)) * S, S / n * 0.55); }
  else if (type === 'stars') { for (let i = 0; i < n / 2; i++) for (let j = 0; j < n / 2; j++) { const x = ((i + 0.5 + (j % 2) * 0.5) / (n / 2)) * S, y = ((j + 0.5) / (n / 2)) * S, r = S / n * 0.8; g.beginPath(); for (let q = 0; q < 10; q++) { const rr = q % 2 ? r * 0.42 : r, a = (q / 10) * 6.283 - 1.57; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); } }
  else if (type === 'zigzag') { g.lineWidth = 8; for (let r = 0; r < n; r++) { g.beginPath(); for (let i = 0; i <= n * 2; i++) g.lineTo((i / (n * 2)) * S, ((r + (i % 2 ? 0.3 : 0.7)) / n) * S); g.stroke(); } }
  else if (type === 'border') { g.fillRect(0, S * 0.82, S, S * 0.18); g.fillStyle = c1; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo((i + 0.5) / 8 * S, S * 0.84); g.lineTo((i + 0.9) / 8 * S, S * 0.91); g.lineTo((i + 0.5) / 8 * S, S * 0.98); g.lineTo((i + 0.1) / 8 * S, S * 0.91); g.fill(); } g.fillStyle = c2; g.fillRect(0, S * 0.79, S, 5); }
  else if (type === 'embroid') { g.fillRect(0, 0, S, S * 0.16); g.fillStyle = c1; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc((i + 0.5) / 8 * S, S * 0.08, S * 0.035, 0, 7); g.fill(); } }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; ftc.set(k, t); return t;
}
export function fabricMat(base, pat, o = {}) { if (!pat) return M(base, o); return C.toon({ color: new THREE.Color(0xffffff), map: fabricTex(pat.type, base, pat.c2 || '#ffffff', pat.n || 6), repeat: pat.repeat || [1, 1], side: o.side ?? THREE.FrontSide, spec: 0.03, shin: 12 }); }

const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);
const sphG = new THREE.SphereGeometry(1, 20, 14), boxG = new THREE.BoxGeometry(1, 1, 1);
const tcache = new Map();
const taperG = (rd, rp) => { const k = rd + '_' + rp; let g = tcache.get(k); if (!g) { g = new THREE.CylinderGeometry(rd, rp, 1, 14, 1); tcache.set(k, g); } return g; }; // top=distal, bottom=proximal
function add(parent, g, mat, sx = 1, sy = 1, sz = 1, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.scale.set(sx, sy, sz); m.position.set(x, y, z); parent.add(m); return m; }
const S_ = (p, mat, r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => add(p, sphG, mat, r * sx, r * sy, r * sz, x, y, z);
const B_ = (p, mat, w, h, d, x = 0, y = 0, z = 0) => add(p, boxG, mat, w, h, d, x, y, z);
function lathe(pts, mat, parent, sz = 0.7, seg = 22) { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg); const m = new THREE.Mesh(g, mat); m.scale.z = sz; m.frustumCulled = false; parent.add(m); return m; }

// forward kinematics (v5): direction of a limb from (forward raise f, outward o, bend b) degrees
function limbDir(f, o, b, side) {
  const qx = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -rad(f));
  const qz = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), side * rad(o));
  const q1 = qz.clone().multiply(qx); const d1 = DOWN.clone().applyQuaternion(q1);
  const qb = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -rad(b));
  return [d1, DOWN.clone().applyQuaternion(q1.clone().multiply(qb)), q1];
}
// analytic two-bone IK: returns {mid, end(clamped), reach}
export function ik2(S, T, l1, l2, pole) {
  const d = new THREE.Vector3().subVectors(T, S); const raw = d.length() || 1e-4; const dir = d.clone().divideScalar(raw);
  const dist = clamp(raw, Math.abs(l1 - l2) + 0.02, (l1 + l2) * 0.998);
  const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  let pv = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (pv.lengthSq() < 1e-6) pv.set(0, 0, 1); pv.normalize();
  const mid = S.clone().addScaledVector(dir, a).addScaledVector(pv, h);
  return { mid, end: S.clone().addScaledVector(dir, dist), reach: raw / (l1 + l2) };
}

// ---------------- expressions (parameters drive 3D brows / lids / lips) ----------------
const EXP = (o) => ({ tongueOut: 0, flare: 0, scrunch: 0, squint: 0, puff: 0, smileL: 0, smileR: 0, tear: 0, sweat: 0, quiver: 0, nosew: 0, wide: 0, small: 0, lid: 0, lidTilt: 0, cheek: 0, brow: 0, browTilt: 0, browArc: 0, browOuter: 0, mw: 0, mouthY: 0, open: 0, smile: 0, smirk: 0, frown: 0, teeth: 0, oround: 0, press: 0, asym: 0, ...o });
export const EXPR = {
  neutral: EXP({ smile: 0.05 }),
  calm: EXP({ lid: 0.12, smile: 0.12, browArc: 0.3 }),
  tired: EXP({ lid: 0.45, brow: -0.15, browTilt: 0.25, smile: -0.05, browOuter: 0.35, frown: 0.2 }),
  smile: EXP({ smile: 0.9, cheek: 0.35, browArc: 0.5, brow: 0.2, mw: 0.3 }),
  warm: EXP({ smile: 0.65, cheek: 0.3, lid: 0.15, browArc: 0.4, browTilt: 0.2 }),
  grin: EXP({ smile: 1, open: 0.4, teeth: 1, cheek: 0.55, brow: 0.25, mw: 0.7 }),
  curious: EXP({ wide: 0.35, brow: 0.5, browTilt: 0.25, browArc: 0.8, smile: 0.05, mouthY: 0.5, smirk: 0.6, asym: 0.6 }),
  worried: EXP({ wide: 0.3, browTilt: 1.0, brow: 0.35, frown: 0.7, mw: -0.1, press: 0.3 }),
  scared: EXP({ wide: 1, brow: 0.9, browTilt: 0.8, open: 0.45, frown: 0.3, small: 1, mw: -0.1 }),
  shock: EXP({ wide: 1, brow: 1, browArc: 1, open: 0.8, oround: 1, small: 1, mw: -0.4 }),
  sad: EXP({ lid: 0.32, browTilt: 1, frown: 1, brow: 0.0, mw: -0.2, lidTilt: -0.4, press: 0.3 }),
  stern: EXP({ lid: 0.28, lidTilt: 0.6, browTilt: -0.9, brow: -0.4, frown: 0.5, press: 0.6 }),
  angry: EXP({ lid: 0.3, lidTilt: 0.9, browTilt: -1.2, brow: -0.6, frown: 0.9, press: 0.5, teeth: 0.0, cheek: 0.3 }),
  pensive: EXP({ lid: 0.2, browTilt: 0.5, smile: 0.0, smirk: 1, mouthY: 0.4, press: 0.4 }),
  relief: EXP({ lid: 0.32, smile: 0.7, browTilt: 0.9, cheek: 0.35, brow: 0.1 }),
  creep: EXP({ lid: 0.25, smile: 0.7, browTilt: -0.2, brow: -0.15, small: 1, mw: 0.5, cheek: 0.2 }),
  gasp: EXP({ wide: 0.8, brow: 0.8, browTilt: 0.5, open: 0.35, oround: 1, small: 1 }),
  gentle: EXP({ lid: 0.22, smile: 0.5, browTilt: 0.65, cheek: 0.2, browArc: 0.4 }),
  suspicious: EXP({ lid: 0.3, lidTilt: 0.3, browTilt: -0.4, brow: -0.1, asym: 1.0, smirk: 0.5, press: 0.5 }),
  determined: EXP({ lid: 0.18, lidTilt: 0.4, browTilt: -0.6, brow: -0.2, press: 0.9, frown: 0.2 }),
  disgust: EXP({ lid: 0.3, lidTilt: 0.4, browTilt: -0.3, brow: -0.2, frown: 0.9, smirk: 0.6, mouthY: 0.8, cheek: 0.5 }),
  grief: EXP({ lid: 0.4, browTilt: 1.2, brow: 0.2, frown: 1, press: 0.6, lidTilt: -0.5, mw: -0.3 }),
  awe: EXP({ wide: 0.7, brow: 0.7, browArc: 0.9, open: 0.2, smile: 0.1, browTilt: 0.2 }),
  blank: EXP({ lid: 0.3, smile: -0.05, press: 0.2 }),
  cry: EXP({ lid: 0.38, browTilt: 1.2, brow: 0.15, frown: 1, open: 0.18, mw: -0.3, tear: 1, quiver: 0.8, lidTilt: -0.4, cheek: 0.2 }),
  sob: EXP({ lid: 0.75, browTilt: 1.3, brow: 0.3, frown: 1, open: 0.45, mw: 0.2, tear: 1, quiver: 1.0, cheek: 0.4, teeth: 0.5 }),
  terrified: EXP({ wide: 1, brow: 1, browTilt: 0.9, open: 0.5, frown: 0.3, small: 1, quiver: 0.8, sweat: 1, mw: -0.2 }),
  nervous: EXP({ wide: 0.25, brow: 0.3, browTilt: 0.7, smile: 0.25, press: 0.4, sweat: 1, smirk: 0.3, quiver: 0.2 }),
  joy: EXP({ smile: 1, open: 0.25, teeth: 1, cheek: 0.8, brow: 0.35, browArc: 0.7, lid: 0.2, mw: 0.6 }),
  laugh: EXP({ smile: 1, open: 0.75, teeth: 1, cheek: 1, lid: 0.65, brow: 0.2, mw: 0.9 }),
  love: EXP({ smile: 0.55, lid: 0.3, browTilt: 0.6, cheek: 0.35, brow: 0.15, mouthY: 0.2 }),
  embarrassed: EXP({ smile: 0.4, smirk: 0.6, brow: 0.5, browTilt: 0.8, sweat: 1, lid: 0.15, press: 0.2 }),
  evil: EXP({ smile: 0.8, smirk: 0.7, lid: 0.3, lidTilt: 0.7, browTilt: -0.9, brow: -0.3, cheek: 0.2, small: 0.6 }),
  proud: EXP({ smile: 0.35, lid: 0.2, brow: 0.3, browArc: 0.5, press: 0.3 }),
  hopeful: EXP({ wide: 0.3, browTilt: 0.9, brow: 0.3, smile: 0.3, cheek: 0.1 }),
  joyTears: EXP({ smile: 1, open: 0.3, teeth: 0.6, cheek: 0.9, tear: 1, quiver: 0.3, browTilt: 0.6, lid: 0.4 }),
  sleepy: EXP({ lid: 0.72, brow: -0.2, smile: 0.0, open: 0.1 }),
  smug: EXP({ smile: 0.5, smirk: 1, lid: 0.3, brow: 0.2, asym: 0.8, browArc: 0.4 }),
  panic: EXP({ wide: 1, brow: 1, browTilt: 1.2, open: 0.7, small: 1, quiver: 1, sweat: 1, mw: -0.4 }),
  // ---- v9 additions: big readable acting for dialogue / songs ----
  laugh_big: EXP({ smile: 1, open: 1, teeth: 1, cheek: 1, lid: 0.75, brow: 0.25, mw: 1, squint: 0.7, flare: 0.3 }),
  sneer: EXP({ lid: 0.3, lidTilt: 0.5, browTilt: -0.5, brow: -0.2, scrunch: 0.9, smirk: 1, smileL: 0.0, smileR: 0.0, flare: 0.5, teeth: 0.5, open: 0.1, asym: 0.8 }),
  smirk: EXP({ smile: 0.35, smirk: 1.0, lid: 0.18, brow: 0.2, asym: 1, smileR: 0.5, cheek: 0.2, browArc: 0.5 }),
  yawn: EXP({ lid: 0.8, open: 1, teeth: 0.4, brow: 0.3, browTilt: 0.3, squint: 0.4, oround: 0.2, flare: 0.5 }),
  whistle: EXP({ oround: 1, open: 0.12, puff: 0.5, brow: 0.2, browArc: 0.6, smile: 0.1, small: 1 }),
  kiss: EXP({ oround: 1, open: 0.04, puff: 0.2, lid: 0.35, brow: 0.2, browTilt: 0.5, small: 1, cheek: 0.2 }),
  sing_aah: EXP({ open: 0.95, smile: 0.35, teeth: 0.5, brow: 0.45, browTilt: 0.5, browArc: 0.5, lid: 0.15, mw: 0.2, flare: 0.3 }),
  sing_ooh: EXP({ open: 0.5, oround: 1, brow: 0.35, browTilt: 0.7, lid: 0.3, small: 1, cheek: 0.1 }),
  shout: EXP({ open: 1, teeth: 0.8, brow: -0.2, browTilt: -0.7, lid: 0.15, lidTilt: 0.6, frown: 0.4, flare: 1, mw: 0.5, scrunch: 0.3, quiver: 0.2 }),
  cheer: EXP({ open: 0.85, smile: 1, teeth: 1, cheek: 0.9, brow: 0.5, browArc: 0.8, lid: 0.2, mw: 0.8, squint: 0.3 }),
  cheeky: EXP({ smile: 0.8, smirk: 0.8, open: 0.2, teeth: 0.6, brow: 0.3, browTilt: -0.2, asym: 0.9, lid: 0.2, cheek: 0.5, tongueOut: 0.3 }),
  naughty: EXP({ smile: 0.8, smirk: 0.5, lid: 0.28, lidTilt: 0.4, browTilt: -0.5, brow: 0.0, cheek: 0.4, teeth: 0.4, open: 0.1, asym: 0.6 }),
  bossy: EXP({ lid: 0.22, lidTilt: 0.4, browTilt: -0.5, brow: 0.1, frown: 0.4, press: 0.6, flare: 0.3, smirk: 0.3, asym: 0.4 }),
  proud_grin: EXP({ smile: 0.9, teeth: 0.8, open: 0.2, cheek: 0.6, brow: 0.3, browArc: 0.6, lid: 0.12, mw: 0.5 }),
  double_take: EXP({ wide: 1, brow: 1, browArc: 1, open: 0.45, small: 1, mw: -0.2, browL: 0.2, flare: 0.4 }),
  sulk: EXP({ lid: 0.35, frown: 1, press: 0.7, browTilt: 0.7, brow: -0.15, mw: -0.3, mouthY: 0.4, puff: 0.3, lidTilt: -0.2, asym: 0.2 }),
  pout: EXP({ oround: 0.5, frown: 0.9, press: 0.6, browTilt: 0.8, brow: 0.1, lid: 0.15, puff: 0.2, mouthY: 0.3 }),
  gloat: EXP({ smile: 0.6, smirk: 0.6, lid: 0.4, lidTilt: 0.3, brow: 0.35, browArc: 0.5, asym: 0.7, cheek: 0.4, mouthY: 0.2 }),
  relieved_sigh: EXP({ lid: 0.55, open: 0.35, oround: 0.5, browTilt: 0.8, brow: 0.1, smile: 0.2, flare: 0.5 }),
  bored: EXP({ lid: 0.5, smile: -0.08, brow: -0.2, browTilt: 0.2, press: 0.3, mouthY: 0.3, asym: 0.3, frown: 0.2 }),
  dizzy: EXP({ lid: 0.3, open: 0.3, smile: 0.2, browTilt: 0.5, brow: 0.2, wide: 0.3, quiver: 0.5, asym: 0.5 }),
  excited: EXP({ wide: 0.6, brow: 0.7, browArc: 0.9, open: 0.5, smile: 0.9, teeth: 0.9, cheek: 0.7, mw: 0.6, flare: 0.2 }),
  adoring: EXP({ smile: 0.7, lid: 0.35, browTilt: 0.8, brow: 0.2, cheek: 0.5, wide: 0.3, press: 0.0, small: 0.5 }),
  jealous: EXP({ lid: 0.3, lidTilt: 0.3, browTilt: -0.3, brow: -0.1, frown: 0.7, press: 0.6, smirk: 0.5, asym: 0.5, flare: 0.3, mouthY: 0.3 }),
  shy_smile: EXP({ smile: 0.55, lid: 0.28, brow: 0.3, browTilt: 0.8, cheek: 0.4, smirk: 0.2, press: 0.1, asym: 0.3 }),
  tearful_smile: EXP({ smile: 0.8, lid: 0.35, browTilt: 1.0, brow: 0.2, cheek: 0.6, tear: 1, quiver: 0.5, open: 0.1 }),
  evil_laugh: EXP({ smile: 1, open: 0.9, teeth: 1, lid: 0.35, lidTilt: 0.8, browTilt: -1.0, brow: -0.3, scrunch: 0.5, cheek: 0.5, mw: 0.8, flare: 0.5 }),
  snooty: EXP({ lid: 0.45, lidTilt: 0.2, brow: 0.3, browArc: 0.4, smile: -0.05, press: 0.5, mouthY: 0.5, flare: 0.5, scrunch: 0.3, frown: 0.3 }),
  determined_grin: EXP({ smile: 0.75, teeth: 0.8, lid: 0.2, lidTilt: 0.5, browTilt: -0.7, brow: -0.2, press: 0.2, open: 0.12, cheek: 0.5, flare: 0.3 }),
  innocent: EXP({ wide: 0.5, brow: 0.4, browArc: 0.7, browTilt: 0.5, smile: 0.35, small: 0.6, lid: 0.0, cheek: 0.2 }),
  angry_shout: EXP({ open: 0.95, teeth: 0.9, brow: -0.6, browTilt: -1.3, lid: 0.3, lidTilt: 0.9, frown: 0.5, scrunch: 0.6, flare: 1, quiver: 0.3, cheek: 0.3 }),
  wink_smile: EXP({ smile: 0.9, teeth: 0.5, cheek: 0.6, brow: 0.3, smirk: 0.4, asym: 0.6 }),
};
function lerpExp(a, b, t) { const o = {}; for (const k in a) o[k] = a[k] + (b[k] - a[k]) * t; return o; }

// ---------------- eye texture (equirect on the eyeball: iris faces +z at u=0.25) ----------------
const eyeTexCache = new Map();
function eyeTex(iris, sclera) {
  const k = iris + sclera; if (eyeTexCache.has(k)) return eyeTexCache.get(k);
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = sclera; g.fillRect(0, 0, 256, 128);
  const cx = 64, cy = 64, r = 25;
  g.fillStyle = shade(iris, 0.35); g.beginPath(); g.arc(cx, cy, r + 2.5, 0, 7); g.fill();            // limbal ring
  const gr = g.createRadialGradient(cx, cy + 4, 4, cx, cy, r); gr.addColorStop(0, shade(iris, 1.35)); gr.addColorStop(0.7, iris); gr.addColorStop(1, shade(iris, 0.6));
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  g.fillStyle = '#0a0709'; g.beginPath(); g.arc(cx, cy, r * 0.42, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; eyeTexCache.set(k, t); return t;
}

// ---------------- head geometry with per-character face shape ----------------
const HRX = 0.17, HRY = 0.19, HRZ = 0.172;
function headGeometry(F) {
  const g = new THREE.SphereGeometry(1, 72, 52), p = g.attributes.position; const gau = (v, c, w) => Math.exp(-(((v - c) / w) ** 2));
  const ex = F.eyeGap / (HRX * F.w), ey = 0.1;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const front = sstep(-0.1, 0.6, z);
    const jy = sstep(-0.05, -0.95, y);
    x *= 1 - (1 - F.jaw) * jy; z *= 1 - 0.1 * jy;
    if (y < 0) y *= 1 + F.chin * sstep(0, -1, y) * 1.5;
    if (y < -0.55) { const k = sstep(-0.55, -1, y); x *= 1 - 0.18 * k; z += 0.05 * k * front; } // chin point
    x += Math.sign(x) * F.cheek * 0.07 * gau(y, -0.18, 0.28) * (0.3 + 0.7 * front);               // cheekbones
    z += F.brow * 0.06 * gau(y, 0.33, 0.14) * front;                                              // brow ridge
    for (const s of [-1, 1]) z -= 0.05 * gau(x, s * ex, 0.24) * gau(y, ey, 0.17) * front;           // eye sockets
    z += 0.025 * gau(y, 0.7, 0.2) * front;                                                         // forehead
    if (z < 0) z *= 0.95;
    p.setXYZ(i, x * HRX * F.w, y * HRY, z * HRZ);
  }
  g.computeVertexNormals();
  const col = new Float32Array(p.count * 3), bl = F.blush ?? 0.55;   // painted skin variation: cheeks blush, nose tip, ears, under-eyes, forehead light, jaw shade
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(x), front = sstep(-0.01, 0.1, z);
    let r = 1, gg = 1, b = 1; const add = (k, dr, dg, db) => { r *= 1 + (dr - 1) * k; gg *= 1 + (dg - 1) * k; b *= 1 + (db - 1) * k; };
    add(front * bl * gau(ax, 0.085, 0.045) * gau(y, -0.045, 0.05), 1.0, 0.80, 0.78); add(front * gau(ax, 0.0, 0.016) * gau(y, -0.03, 0.02), 1.0, 0.86, 0.84); add(sstep(0.145, 0.17, ax) * gau(y, -0.005, 0.05) * (1 - front), 1.0, 0.82, 0.80);
    add(front * gau(ax, 0.1, 0.04) * gau(y, -0.008, 0.016), 0.93, 0.9, 0.95); add(front * sstep(0.1, 0.17, y) * 0.8, 1.035, 1.03, 1.02); add(sstep(-0.1, -0.19, y) * front * 0.8, 0.95, 0.94, 0.96); add(front * gau(ax, 0.0, 0.05) * gau(y, -0.1, 0.035), 1.0, 0.92, 0.91);
    col[i * 3] = r; col[i * 3 + 1] = gg; col[i * 3 + 2] = b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
// surface lookup table (front of the head) so features sit exactly on the skin
function surfTable(mesh) {
  const rc = new THREE.Raycaster(); const NX = 33, NY = 33, X0 = -0.2, X1 = 0.2, Y0 = -0.25, Y1 = 0.22; const tab = new Float32Array(NX * NY);
  const tmp = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); const old = mesh.material; mesh.material = tmp; mesh.updateMatrixWorld(true);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { rc.set(new THREE.Vector3(lerp(X0, X1, i / (NX - 1)), lerp(Y0, Y1, j / (NY - 1)), 0.6), new THREE.Vector3(0, 0, -1)); const h = rc.intersectObject(mesh, false); tab[j * NX + i] = h.length ? h[0].point.z : 0.05; }
  mesh.material = old;
  return (x, y) => { const u = clamp((x - X0) / (X1 - X0), 0, 1) * (NX - 1), v = clamp((y - Y0) / (Y1 - Y0), 0, 1) * (NY - 1); const i = Math.min(NX - 2, Math.floor(u)), j = Math.min(NY - 2, Math.floor(v)), fu = u - i, fv = v - j;
    return lerp(lerp(tab[j * NX + i], tab[j * NX + i + 1], fu), lerp(tab[(j + 1) * NX + i], tab[(j + 1) * NX + i + 1], fu), fv); };
}


// smooth lofted tube along a polyline (used for brows and lips; rebuilt every frame)
class Strip {
  constructor(parent, mat, n, sides = 8) {
    this.n = n; this.sides = sides; const vc = n * sides + 2; this.pos = new Float32Array(vc * 3); const idx = [];
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + (j + 1) % sides, c = (i + 1) * sides + j, d = (i + 1) * sides + (j + 1) % sides; idx.push(a, c, b, b, c, d); }
    const e0 = n * sides, e1 = n * sides + 1; for (let j = 0; j < sides; j++) { idx.push(e0, j, (j + 1) % sides); idx.push(e1, (n - 1) * sides + (j + 1) % sides, (n - 1) * sides + j); }
    this.geo = new THREE.BufferGeometry(); this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); this.geo.setIndex(idx);
    this.mesh = new THREE.Mesh(this.geo, mat); this.mesh.frustumCulled = false; parent.add(this.mesh);
  }
  // pts: [[x,y,z]...], ry/rz: radii per point
  set(pts, ry, rz) {
    const n = this.n, S = this.sides, P = this.pos;
    for (let i = 0; i < n; i++) { const [x, y, z] = pts[i]; for (let j = 0; j < S; j++) { const a = (j / S) * Math.PI * 2, o = (i * S + j) * 3; P[o] = x; P[o + 1] = y + Math.sin(a) * ry[i]; P[o + 2] = z + Math.cos(a) * rz[i]; } }
    const e0 = n * S * 3, e1 = (n * S + 1) * 3; P[e0] = pts[0][0] - (pts[1][0] - pts[0][0]) * 0.35; P[e0 + 1] = pts[0][1]; P[e0 + 2] = pts[0][2]; P[e1] = pts[n - 1][0] + (pts[n - 1][0] - pts[n - 2][0]) * 0.35; P[e1 + 1] = pts[n - 1][1]; P[e1 + 2] = pts[n - 1][2];
    this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals();
  }
  // vertical tube (rings lie in the xz plane): pts [[x,y,z]], rx/rz radii. Used for the nose ridge.
  setV(pts, rx, rz) {
    const n = this.n, S = this.sides, P = this.pos;
    for (let i = 0; i < n; i++) { const [x, y, z] = pts[i]; for (let j = 0; j < S; j++) { const a = (j / S) * Math.PI * 2, o = (i * S + j) * 3; P[o] = x + Math.sin(a) * rx[i]; P[o + 1] = y; P[o + 2] = z + Math.cos(a) * rz[i]; } }
    const e0 = n * S * 3, e1 = (n * S + 1) * 3; P[e0] = pts[0][0]; P[e0 + 1] = pts[0][1] + rx[0] * 0.6; P[e0 + 2] = pts[0][2]; P[e1] = pts[n - 1][0]; P[e1 + 1] = pts[n - 1][1] - rz[n - 1] * 0.55; P[e1 + 2] = pts[n - 1][2] + rz[n - 1] * 0.25;
    this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals();
  }
  set visible(v) { this.mesh.visible = v; }
}


// =====================================================================================================================
// v10 PIXAR 2.5D HEAD  (sp.pixar = true; factory sets it by default).  Big round cranium, soft full cheeks, small rounded chin,
// LARGE glossy eyes set at mid-head, chunky expressive brows, small button nose, clean soft mouth, sculpted hair locks.
// The face rig (lids, brows, lips, jaw, visemes, wrinkles) is the SAME as v9, so every emotion / lip-sync / gesture keeps working.
// =====================================================================================================================
const gauPX = (v, c, w) => Math.exp(-(((v - c) / w) ** 2));
function headGeometryPX(F, ws = 160, hs_ = 120) {
  const g = new THREE.SphereGeometry(1, ws, hs_), p = g.attributes.position;
  const ex = F.eyeGap / (HRX * F.w), ey = F.eyeY / HRY;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const front = sstep(-0.1, 0.6, z), low = sstep(0.05, -1.0, y), ax = Math.abs(x);
    // HUMAN head: egg cranium, face = front half, defined jaw angle + chin, real nose in profile
    x *= 0.93; if (y > 0) y *= 1 + (F.crown || 0) * sstep(0.3, 1, y);
    if (y < 0) y *= 1.18 + 0.4 * F.chin;                                                                            // long lower face (adult)
    const yy = y / 1.18, jt = 0.1 * sstep(-0.1, -0.6, yy) + 0.9 * Math.pow(sstep(-0.6, -1.02, yy), 1.3); const jw = lerp(1, (0.5 + 0.3 * F.jaw) * (F.chinW ?? 1), jt) * (1 - 0.1 * (1 - F.jaw) * gauPX(yy, -0.35, 0.2)); x *= jw;                     // jaw taper -> chin
    if (y < 0) z *= z > 0 ? lerp(1, 0.92, low) : lerp(1, 0.5, low);                                                 // jaw/neck pulls in behind, face stays forward
    if (y > 0 && z < 0) z *= 1.06;                                                                                  // back of skull
    z -= 0.05 * front * gauPX(x, 0, 0.7) * gauPX(y, 0.1, 0.55); z += (F.fore || 0) * gauPX(y, 0.55, 0.2) * front;                                                     // flatter face plane
    for (const s of [-1, 1]) z -= 0.085 * gauPX(x, s * ex, 0.17) * gauPX(y, ey, 0.13) * front;                      // eye sockets
    z += (0.04 + F.brow * 0.04) * gauPX(y, ey + 0.2, 0.09) * gauPX(x, 0, 0.55) * front;                            // brow ridge
    x += Math.sign(x) * (0.015 + F.cheek * 0.03) * gauPX(y, ey - 0.22, 0.16) * front;                             // cheekbones
    z += 0.03 * gauPX(ax, 0.4, 0.15) * gauPX(y, ey - 0.25, 0.14) * front;
    { const ny = (F.eyeY - 0.034 * F.eyeSize - 0.022 * F.noseL) / HRY - 0.02, t = clamp((ey + 0.05 - y) / (ey + 0.05 - ny), 0, 1);
      const pr = y >= ny ? (0.02 + 0.2 * F.noseL * Math.pow(t, 1.35 - 0.4 * (F.nUp || 0)) + 0.03 * (F.nHump || 0) * gauPX(t, 0.45, 0.2)) * sstep(ey + 0.12, ey - 0.02, y) : (0.02 + 0.2 * F.noseL) * gauPX(y, ny, 0.055);
      z += pr * gauPX(x, 0, (0.045 + 0.05 * t) * F.noseW) * front; }                                               // nose: bridge -> tip -> under
    z += 0.035 * gauPX(y, -0.62, 0.22) * gauPX(x, 0, 0.32) * front;                                                // muzzle (mouth area)
    z += 0.06 * gauPX(y, -1.0, 0.13) * gauPX(x, 0, 0.25) * front;                                                  // chin forward
    if (z < 0) z *= 0.97;
    p.setXYZ(i, x * HRX * F.w, y * HRY, z * HRZ);
  }
  g.computeVertexNormals();
  const col = new Float32Array(p.count * 3), bl = F.blush ?? 0.7, nrm = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(x), front = sstep(-0.01, 0.1, z);
    let r = 1, gg = 1, b = 1; const add = (k, dr, dg, db) => { r *= 1 + (dr - 1) * k; gg *= 1 + (dg - 1) * k; b *= 1 + (db - 1) * k; };
    add(sstep(0.15, -0.75, nrm.getY(i)) * sstep(-0.08, -0.15, y), 0.82, 0.76, 0.78);                   // under-jaw / under-chin occlusion: the jaw reads clearly against the neck
    add(front * bl * gauPX(ax, 0.095, 0.05) * gauPX(y, -0.06, 0.045), 1.02, 0.83, 0.82);                // rosy cheeks
    add(front * gauPX(ax, 0.0, 0.02) * gauPX(y, -0.045, 0.022), 1.0, 0.9, 0.88);                        // warm nose tip
    add(sstep(0.14, 0.17, ax) * (1 - front) * gauPX(y, 0.0, 0.06), 1.0, 0.85, 0.83);                    // ears warm
    add(front * sstep(0.08, 0.17, y) * 0.7, 1.03, 1.025, 1.02);                                        // forehead light
    add(sstep(-0.08, -0.2, y) * front * 0.7, 0.96, 0.94, 0.95);
    if (F.beardMul) { const my = F.mouthY ?? -0.122, bm = F.beardMul, nb = sstep(-0.06, -0.085, y);              // painted beard / stubble that hugs the jaw
      let k = sstep(-0.045, -0.095, y) * sstep(0.045, 0.085, ax) * sstep(0.17, 0.12, ax) + nb * sstep(0.03, 0.0, z < 0 ? -1 : 0) * 0;
      k = Math.max(k, sstep(my + 0.0, my - 0.02, y) * (1 - sstep(0.1, 0.16, ax)));                                   // chin + jaw under the mouth
      if (F.mustache) k = Math.max(k, sstep(-0.085, -0.095, y) * sstep(my + 0.004, my + 0.014, y) * sstep(0.055, 0.035, ax));
      k *= (1 - gauPX(y, my, 0.009) * sstep(0.05, 0.03, ax)) * sstep(-0.5, 0.1, z / 0.17) * (F.beardFull > 0.6 ? 1 : sstep(-0.21, -0.17, y) * 0 + 1);
      add(k * F.beardK, bm[0], bm[1], bm[2]); }                                        // jaw cooler
    add(front * gauPX(ax, F.eyeGap, 0.045) * gauPX(y, F.eyeY - 0.045, 0.012) * 0.6, 0.95, 0.92, 0.95);  // soft under-eye
    col[i * 3] = r; col[i * 3 + 1] = gg; col[i * 3 + 2] = b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
// big glossy cartoon eye: large iris with depth (dark rim, radial fibres, lighter lower half), big pupil, lid shadow painted at the top
const eyeTexPXc = new Map();
export function eyeTexPX(iris, sclera, pupil = 0.46) {
  const k = iris + sclera + pupil; if (eyeTexPXc.has(k)) return eyeTexPXc.get(k);
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  const sg = g.createLinearGradient(0, 0, 0, 256); sg.addColorStop(0, shade(sclera, 0.72)); sg.addColorStop(0.3, shade(sclera, 0.96)); sg.addColorStop(0.55, sclera); sg.addColorStop(1, shade(sclera, 0.9));
  g.fillStyle = sg; g.fillRect(0, 0, 512, 256);
  const cx = 128, cy = 128, r = 66;
  { const lg = g.createRadialGradient(cx, cy, r * 0.8, cx, cy, r * 1.25); lg.addColorStop(0, 'rgba(0,0,0,0.18)'); lg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = lg; g.beginPath(); g.arc(cx, cy, r * 1.25, 0, 7); g.fill(); }
  g.fillStyle = shade(iris, 0.3); g.beginPath(); g.arc(cx, cy, r + 4, 0, 7); g.fill();
  const gr = g.createRadialGradient(cx, cy + r * 0.25, r * 0.1, cx, cy, r); gr.addColorStop(0, shade(iris, 1.7)); gr.addColorStop(0.45, shade(iris, 1.25)); gr.addColorStop(0.8, iris); gr.addColorStop(1, shade(iris, 0.55));
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  for (let i = 0; i < 90; i++) { const a = (i / 90) * 6.283 + Math.sin(i * 7.1) * 0.05, r0 = r * (0.42 + 0.08 * Math.sin(i * 3.3)), r1 = r * (0.86 + 0.1 * Math.sin(i * 5.7)); g.strokeStyle = i % 2 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.13)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke(); }
  { const tg = g.createLinearGradient(0, cy - r, 0, cy + r); tg.addColorStop(0, 'rgba(0,0,0,0.38)'); tg.addColorStop(0.45, 'rgba(0,0,0,0)'); g.fillStyle = tg; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); }  // upper-lid shadow on the iris
  g.fillStyle = '#07050a'; g.beginPath(); g.arc(cx, cy, r * pupil, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; eyeTexPXc.set(k, t); return t;
}
function buildFacePX(P, sp, F, skin, skinHex, surf) {
  const fr = P.faceRoot, eg = F.eyeGap, ey = F.eyeY, ER = 0.03 * F.eyeSize;
  P.eyes = []; const sclera = sp.sclera || '#f6f2ee'; const etex = eyeTexPX(sp.eyeColor || '#5a3a20', sclera, F.pupil ?? 0.46);
  const ballMat = C.toon({ color: new THREE.Color(0xffffff), map: etex, unlit: 0.55, noInk: 1, spec: 1.1, shin: 160, skin: 0.6 });
  const lidMat = M(shade(skinHex, 0.99), { side: THREE.DoubleSide, unlit: 0.08, skin: 1 }), lash = M(sp.lashColor || '#1a1012', { noInk: 1 }), glintM = M('#ffffff', { unlit: 1, noInk: 1 });
  const lashW = sp.lashes ? 0.26 : 0.11;
  for (const s of [-1, 1]) {
    const eg_ = new THREE.Group(); const z = surf(s * eg, ey) - ER * 0.5; eg_.position.set(s * eg, ey, z); eg_.scale.set(F.eyeW || 1, 1.04 * (F.eyeH || 1), 0.92); eg_.rotation.z = s * (F.eyeTilt || 0); fr.add(eg_);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(ER, 40, 28), ballMat); ball.frustumCulled = false; eg_.add(ball);
    // catch-lights: big soft key glint upper-left + tiny fill glint lower-right (they stay put while the iris moves = alive eyes)
    const gl = new THREE.Group(); eg_.add(gl); S_(gl, glintM, ER * 0.17, -ER * 0.33, ER * 0.36, ER * 0.88, 1, 1.15, 0.5); S_(gl, glintM, ER * 0.075, ER * 0.3, -ER * 0.28, ER * 0.93, 1, 1, 0.5);
    const up = new THREE.Mesh(new THREE.SphereGeometry(ER * 1.08, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2), lidMat); up.frustumCulled = false; eg_.add(up);
    const lo = new THREE.Mesh(new THREE.SphereGeometry(ER * 1.06, 36, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lidMat); lo.frustumCulled = false; eg_.add(lo);
    const ln = new THREE.Mesh(new THREE.TorusGeometry(ER * 1.085, ER * lashW, 8, 36, Math.PI), lash); ln.rotation.x = Math.PI / 2; ln.scale.set(1, 1, 0.55); ln.frustumCulled = false; up.add(ln);
    if (sp.lashes) for (const k of [0.05, 0.16, 0.28, 0.4]) { const fl = S_(up, lash, ER * 0.2, s * ER * (1.02 - k * 0.6), 0, ER * (0.3 - k), 1.9, 0.38, 0.5); fl.rotation.z = -s * (0.5 + k); }   // little lash flicks at the outer corner
    const ln2 = new THREE.Mesh(new THREE.TorusGeometry(ER * 1.06, ER * 0.035, 6, 30, Math.PI), M(shade(skinHex, 0.86), { noInk: 1 })); ln2.rotation.x = Math.PI / 2; ln2.frustumCulled = false; lo.add(ln2);
    const bag = null;
    P.eyes.push({ s, g: eg_, ball, up, lo, ER, bag, glint: gl });
  }
  P.browMat = M(sp.browColor || sp.hair || '#241a14', { noInk: 0.7, spec: 0.08 }); P.browN = 11; P.brows = [];
  for (const s of [-1, 1]) P.brows.push({ s, st: new Strip(fr, P.browMat, P.browN, 10) });
  P.browTh = (sp.browW || 30) * 0.00034; P.browY0 = ey + ER * 1.75; P.browK = 1.15;
  // ---- button nose: soft bridge + round tip + tiny alae (no dark nostril holes from the front) ----
  const nz = (y) => surf(0, y), nm = M(mixHex(skinHex, '#e07a68', 0.08), { unlit: 0.04, spec: 0.1, shin: 40, skin: 1, noInk: 0.75 }); const nL = F.noseL, nW = F.noseW;
  const ny = ey - ER * 1.15 - 0.022 * nL;
  const tipR = 0.0125 * nW * (0.85 + 0.15 * nL), tipZ = nz(ny) - tipR * 0.35 + 0.003 * nL;
  if (false) { const N = 8, st = new Strip(fr, nm, N, 12), pts = [], rx = [], rz = [];
    for (let i = 0; i < N; i++) { const u = i / (N - 1), y = lerp(ey - ER * 0.2, ny + tipR * 0.2, u), e = u * u * (3 - 2 * u), r = lerp(0.006, tipR * 0.78, e) * (i ? 1 : 0.8) * nW / Math.max(nW, 0.01); pts.push([0, y, lerp(nz(y) - 0.002, tipZ - tipR * 0.15, e * e)]); rx.push(r * nW); rz.push(r * 1.2); }
    st.setV(pts, rx, rz); }
  P.noseTip = S_(fr, nm, tipR, 0, ny, tipZ, 1.0, 0.85, 1.0); P.noseTip.visible = false;
  P.alae = []; for (const s of [-1, 1]) { const m = S_(fr, nm, 0.0065 * nW, s * 0.0118 * nW, ny - 0.005, nz(ny - 0.005) - 0.0075, 0.8, 0.7, 0.6); P.alae.push({ m, s, x0: s * 0.0148 * nW, b: m.scale.clone() }); }
  P.nostrils = []; for (const s of [-1, 1]) { const m = S_(fr, M(shade(skinHex, 0.45), { noInk: 1 }), 0.0032, s * 0.0085 * nW, ny - tipR * 0.78, nz(ny) + 0.006 * nL + tipR * 0.25, 1.1, 0.45, 0.5); P.nostrils.push({ m, s, x0: s * 0.0085 * nW, b: m.scale.clone() }); }
  P.noseParts = [[P.noseTip, P.noseTip.position.y]];
  const tearMat = M('#cfe6ff', { unlit: 0.8, noInk: 1 }); P.tears = []; for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const m = S_(fr, tearMat, 0.0055, 0, 0, 0, 0.9, 1.4, 0.9); m.visible = false; P.tears.push({ m, s, i }); }
  P.sweatD = S_(fr, tearMat, 0.006, 0.11, 0.09, 0, 0.9, 1.5, 0.9); P.sweatD.visible = false;
  // ---- mouth: thin soft upper lip, fuller lower lip, colour close to skin (lipstick only when sp.lip is given) ----
  const lipC = sp.lip || mixHex(skinHex, '#b04a5c', sp.pixar ? 0.45 : 0.3);
  P.lipMat = M(lipC, { unlit: 0.06, noInk: 1, spec: 0.22, shin: 36, skin: 0.7 }); P.lipN = 15;
  const mlMat = M('#3a0d14', { noInk: 1 });
  P.upS = new Strip(fr, P.lipMat, P.lipN, 8); P.loS = new Strip(fr, P.lipMat, P.lipN, 8); P.mlS = new Strip(fr, mlMat, P.lipN, 4);
  P.mouthIn = S_(fr, M('#4a0f1a', { noInk: 1 }), 0.02, 0, -0.1, 0, 1, 1, 0.5); P.mouthIn.visible = false;
  P.teeth = S_(fr, M('#fbf8f2', { unlit: 0.6, noInk: 1 }), 0.02, 0, -0.1, 0, 1, 0.3, 0.4); P.teeth.visible = false;
  P.tongue = S_(fr, M('#e06a7e', { unlit: 0.3, noInk: 1 }), 0.012, 0, -0.1, 0, 1.5, 0.45, 0.8); P.tongue.visible = false;
  P.teethLo = S_(fr, M('#f4efe6', { unlit: 0.5, noInk: 1 }), 0.02, 0, -0.1, 0, 1, 0.3, 0.4); P.teethLo.visible = false;
  P.mouthY0 = F.mouthY ?? -0.122; P.lipThin = 1.05; P.lipZ = 0.6; P.mouthK = 0.82;
  P._buildDecals(skinHex, surf, F);
  // ears: rounder, set a bit lower (cartoon)
  for (const s of [-1, 1]) { const x = s * HRX * F.w * 0.93; const e = S_(fr, skin, 0.04 * F.ear, x, -0.03, -0.012, 0.42, 1.0, 0.8); e.rotation.z = -s * 0.12; S_(fr, M(shade(skinHex, 0.82), { skin: 1 }), 0.022 * F.ear, x + s * 0.007, -0.03, -0.004, 0.35, 0.78, 0.6); }
  // freckles / age lines
  if (sp.freckles) { const fm = M(shade(skinHex, 0.84), { noInk: 1, unlit: 0.3 }); for (let i = 0; i < 18; i++) { const s = i % 2 ? 1 : -1, a = Math.sin(i * 12.9) * 0.5 + 0.5, b = Math.sin(i * 7.3) * 0.5 + 0.5, x = s * (0.03 + 0.06 * a), y = ny + 0.01 - 0.03 * b; S_(fr, fm, 0.0017, x, y, surf(x, y) - 0.0002, 1, 1, 0.15); } }
  if (F.age > 0.3 || sp.wrinkles) { const w = M(shade(skinHex, 0.75), { noInk: 1 }); const a = Math.max(F.age, sp.wrinkles || 0);
    for (let i = 0; i < 3; i++) { const y = P.browY0 + 0.03 + i * 0.016; const b = B_(fr, w, 0.08 - i * 0.012, 0.0018, 0.002, 0, y, surf(0, y) + 0.001); b.visible = a > 0.35 + i * 0.15; }
  }
}
// sculpted hair SHELL (Pixar/Incredibles style): the head surface itself pushed outward by a thickness field, with a designed hairline
// (scalloped tufts at the edge), sculpted strand grooves, a quiff / fringe / bob flare per style. Uncovered vertices sink under the skin.
function buildHairPX(P, sp, hs) {
  const st = sp.hairStyle; if (!st || st === 'none') return;
  const col = sp.hair || '#2a1e18', F = P.F;
  const seed = (P.seed || 1) * 1.37 + 5, rnd = (i) => { const x = Math.sin(seed * 12.9 + i * 78.233) * 43758.5453; return x - Math.floor(x); };
  const S = { // hf = hairline height at the forehead, hsd = at the side (above the ear), hb = at the nape. T = thickness (head units), g = groove depth, n = grooves around
    short: { hf: 0.56, hsd: -0.02, hb: -0.5, T: 0.045, top: 0.03, g: 0.22, n: 22, quiff: 0.05, side: 0 },
    crop: { hf: 0.6, hsd: -0.05, hb: -0.55, T: 0.02, top: 0.01, g: 0.12, n: 30, quiff: 0.0, side: 0 },
    side: { hf: 0.5, hsd: -0.02, hb: -0.5, T: 0.05, top: 0.03, g: 0.22, n: 20, quiff: 0.02, side: 1 },
    curly: { hf: 0.55, hsd: 0.0, hb: -0.5, T: 0.075, top: 0.05, g: 0.0, n: 0, quiff: 0, side: 0, curl: 1 },
    afro: { hf: 0.58, hsd: 0.0, hb: -0.42, T: 0.2, top: 0.1, g: 0.0, n: 0, quiff: 0, side: 0, curl: 1 },
    bob: { hf: 0.32, hsd: -0.72, hb: -0.78, T: 0.05, top: 0.025, g: 0.2, n: 26, quiff: 0, side: 0.6, flare: 0.05, bang: 1 },
    bun: { hf: 0.6, hsd: -0.05, hb: -0.45, T: 0.025, top: 0.012, g: 0.18, n: 28, quiff: 0, side: 0.3, bun: 1 },
    gray: { hf: 9, hsd: -0.1, hb: -0.5, T: 0.03, top: 0, g: 0.2, n: 26, quiff: 0, side: 0, bald: 1 },
  }[st] || null; if (!S) return;
  const unit = new THREE.SphereGeometry(1, 128, 96).attributes.position, g = headGeometryPX(F, 128, 96); g.computeVertexNormals();
  const pos = g.attributes.position, nor = g.attributes.normal, n = pos.count, part = S.side ? 0.32 : 0;
  const tmp = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const ux = unit.getX(i), uy = unit.getY(i), uz = unit.getZ(i), phi = Math.atan2(ux, uz), a = Math.abs(phi);
    let h = a < 1.5708 ? lerp(S.hsd, S.hf, sstep(1.2, 0.45, a)) : lerp(S.hsd, S.hb, sstep(1.75, 2.7, a));
    if (!S.bang) h += 0.06 * gauPX(a, 0.62, 0.16) * (sp.lashes ? 0.3 : 1);                         // temple recession
    h += 0.01 * Math.sin(phi * 7 + seed);                       // scalloped tufts along the edge
    if (S.bald) { h = Math.max(h, 0); }
    let c = sstep(h - 0.05, h + 0.06, uy); if (S.bald) c *= sstep(0.55, 0.3, uy) * sstep(-0.2, 0.2, -uz + 0.6);   // gray: crown bald, a horseshoe of hair round the back
    if (S.bang && a < 0.9) c = Math.max(c, sstep(S.hf - 0.04, S.hf + 0.05, uy));
    // thickness: more volume on top, grooves along the flow from the crown/parting, edge taper
    const px = ux - part; const flowA = Math.atan2(px, uy * 0.8 + 0.25);
    const groove = S.n ? Math.pow(Math.abs(Math.sin((a < 1.2 ? flowA * 1.6 : phi) * S.n * 0.5 + seed)), 0.6) : 1;
    let T = S.T + S.top * sstep(0.0, 0.95, uy);
    T *= 1 - S.g + S.g * groove;
    if (S.curl) T += 0.03 * (Math.sin(ux * 31 + seed) * Math.sin(uy * 29) * Math.sin(uz * 33 + seed)) + 0.02;
    T += S.quiff * gauPX(phi, part * 0.4, 0.5) * gauPX(uy, 0.72, 0.16);                                          // front quiff / lift
    if (S.side) T += 0.03 * S.side * gauPX(px, 0.2, 0.35) * gauPX(uy, 0.6, 0.2) * sstep(-0.2, 0.5, uz);           // side sweep volume
    if (S.flare) T += S.flare * sstep(-0.1, -0.75, uy) * sstep(0.5, 1.2, a);                                       // bob flares out at the ends
    const off = lerp(-0.012, T, Math.pow(sstep(0.0, 0.6, c), 0.7));
    tmp.set(pos.getX(i), pos.getY(i), pos.getZ(i)); const nx = nor.getX(i), ny = nor.getY(i), nz = nor.getZ(i);
    pos.setXYZ(i, tmp.x + nx * off * HRX * 1.0, tmp.y + ny * off * HRY + (S.bang && c > 0.5 && a < 0.9 ? -0.01 * c : 0), tmp.z + nz * off * HRZ);
  }
  g.deleteAttribute('color'); g.computeVertexNormals();
  // per-vertex colour: darker in the grooves and roots, lighter on the crests = sculpted read
  const cc = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const ux = unit.getX(i), uy = unit.getY(i); const k = 0.82 + 0.25 * sstep(-0.5, 0.9, uy) + 0.05 * Math.sin(Math.atan2(ux, unit.getZ(i)) * 22 + seed); cc[i * 3] = k; cc[i * 3 + 1] = k; cc[i * 3 + 2] = k; }
  g.setAttribute('color', new THREE.BufferAttribute(cc, 3));
  const mat = M(col, { spec: 0.06, shin: 8, hair: 1, vertexColors: true });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; P.faceRoot.add(m); P.hairMesh = m;
  if (S.bun) { const b = S_(P.faceRoot, M(col, { hair: 1, spec: 0.06 }), 0.075, 0, 0.17, -0.11, 1, 0.92, 1); }
}

// ---- v10 PIXAR ACTING LAYER: applied to every pose of a pixar character (pose.noLife = true turns it off) ----
//  * eye darts (saccades): the eyes jump to a new nearby target every 0.5-1.9 s and HOLD (living, thinking eyes) - bigger when nervous/curious, tiny when sad/calm
//  * expression push: faces read bigger (brows, lids, mouth corners x1.22), like feature-animation acting
//  * head settle: tiny head nods/tilts that follow the eye darts (the head leads with the eyes, then settles)
const hsh = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const DART = { nervous: 1.6, scared: 1.7, terrified: 1.8, panic: 2, curious: 1.3, suspicious: 1.4, excited: 1.2, sad: 0.5, grief: 0.4, calm: 0.7, tired: 0.5, sleepy: 0.3, love: 0.6, adoring: 0.5 };
function pixarLife(P, p) {
  const t = p.t || 0, sd = (P.seed || 1) * 0.731, amp = (DART[p.expr] ?? 1) * (p.dartK ?? 1);
  let k = 0, acc = 0; const period = (i) => 0.5 + 1.4 * hsh(sd + i * 3.17) / Math.max(0.6, amp * 0.8);
  while (acc + period(k) < t && k < 4000) { acc += period(k); k++; }
  const into = t - acc, jump = Math.min(1, into / 0.05);   // a saccade lasts ~50 ms
  const tgt = (i) => [(hsh(sd + i * 7.31) - 0.5) * 0.34 * amp, (hsh(sd + i * 5.11) - 0.5) * 0.18 * amp];
  const a = tgt(k - 1), b = tgt(k), e = [a[0] + (b[0] - a[0]) * jump, a[1] + (b[1] - a[1]) * jump];
  const lk = p.look || [0, 0], q = { ...p, look: [lk[0] + e[0], lk[1] + e[1]], exScale: (p.exScale ?? 1) * 1.1 };
  const settle = Math.min(1, into / 0.35), hd = p.head || { yaw: 0, pitch: 0, roll: 0 };
  q.head = { ...hd, yaw: (hd.yaw || 0) + (a[0] + (b[0] - a[0]) * settle) * 6 * (p.headLife ?? 1), pitch: (hd.pitch || 0) - (a[1] + (b[1] - a[1]) * settle) * 5 * (p.headLife ?? 1), roll: (hd.roll || 0) + Math.sin(t * 0.7 + sd) * 1.2 };
  // extra blink right on a big dart (natural)
  const big = Math.abs(b[0] - a[0]) > 0.2 * amp && into < 0.16 ? Math.sin(Math.PI * into / 0.16) : 0; q.blink = Math.max(p.blink || 0, big);
  return q;
}
const HAND_SIDES = { L: -1, R: 1 };
export class Person {
  constructor(spec) {
    this.sp = spec; const sp = spec; const hs = sp.headScale || 1; this.seed = sp.seed || 0;   // (seed must exist before the hair/face are built)
    this.F = { ...FACES.oval, age: 0, eyeY: 0.02, noseUp: 0, ...(typeof sp.face === 'string' ? FACES[sp.face] : sp.face) };
    const F = this.F, bd = { w: 1, d: 1, shoulder: 1, belly: 0, arm: 1, leg: 1, ...(sp.build || {}) };
    this.bd = bd; this.height = sp.height ?? 0.9; this.cycLen = 1.3 * this.height;
    this.root = new THREE.Group(); this.root.scale.setScalar(this.height);
    this.pelvis = new THREE.Group(); this.root.add(this.pelvis); this.torso = new THREE.Group(); this.pelvis.add(this.torso);
    const skinHex = sp.skin || SKIN.wheatish; this.skinHex = skinHex;
    const skin = M(skinHex, { unlit: sp.skinUnlit ?? 0.1, spec: 0.055, shin: 30, skin: 1 }), skinHead = M(skinHex, { unlit: sp.skinUnlit ?? 0.1, spec: 0.055, shin: 30, skin: 1, vertexColors: true }), bot = fabricMat(sp.bottom || '#3a3836', sp.bottomPattern), top = fabricMat(sp.top || '#8a8a8a', sp.topPattern), shoe = M(sp.shoe || '#2a2420', { spec: 0.25, shin: 40 });
    const kameez = sp.kameez ? (typeof sp.kameez === 'object' ? sp.kameez : {}) : null;
    const coat = sp.coat ? M(sp.coat) : null; const upper = coat || (kameez ? fabricMat(kameez.color || sp.top || '#8a8a8a', sp.topPattern) : top);
    this.upperMat = upper;
    // ---- torso ----
    const tp = [[0.001, -0.06], [0.15, -0.05], [0.17, 0.05], [0.15, 0.2], [0.162, 0.34], [0.185, 0.48], [0.18, 0.56], [0.12, 0.61], [0.055, 0.63], [0.001, 0.64]];
    this.tm = lathe(tp, upper, this.torso, 0.68 * bd.d, 28); this.tm.scale.x = bd.w;
    if (bd.belly && !sp.pixar) S_(this.torso, upper, 0.16, 0, 0.13, 0.015, bd.w * 1.02, 0.85, 0.72 + bd.belly * 1.1);
    // pelvis block + belt so legs never emerge from nowhere
    this.pelvisBlock = S_(this.pelvis, bot, 0.16, 0, -0.02, 0, bd.w * 1.05, 0.7, 0.72);
    if (sp.belt !== false && !coat && !kameez) this.beltMesh = B_(this.torso, M(sp.beltColor || '#1b1714'), 0.33 * bd.w, 0.035, 0.235 * bd.d, 0, 0.0, 0);
    // coat / kameez: panels attached to each thigh
    this.panels = [];
    const upLen = coat ? (sp.jacket ? 0 : sp.straightCoat ? 0.5 : sp.longCoat ? 0.76 : sp.coatLen ? 0.3 : 0.66) : kameez ? (kameez.len || 0.62) : 0;
    const flare = kameez ? 0.06 : sp.jacket ? 0.015 : sp.straightCoat ? 0.1 : sp.longCoat ? 0.17 : sp.coatLen ? 0.05 : 0.15;
    if (upLen) for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * bd.w, 0.12 * bd.w + flare * 0.7, 1, 18, 1, true), upper); m.material = (sp.trim && kameez) ? fabricMat(kameez.color || sp.top, { type: 'border', c2: sp.trim }, { side: THREE.DoubleSide }) : M(sp.coat || kameez.color || sp.top, { side: THREE.DoubleSide }); m.frustumCulled = false; this.pelvis.add(m); m.userData.len = upLen; this.panels.push({ m, s }); }
    if (coat) {
      if (!sp.coatLen) this.coatBand = B_(this.torso, M(shade(sp.coat, 0.8)), 0.36 * bd.w, 0.05, 0.26, 0, 0.2, 0);
      for (const s of [-1, 1]) { const c = B_(this.torso, M(shade(sp.coat, 0.9)), 0.1, 0.18, 0.05, s * 0.085, 0.56, 0.1); c.rotation.z = -s * 0.5; c.rotation.x = -0.2; }
      { const sh = new THREE.Shape(); sh.moveTo(-0.055, 0); sh.lineTo(0.055, 0); sh.lineTo(0, -0.2); sh.closePath(); const vm = new THREE.Mesh(new THREE.ShapeGeometry(sh), M(sp.shirt || '#a9a493', { side: THREE.DoubleSide })); vm.position.set(0, 0.62, 0.128); vm.rotation.x = -0.12; this.torso.add(vm); }
      if (!sp.noTie) B_(this.torso, M(sp.tie || '#6b2a2f'), 0.03, 0.17, 0.012, 0, 0.5, 0.134);
      if (sp.lanyard) { for (const s of [-1, 1]) { const l = B_(this.torso, M(sp.lanyard), 0.014, 0.3, 0.012, s * 0.05, 0.5, 0.14); l.rotation.z = s * 0.18; } B_(this.torso, M('#f2f0ea', { noInk: 1 }), 0.075, 0.1, 0.012, 0, 0.3, 0.158); }
      if (sp.bag) { const bg = B_(this.torso, M(sp.bag), 0.2, 0.15, 0.07, -0.19, 0.12, 0.04); bg.rotation.z = 0.1; const st = B_(this.torso, M(sp.bag), 0.02, 0.62, 0.014, -0.06, 0.34, 0.13); st.rotation.z = -0.5; }
    } else {
      { const cl = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.118, 0.05, 20, 1, true), M(sp.collar || shade(sp.top || '#8a8a8a', 1.12), { side: THREE.DoubleSide })); cl.position.set(0, 0.62, 0.005); cl.scale.z = 0.85; this.torso.add(cl); }
      if (kameez) { B_(this.torso, M(shade(kameez.color || sp.top, 0.82)), 0.012, 0.2, 0.01, 0, 0.5, 0.125); for (const i of [0, 1, 2]) S_(this.torso, M(shade(kameez.color || sp.top, 0.6)), 0.007, 0, 0.58 - i * 0.07, 0.123); }
      if (sp.apron) { const ap = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.26, 0.58, 20, 1, true, -1.0, 2.0), M(sp.apron, { side: THREE.DoubleSide })); ap.scale.z = 0.72; ap.position.set(0, 0.28, 0.01); this.torso.add(ap); B_(this.torso, M(sp.apron), 0.19, 0.2, 0.03, 0, 0.5, 0.125); }
      if (sp.waistcoat) { this.waistcoatMesh = B_(this.torso, M(sp.waistcoat), 0.3 * bd.w, 0.36, 0.22 * bd.d, 0, 0.38, 0.015); }
    }
    this.LS = 0.2 * bd.shoulder * bd.w; this.SY = 0.55;
    this.trap = []; for (const s of [-1, 1]) { const tr = S_(this.torso, upper, 0.09, s * 0.1 * bd.w, 0.6, 0, 1.3, 0.55, 0.9); tr.rotation.z = -s * 0.35; this.trap.push(tr); }
    // ---- neck ----
    { const ng = new THREE.CylinderGeometry(sp.pixar ? (sp.sex === 'f' ? 0.045 : 0.052) : 0.074, sp.pixar ? (sp.sex === 'f' ? 0.064 : 0.074) : 0.098, 0.26, 20, 8);
      { const q = ng.attributes.position, c = new Float32Array(q.count * 3); for (let i = 0; i < q.count; i++) { const t = 0.45 + 0.55 * sstep(-0.12, 0.02, q.getY(i)) * (0.75 + 0.25 * sstep(-0.5, 0.8, q.getZ(i) / 0.07)), k = sp.pixar ? t : 0; c[i * 3] = 1 - 0.38 * k; c[i * 3 + 1] = 1 - 0.46 * k; c[i * 3 + 2] = 1 - 0.42 * k; } ng.setAttribute('color', new THREE.BufferAttribute(c, 3)); }   // neck darker under the jaw (cast shadow) so chin and neck never blend
      const nk = new THREE.Mesh(ng, (globalThis.location && location.search.includes("dbgNeck")) ? M("#ff00ff") : skinHead); nk.position.set(0, 0.7, 0.005); this.torso.add(nk); this.neckMesh = nk; this.neckBase = S_(this.torso, skin, 0.1, 0, 0.62, 0, 1.2, 0.6, 1.0); if (sp.pixar) this.neckBase.scale.set(0.1, 0.04, 0.08); }
    // ---- head ----
    this.head = new THREE.Group(); this.head.position.set(0, 0.875 + (sp.pixar ? (hs - 1) * 0.17 : 0), 0.01); this.torso.add(this.head);
    this.faceRoot = new THREE.Group(); this.faceRoot.scale.setScalar(hs); this.head.add(this.faceRoot);
    if (sp.pixar && (sp.beard || sp.stubble)) { const sk = new THREE.Color(sp.skin || '#e0b090'), bc = new THREE.Color(sp.beard || mixHex(sp.skin || '#e0b090', sp.stubble, 0.6)); F.beardMul = [bc.r / Math.max(0.05, sk.r), bc.g / Math.max(0.05, sk.g), bc.b / Math.max(0.05, sk.b)].map((v) => Math.min(1.1, v)); F.beardK = sp.beard ? 0.4 + 0.3 * (sp.beardFull ?? 1) : 0.3; F.beardFull = sp.beard ? (sp.beardFull ?? 1) : 0.6; F.mustache = !!sp.mustache || (sp.beard && (sp.beardFull ?? 1) > 0.5); }
    const hmesh = new THREE.Mesh(sp.pixar ? headGeometryPX(F) : headGeometry(F), skinHead); hmesh.frustumCulled = false; this.faceRoot.add(hmesh); this.headMesh = hmesh;
    const surf = surfTable(hmesh); this.surf = surf;
    if (sp.pixar) buildFacePX(this, sp, F, skin, skinHex, surf); else this._buildFace(sp, F, skin, skinHex, surf); this._initJaw();
    this._buildHair(sp, hs);
    // ---- limbs ----
    this.limb = {}; const mk = (n, mat, rd, rp, parent) => { const m = new THREE.Mesh(taperG(rd, rp), mat); m.userData.r = 1; m.frustumCulled = false; parent.add(m); this.limb[n] = m; };
    const sleeveMat = coat || (sp.sleeve ? M(sp.sleeve) : upper); const foreMat = (coat || sp.longSleeve || kameez) ? sleeveMat : skin; const A = bd.arm;
    mk('aL', sleeveMat, 0.048 * A, 0.058 * A, this.torso); mk('aR', sleeveMat, 0.048 * A, 0.058 * A, this.torso); mk('fL', foreMat, 0.034 * A, 0.046 * A, this.torso); mk('fR', foreMat, 0.034 * A, 0.046 * A, this.torso);
    const baggy = sp.baggy ? 1.28 : 1, legMat = sp.skirt ? M(sp.legs || '#e8ddd0') : bot, shinMat = sp.shorts ? skin : (sp.shin ? M(sp.shin) : legMat), Lg = bd.leg;
    mk('tL', legMat, 0.068 * Lg * baggy, 0.088 * Lg * baggy, this.pelvis); mk('tR', legMat, 0.068 * Lg * baggy, 0.088 * Lg * baggy, this.pelvis);
    mk('sL', shinMat, 0.052 * Lg * (sp.baggy ? 1.1 : 1), 0.066 * Lg * baggy, this.pelvis); mk('sR', shinMat, 0.052 * Lg * (sp.baggy ? 1.1 : 1), 0.066 * Lg * baggy, this.pelvis);
    if (sp.sock) { mk('kL', M(sp.sock), 0.043, 0.052, this.pelvis); mk('kR', M(sp.sock), 0.043, 0.052, this.pelvis); } else if (!sp.noAnkleSkin) { mk('kL', skin, 0.043, 0.05, this.pelvis); mk('kR', skin, 0.043, 0.05, this.pelvis); }
    this.jt = {}; for (const s of ['L', 'R']) { this.jt['sh' + s] = S_(this.torso, sleeveMat, 0.06 * A); this.jt['el' + s] = S_(this.torso, foreMat, 0.047 * A); this.jt['kn' + s] = S_(this.pelvis, legMat, 0.07 * Lg * baggy); this.jt['hp' + s] = S_(this.pelvis, legMat, 0.088 * Lg * baggy); }
    // hands with fingers
    this.hand = {}; this.fingers = {}; for (const s of ['L', 'R']) this._buildHand(s, skin);
    // shoes: sole + upper + toe cap + heel
    this.shoes = []; const sole = M(sp.sole || '#14110f');
    for (let i = 0; i < 2; i++) { const g = new THREE.Group(); this.pelvis.add(g);
      B_(g, sole, 0.105, 0.03, 0.27, 0, -0.062, 0.055);
      const up = S_(g, shoe, 0.06, 0, -0.035, 0.07, 1.0, 0.75, 1.9); S_(g, shoe, 0.052, 0, -0.04, 0.17, 1.05, 0.62, 1.1); S_(g, shoe, 0.048, 0, 0.0, -0.01, 1.0, 0.8, 1.0);
      this.shoes.push(g); }
    if (sp.pixar) { for (const k in this.hand) this.hand[k].scale.setScalar(1.22); this.shoes.forEach((g) => g.scale.set(1.2, 1.0, 1.12)); }   // chunky cartoon hands and shoes
    this.props = new THREE.Group(); this.torso.add(this.props); this.handPos = {}; this.dbg = {};
    this.seed = sp.seed || 0;
  }
  // ---------- face ----------
  _buildFace(sp, F, skin, skinHex, surf) {
    const fr = this.faceRoot, eg = F.eyeGap, ey = F.eyeY, es = F.eyeSize, ER = 0.0255 * es;
    this.eyes = []; const sclera = sp.sclera || '#ece4da'; const etex = eyeTex(sp.eyeColor || '#4a3020', sclera);
    const ballMat = C.toon({ color: new THREE.Color(0xffffff), map: etex, unlit: 0.45, noInk: 1, spec: 0.8, shin: 90 });
    const lidMat = M(shade(skinHex, 0.97), { unlit: 0.1, skin: 1 }), lash = M(sp.lashColor || '#120d0d', { noInk: 1 });
    for (const s of [-1, 1]) {
      const eg_ = new THREE.Group(); const z = surf(s * eg, ey) - ER * 0.52; eg_.position.set(s * eg, ey, z); fr.add(eg_);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(ER, 28, 20), ballMat); ball.frustumCulled = false; eg_.add(ball);
      const glint = S_(eg_, M('#ffffff', { unlit: 1, noInk: 1 }), ER * 0.2, -ER * 0.3, ER * 0.36, ER * 0.92); glint.scale.setScalar(ER * 0.2); S_(eg_, M('#ffffff', { unlit: 1, noInk: 1 }), ER * 0.09, ER * 0.28, -ER * 0.3, ER * 0.93);
      const up = new THREE.Mesh(new THREE.SphereGeometry(ER * 1.13, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2), lidMat); up.material = M(shade(skinHex, 0.97), { side: THREE.DoubleSide, unlit: 0.1, skin: 1 }); up.frustumCulled = false; eg_.add(up);
      const lo = new THREE.Mesh(new THREE.SphereGeometry(ER * 1.11, 26, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), up.material); lo.frustumCulled = false; eg_.add(lo);
      const ln = new THREE.Mesh(new THREE.TorusGeometry(ER * 1.13, ER * 0.085, 6, 24, Math.PI), lash); ln.rotation.x = Math.PI / 2; ln.frustumCulled = false; up.add(ln);
      const ln2 = new THREE.Mesh(new THREE.TorusGeometry(ER * 1.11, ER * 0.045, 6, 24, Math.PI), lash); ln2.rotation.x = Math.PI / 2; ln2.frustumCulled = false; lo.add(ln2);
      let bag = null; if (sp.bags) { bag = S_(fr, M(sp.bagColor || shade(skinHex, 0.9), { noInk: 1 }), ER * 1.1, s * eg, ey - ER * 1.35, surf(s * eg, ey - ER * 1.35) - 0.001, 1.5, 0.3, 0.3); }
      this.eyes.push({ s, g: eg_, ball, up, lo, ER, bag });
    }
    // brows: smooth strips on the forehead
    this.browMat = M(sp.browColor || sp.hair || '#241a14', { noInk: 0.6 }); this.browN = 9; this.brows = [];
    for (const s of [-1, 1]) this.brows.push({ s, st: new Strip(fr, this.browMat, this.browN, 8) });
    this.browTh = (sp.browW || 24) * 0.00038;
    // nose
    const nz = (y) => surf(0, y), nm = M(mixHex(skinHex, '#d86a58', 0.1), { unlit: 0.1, spec: 0.07, shin: 26, skin: 1 }); const nL = F.noseL, nW = F.noseW;
    { // ONE continuous nose: ridge strip (bridge -> tip) + soft alae. Smooth, no separate bulbs.
      const N = 8, st = new Strip(fr, nm, N, 10), pts = [], rx = [], rz = [];
      for (let i = 0; i < N; i++) { const u = i / (N - 1), y = lerp(0.034, -0.03, u), prot = 0.0015 + (0.013 * nL) * Math.pow(u, 1.7), r = (0.0052 + 0.0085 * u * u + 0.0016 * Math.sin(Math.PI * Math.min(1, u * 1.1))) * nW;
        pts.push([0, y, nz(y) + prot * 0.9 + r * 0.25]); rx.push(r); rz.push(r * (0.95 + 0.25 * u)); }
      st.setV(pts, rx, rz);
      this.alae = []; for (const s of [-1, 1]) { const m = S_(fr, nm, 0.0066 * nW, s * 0.0118 * nW, -0.031, nz(-0.031) + 0.0035 + 0.003 * nL, 1.0, 0.92, 0.82); m.rotation.z = s * 0.25; this.alae.push({ m, s, x0: s * 0.0118 * nW, b: m.scale.clone() }); }
    }
    this.nostrils = []; for (const s of [-1, 1]) { const m = S_(fr, M('#150a0b', { noInk: 1 }), 0.0028, s * 0.0072 * nW, -0.0455, nz(-0.0455) + 0.0105 * nL, 1.0, 0.55, 0.4); this.nostrils.push({ m, s, x0: s * 0.0072 * nW, b: m.scale.clone() }); }
    this.noseParts = []; for (const m of fr.children.slice(-3)) if (m.isMesh) this.noseParts.push([m, m.position.y]);
    const tearMat = M('#cfe6ff', { unlit: 0.8, noInk: 1 }); this.tears = []; for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const m = S_(fr, tearMat, 0.0045, 0, 0, 0, 0.9, 1.4, 0.9); m.visible = false; this.tears.push({ m, s, i }); }
    this.sweatD = S_(fr, tearMat, 0.005, 0.11, 0.09, 0, 0.9, 1.5, 0.9); this.sweatD.visible = false;
    // lips
    this.lipMat = M(sp.lip || mixHex(skinHex, '#6a2328', 0.42), { unlit: 0.1, noInk: 0.5, spec: 0.28, shin: 28 }); this.lipN = 13;
    const mlMat = M(shade(sp.lip || mixHex(skinHex, '#6a2328', 0.42), 0.35), { noInk: 1 });
    this.upS = new Strip(fr, this.lipMat, this.lipN, 8); this.loS = new Strip(fr, this.lipMat, this.lipN, 8); this.mlS = new Strip(fr, mlMat, this.lipN, 4);
    this.mouthIn = S_(fr, M('#25090d', { noInk: 1 }), 0.02, 0, -0.1, 0, 1, 1, 0.5); this.mouthIn.visible = false;
    this.teeth = S_(fr, M('#f0ebe0', { unlit: 0.5, noInk: 1 }), 0.02, 0, -0.1, 0, 1, 0.3, 0.4); this.teeth.visible = false;
    this.tongue = S_(fr, M('#e0707e', { unlit: 0.3, noInk: 1 }), 0.012, 0, -0.1, 0, 1.5, 0.45, 0.8); this.tongue.visible = false;
    this.teethLo = S_(fr, M('#f0ebe0', { unlit: 0.5, noInk: 1 }), 0.02, 0, -0.1, 0, 1, 0.3, 0.4); this.teethLo.visible = false;
    this.mouthY0 = F.mouthY ?? -0.098;
    this._buildDecals(skinHex, surf, F);
    // ears
    for (const s of [-1, 1]) { const x = s * HRX * F.w * 0.97; S_(fr, skin, 0.034 * F.ear, x, -0.012, -0.008, 0.5, 1.15, 0.85); S_(fr, M(shade(skinHex, 0.8)), 0.017 * F.ear, x + s * 0.004, -0.012, -0.002, 0.4, 0.9, 0.7); }
    // age lines
    if (F.age > 0.25 || sp.wrinkles) { const w = M(shade(skinHex, 0.68), { noInk: 1 }); const a = Math.max(F.age, sp.wrinkles || 0);
      for (let i = 0; i < 3; i++) for (const sx of [-0.5, 0.5]) { const y = 0.115 + i * 0.016; const b = B_(fr, w, 0.07, 0.0016, 0.002, sx * 0.1, y, surf(sx * 0.1, y) + 0.001); b.rotation.z = sx * 0.05; b.visible = a > 0.3 + i * 0.15; }
      for (const s of [-1, 1]) { const b = B_(fr, w, 0.002, 0.045, 0.002, s * 0.055, -0.07, surf(s * 0.055, -0.07) + 0.001); b.rotation.z = s * 0.35; b.visible = a > 0.35; } }
  }
  _buildHair(sp, hs) {
    const hair = M(sp.hair || '#2a1e18', { spec: 0.22, shin: 30 }), H = this.head;
    const fw = Math.max(1, this.F.w) * 1.045, fz = 1.07;   // caps must be wider/deeper than the skull (face width + forehead/brow bumps) or skin pokes through the hair
    const cap = (th, sy, tilt, sz) => { const c = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI * (th + 0.02)), hair); c.scale.set(0.178 * hs * fw, sy * hs * 1.03, sz * hs * fz); c.position.set(0, 0.004, -0.006); c.rotation.x = tilt; c.frustumCulled = false; H.add(c); return c; };
    const back = (a = 0.72) => { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, Math.PI / 2 + 1.22, Math.PI * 2 - 2.44, 0, Math.PI * a), hair); b.scale.set(0.18 * hs * fw, 0.207 * hs, 0.182 * hs * fz); b.position.set(0, 0, -0.004); b.frustumCulled = false; H.add(b); };
    const st = sp.pixar ? '__px' : sp.hairStyle; if (sp.pixar) buildHairPX(this, sp, hs);
    if (st === 'bun') { cap(0.40, 0.206, -0.28, 0.19); S_(H, hair, 0.075, 0, 0.215 * hs, -0.07); for (const s of [-1, 1]) S_(H, hair, 0.05, s * 0.158 * hs, -0.02, -0.04, 0.8, 2.2, 1.6); back(); }
    if (st === 'bob') { cap(0.42, 0.2, -0.34, 0.184); back(); S_(H, hair, 0.15, 0, -0.17, -0.075, 1.12, 1.15, 0.7); for (const s of [-1, 1]) S_(H, hair, 0.05, s * 0.163 * hs, -0.07, -0.03, 0.8, 3.2, 1.7); }
    if (st === 'short') { cap(0.42, 0.2, -0.34, 0.184); back(); const bk = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), hair); bk.scale.set(0.172 * hs, 0.19 * hs, 0.15 * hs); bk.position.set(0, 0, -0.06); H.add(bk); for (const s of [-1, 1]) S_(H, hair, 0.045, s * 0.16 * hs, 0.02, -0.03, 0.8, 1.8, 1.5); }
    if (st === 'crop') { cap(0.38, 0.198, -0.3, 0.182); back(0.64); for (const s of [-1, 1]) S_(H, hair, 0.04, s * 0.158 * hs, 0.03, -0.03, 0.7, 1.4, 1.4); }
    if (st === 'side') { cap(0.43, 0.2, -0.38, 0.186); back(); S_(H, hair, 0.07, 0.05 * hs, 0.165 * hs, 0.05 * hs, 1.5, 0.5, 1.1); for (const s of [-1, 1]) S_(H, hair, 0.045, s * 0.16 * hs, 0.02, -0.03, 0.8, 1.8, 1.5); }
    if (st === 'curly') { cap(0.4, 0.2, -0.32, 0.186); back(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = 0.16 * hs; S_(H, hair, 0.05, Math.sin(a) * r, 0.145 + 0.035 * Math.cos(i * 2.1), Math.cos(a) * r * 0.82 - 0.035); } for (let i = 0; i < 6; i++) S_(H, hair, 0.06, (i - 2.5) * 0.06 * hs, 0.19 * hs, -0.01 + (i % 2) * 0.03); }
    if (st === 'gray') { back(0.66); }
    if (!sp.pixar) this._hairDetail(sp, st);
    if (sp.beard && !sp.pixar) this._beard(sp.beard, sp.beardFull ?? 1);
    if (sp.stubble && !sp.pixar) this._beard(mixHex(this.skinHex, sp.stubble, 0.55), 0.28);
    if (sp.mustache) this._mustache(sp.mustache);
    if (sp.hat && sp.hatStyle === 'sou') {
      const hc = M(sp.hat); const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 26, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), hc); dome.scale.set(0.205 * hs, 0.2 * hs, 0.215 * hs); dome.position.set(0, 0.03 * hs, -0.01); dome.rotation.x = -0.12; H.add(dome);
      const fb = B_(H, hc, 0.4 * hs, 0.02, 0.17, 0, 0.135 * hs, 0.17 * hs); fb.rotation.x = 0.12; B_(H, M(sp.hatBand || shade(sp.hat, 0.6)), 0.37 * hs, 0.03, 0.37 * hs, 0, 0.115 * hs, 0);
    } else if (sp.hat && sp.hatStyle === 'topi') {   // prayer cap
      const hc = M(sp.hat); const d = new THREE.Mesh(new THREE.SphereGeometry(1, 26, 12, 0, Math.PI * 2, 0, Math.PI * 0.36), hc); d.scale.set(0.178 * hs, 0.2 * hs, 0.184 * hs); d.position.set(0, 0.03, -0.01); d.rotation.x = -0.1; H.add(d); const r = new THREE.Mesh(new THREE.CylinderGeometry(0.162 * hs, 0.164 * hs, 0.03, 24, 1, true), M(shade(sp.hat, 0.93), { side: THREE.DoubleSide })); r.position.set(0, 0.098 * hs, -0.008); r.rotation.x = -0.1; H.add(r);
    } else if (sp.hat) {
      const hc = M(sp.hat); const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.17, 0.15, 20), hc); crown.position.set(0, 0.2 * hs, -0.002); H.add(crown); B_(H, M(shade(sp.hat, 0.8)), 0.04, 0.02, 0.22, 0, 0.275 * hs, 0);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.016, 28), hc); brim.position.set(0, 0.128 * hs, 0); H.add(brim); const band = new THREE.Mesh(new THREE.CylinderGeometry(0.172, 0.176, 0.036, 20), M(sp.hatBand || '#1d1a1c')); band.position.set(0, 0.147 * hs, -0.002); H.add(band);
    }
  }
  // beard = jaw strip (ear to ear under the chin) + chin tuft + optional mustache; lips stay visible. full 0..1 thickness
  _beard(color, full = 1) {
    const fr = this.faceRoot, F = this.F, surf = this.surf, m = M(color, { noInk: 0.5 }); const N = 15, W = HRX * F.w;
    const jaw = new Strip(fr, m, N, 8), pts = [], ry = [], rz = [];
    for (let i = 0; i < N; i++) { const u = (i / (N - 1)) * 2 - 1, x = u * W * 0.93, y = -0.03 - 0.125 * (1 - u * u) - 0.02 * (1 - Math.abs(u)) * 0; const th = (0.014 + 0.016 * (1 - Math.abs(u))) * full + 0.004; const z = Math.max(surf(x, Math.max(y, -0.24)) - 0.002, -0.02) + (Math.abs(u) > 0.8 ? -0.012 : 0.0) + th * 0.2; pts.push([x, y, z]); ry.push(th * 1.1); rz.push(th); }
    jaw.set(pts, ry, rz); this.jawFollow = [[jaw.mesh, 0.55]];
    if (full > 0.6) { const my = this.mouthY0 - 0.036, chin = new Strip(fr, m, 7, 6); const cp = [], cy = [], cz = []; for (let i = 0; i < 7; i++) { const u = (i / 6) * 2 - 1, x = u * 0.034, y = my - 0.01 * (1 - u * u); cp.push([x, y, surf(x, y) + 0.008]); cy.push(0.011 * full); cz.push(0.009 * full); } chin.set(cp, cy, cz); this.jawFollow.push([chin.mesh, 0.95]); this._mustache(color, 1.0); }
  }
  _mustache(color, k = 1) {
    const fr = this.faceRoot, F = this.F, surf = this.surf, m = M(color, { noInk: 0.5 }); const N = 11, st = new Strip(fr, m, N, 6), pts = [], ry = [], rz = []; const w = 0.046 * F.mouthW;
    for (let i = 0; i < N; i++) { const u = (i / (N - 1)) * 2 - 1, x = u * w, y = this.mouthY0 + 0.021 - 0.009 * Math.abs(u) * Math.abs(u) * 1.2 + 0.004 * (1 - Math.abs(u)); const th = 0.0075 * (1 - 0.4 * Math.abs(u)) * k; pts.push([x, y, surf(x, y) + th * 0.9]); ry.push(th * 0.9); rz.push(th); }
    st.set(pts, ry, rz);
  }

  // hair detail on the face surface: hairline edge strip, sideburns, crown tufts. Makes caps read as real hair (soft edge, layered volume).
  _hairDetail(sp, st) {
    const fr = this.faceRoot, F = this.F, surf = this.surf, col = sp.hair || '#2a1e18', m = M(col, { spec: 0.22, shin: 30, noInk: 0.4 }), W = HRX * F.w;
    const line = (n, f, th) => { const S = new Strip(fr, m, n, 7), pts = [], ry = [], rz = []; for (let i = 0; i < n; i++) { const u = i / (n - 1), [x, y, t] = f(u); const r = th * t; pts.push([x, y, Math.max(surf(x, Math.min(y, 0.215)) + r * 0.45, 0.0)]); ry.push(r); rz.push(r * 0.9); } S.set(pts, ry, rz); return S; };
    const seed = this.seed * 1.7 + 3, rnd = (i) => { const x = Math.sin(seed * 12.9 + i * 78.2) * 43758.5; return x - Math.floor(x); };
    if (st === 'short' || st === 'crop' || st === 'curly' || st === 'gray' || st === 'side') {
      const hy = st === 'crop' ? 0.1 : 0.11, th = st === 'crop' ? 0.0085 : 0.013;
      line(15, (u) => { const x = (u * 2 - 1) * W * 0.95, c = Math.cos((u * 2 - 1) * 1.5); return [x, hy + 0.012 * (1 - c) + 0.004 * Math.sin(u * 19 + seed), 0.7 + 0.5 * Math.sin(Math.PI * u)]; }, th);
      for (const s of [-1, 1]) line(7, (u) => [s * (W * 0.93 + 0.004 * u), 0.1 - u * 0.1, 1 - 0.35 * u], st === 'crop' ? 0.008 : 0.011);          // sideburns
    }
    if (st === 'short') for (let i = 0; i < 9; i++) { const a = rnd(i) * 6.28, r = 0.04 + rnd(i + 9) * 0.1, x = Math.cos(a) * r, z = -0.02 + Math.sin(a) * r * 0.9; const t = S_(this.head, M(col, { spec: 0.22, shin: 30 }), 0.03 * (this.sp.headScale || 1), x, 0.172 + 0.02 * rnd(i + 3), z, 1.0, 0.7 + rnd(i) * 0.5, 1.2); t.rotation.set(rnd(i + 2) - 0.5, rnd(i + 5) * 3, rnd(i + 1) - 0.5); }
    if (st === 'side') { line(13, (u) => [lerp(-W * 0.9, W * 0.55, u), 0.118 + 0.032 * Math.sin(Math.PI * u) * 0.9, 0.9 + 0.6 * Math.sin(Math.PI * u)], 0.017); }   // swept fringe
    if (st === 'curly') for (let i = 0; i < 9; i++) { const u = i / 8, x = (u * 2 - 1) * W * 0.85, y = 0.115 + 0.018 * Math.sin(Math.PI * u) + 0.012 * rnd(i); S_(fr, M(col, { spec: 0.22, shin: 30 }), 0.02, x, y, surf(x, y) + 0.008, 1, 0.9, 0.8); }
    if (st === 'bob' || st === 'bun') for (const s of [-1, 1]) line(7, (u) => [s * (W * 0.92), 0.12 - u * 0.12, 1], 0.012);
  }
  // ---------- hands ----------
  _buildHand(s, skin) {
    const g = new THREE.Group(); this.torso.add(g); const side = HAND_SIDES[s]; const th = s === 'L' ? -1 : 1; // thumb at local -x for the right hand (key L)
    S_(g, skin, 0.034, 0, -0.012, 0, 1.0, 0.7, 0.75);                                  // wrist
    S_(g, skin, 0.047, 0, -0.056, 0, 1.0, 1.0, 0.5);                                   // palm
    S_(g, skin, 0.03, th * -0.022, -0.075, -0.004, 1.0, 0.9, 0.45);                    // pinky-side heel
    const fingers = []; const XS = [-0.031, -0.0105, 0.0105, 0.031], LEN = [0.043, 0.048, 0.045, 0.036], R_ = [0.0098, 0.0104, 0.0102, 0.0088];
    for (let i = 0; i < 4; i++) {
      const root = new THREE.Group(); root.position.set(XS[i] * th * -1, -0.098, 0); g.add(root); const seg = [];
      let parent = root; const parts = [0.5, 0.3, 0.2];
      for (let j = 0; j < 3; j++) { const L = LEN[i] * parts[j] / 0.5 * 0.5 * 1.0; const l = LEN[i] * [0.5, 0.3, 0.22][j] * 1.7 / 1.7; const grp = new THREE.Group(); grp.position.y = j === 0 ? 0 : -(LEN[i] * [0.5, 0.3, 0.22][j - 1]); parent.add(grp);
        const rr = R_[i] * (1 - j * 0.1); add(grp, sphG, skin, rr, l / 2 + rr * 0.5, rr * 0.92, 0, -l / 2, 0); seg.push(grp); parent = grp; }
      fingers.push(seg);
    }
    const tb = new THREE.Group(); tb.position.set(th * 0.034, -0.05, 0.004); g.add(tb); const tseg = [];
    let tp = tb; for (let j = 0; j < 2; j++) { const l = [0.04, 0.034][j]; const gr = new THREE.Group(); gr.position.y = j ? -0.04 : 0; tp.add(gr); add(gr, sphG, skin, 0.0115 - j * 0.0012, l / 2 + 0.006, 0.0105, 0, -l / 2, 0); tseg.push(gr); tp = gr; }
    this.hand[s] = g; this.fingers[s] = { fingers, thumb: tb, tseg, th };
  }
  _poseHand(s, grip, t) {
    const F = this.fingers[s]; const c = grip.curl ?? 0.3, spread = grip.spread ?? 0, thumb = grip.thumb ?? 0.4;
    const fg = grip.fingers; F.fingers.forEach((seg, i) => { const k = fg ? clamp(fg[i], 0, 1.1) : clamp(c * (1 + (i - 1.5) * 0.06) + 0.02 * Math.sin(t * 0.9 + i + (s === 'L' ? 0 : 2)) * (1 - c), 0, 1.1);
      seg[0].rotation.x = -k * 1.35; seg[1].rotation.x = -k * 1.5; seg[2].rotation.x = -k * 0.95; seg[0].rotation.z = F.th * -1 * spread * (i - 1.5) * 0.1; });
    if (grip.tap) F.fingers[0][0].rotation.x -= grip.tap * 0.45 * Math.max(0, Math.sin(t * 11)); if (grip.wiggle) F.fingers.forEach((sg, i) => { sg[0].rotation.x -= grip.wiggle * 0.25 * (0.5 + 0.5 * Math.sin(t * 7 + i * 1.3)); });
    const tk = grip.fingers ? grip.fingers[4] : thumb; F.thumb.rotation.set(-tk * 0.35, 0, F.th * (0.55 - 0.45 * tk)); F.tseg[0].rotation.x = -tk * 0.5; F.tseg[1].rotation.x = -tk * 0.7;
    F.thumb.rotation.y = F.th * -(0.15 + tk * 0.7);
  }
  seg(m, a, b, rmul = 1) { const d = new THREE.Vector3().subVectors(b, a); const len = d.length() || 1e-4; m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(UP, d.normalize()); m.scale.set(rmul, len, rmul); }

  // world-space collision samples of the WHOLE body (name, centre p, radius r in metres). Used by QA and by anything that needs body-vs-object tests.
  bodySamples() {
    const sc = this.height, V = (x, y, z) => new THREE.Vector3(x, y, z), out = []; this.root.updateMatrixWorld(true); this.pelvis.updateMatrixWorld(true); this.torso.updateWorldMatrix(true, true);
    const pw = (o, l) => o.localToWorld(l.clone()), add = (n, p, r) => out.push({ name: n, p, r: r * sc });
    add('pelvis', pw(this.pelvis, V(0, -0.02, 0)), 0.105); add('belly', pw(this.torso, V(0, 0.12, 0.03)), 0.12); add('chest', pw(this.torso, V(0, 0.38, 0.02)), 0.13);
    add('shoulderL', pw(this.torso, V(-0.17, 0.5, 0)), 0.08); add('shoulderR', pw(this.torso, V(0.17, 0.5, 0)), 0.08); add('head', pw(this.head, V(0, 0.02, 0.03)), 0.14); add('headTop', pw(this.head, V(0, 0.13, -0.01)), 0.1);
    for (const s of ['L', 'R']) {
      const hip = pw(this.pelvis, V(s === 'L' ? -0.085 : 0.085, -0.05, 0)), kn = pw(this.pelvis, this.jt['kn' + s].position), sh = this.shoes[s === 'L' ? 0 : 1], an = pw(this.pelvis, sh.position);
      add('thigh' + s, hip.clone().lerp(kn, 0.5), 0.075); add('knee' + s, kn, 0.06); add('shin' + s, kn.clone().lerp(an, 0.5), 0.05); add('ankle' + s, an, 0.045);
      out.push({ name: 'soleHeel' + s, p: pw(sh, V(0, -0.077, -0.05)), r: 0 }); out.push({ name: 'soleToe' + s, p: pw(sh, V(0, -0.077, 0.17)), r: 0 });
      const sho = pw(this.torso, this.jt['sh' + s].position), el = pw(this.torso, this.jt['el' + s].position), pa = this.palmWorld(s);
      add('upperArm' + s, sho.clone().lerp(el, 0.55), 0.04); add('elbow' + s, el, 0.04); add('foreArm' + s, el.clone().lerp(pa, 0.5), 0.035); add('hand' + s, pa, 0.028);
    }
    for (const pn of this.panels) out.push({ name: 'hem' + (pn.s < 0 ? 'L' : 'R'), p: pn.m.localToWorld(V(0, -0.5, 0)), r: 0.015 * sc });
    return out;
  }

  // ground footprint as discs [{x,z,r}] - register these with separate() as FIXED actors for anybody who is not walking (seated people have knees far in front of the pelvis)
  footprint() { const p = this.root.position, yaw = this.root.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw), sc = this.height / 0.9, ls = this.lastPose || {};
    if (ls.sit) return [{ x: p.x, z: p.z, r: 0.28 * sc }, { x: p.x + fx * 0.42 * this.height, z: p.z + fz * 0.42 * this.height, r: 0.22 * sc }];
    if (this.dbg.assist && this.dbg.assist.drop > 0.08) return [{ x: p.x, z: p.z, r: 0.33 * sc }, { x: p.x + fx * 0.3 * this.height, z: p.z + fz * 0.3 * this.height, r: 0.22 * sc }];
    return [{ x: p.x, z: p.z, r: 0.27 * sc }]; }
  // ---------- per-frame update ----------
  update(p) {
    if (this.sp.pixar && !p.noLife) p = pixarLife(this, p);
    this.lastPose = p; const sp = this.sp, sc = this.height, T = p.t || 0, bd = this.bd; const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const walking = p.walk != null, ph = (p.walk || 0), phr = ph * Math.PI * 2;
    const sk = p.sit ? (p.sit.k ?? 1) : (p.sitK != null ? p.sitK : 0), gaitK = (p.gait ?? 1) * (p.walkK ?? 1);
    this.root.updateMatrixWorld(true); const rootY = this.root.position.y;
    const gl = (xl, zl) => { if (!p.ground) return 0; const w = V(xl, 0, zl); this.root.localToWorld(w); return (p.ground(w.x, w.z) - rootY) / sc; };
    // ---- feet targets (root-local), IK later ----
    const L1 = 0.44, L2 = 0.44, LEG = 0.872, HIP = 0.085, ANK = 0.078;
    const feet = [];
    const cyc = (p.cyc ?? this.cycLen) / sc, duty = p.duty ?? 0.6, S = duty * cyc / 2, wk = walking ? (p.walkK ?? 1) : 0;
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1, fx = side * 0.1; let z = 0, y, pitch = 0, yaw = side * 0.06;
      if (p.footTarget && p.footTarget[i ? 'R' : 'L']) { const ft = p.footTarget[i ? 'R' : 'L']; const w = ft.w.clone(); this.root.worldToLocal(w); feet.push({ x: w.x, y: w.y, z: w.z, pitch: ft.pitch || 0, yaw: ft.yaw ?? yaw, ex: true }); continue; }
      if (walking) {
        const u = (((ph + (i ? 0.5 : 0)) % 1) + 1) % 1;
        if (u < duty) { const v = u / duty; z = S - 2 * S * v; y = Math.max(gl(fx, z - 0.07), gl(fx, z + 0.19)); pitch = lerp(0.2, 0, sstep(0, 0.22, v)) - 0.5 * sstep(0.72, 1, v); }
        else { const v = (u - duty) / (1 - duty), e = sstep(0, 1, v); z = -S + 2 * S * e; const trav = (1 - duty) * cyc;
          const gS = gl(fx, -S - v * trav), gE = gl(fx, S + (1 - v) * trav); const yb = lerp(gS, gE, sstep(0.15, 0.7, v)); const arc = (0.05 + 0.05 * gaitK + 0.6 * Math.max(0, gE - gS)) * Math.sin(Math.PI * v);
          y = Math.max(yb + arc, gl(fx, z + 0.19) + 0.03 * Math.sin(Math.PI * v), gl(fx, z - 0.07) + 0.02 * Math.sin(Math.PI * v)); pitch = lerp(-0.5, 0.25, sstep(0, 0.65, v)); }
      } else { z = (p.stanceZ ? p.stanceZ[i] : 0); y = Math.max(gl(fx, z - 0.07), gl(fx, z + 0.19)); yaw = side * (p.toeOut ?? 0.12); }
      if (walking && wk < 1) { const sz0 = p.stanceZ ? p.stanceZ[i] : 0, sy0 = Math.max(gl(fx, sz0 - 0.07), gl(fx, sz0 + 0.19)); z = lerp(sz0, z, wk); y = lerp(sy0, y, wk); pitch *= wk; yaw = lerp(side * (p.toeOut ?? 0.12), yaw, wk); }
      feet.push({ x: fx, y, z, pitch, yaw });
    }
    if (p.colliders) for (const f of feet) { if (f.ex) continue; const w = V(f.x, 0, f.z); this.root.localToWorld(w); const gy = rootY + f.y * sc; const [nx, nz] = p.colliders.pushOut(w.x, w.z, 0.075, gy + 0.03);   // feet never enter furniture legs, walls, props
      if (Math.abs(nx - w.x) + Math.abs(nz - w.z) > 1e-5) { const l = V(nx, 0, nz); this.root.worldToLocal(l); f.x = l.x; f.z = l.z; f.y = Math.max(gl(f.x, f.z - 0.07), gl(f.x, f.z + 0.19)); } }
    if (p.sit) { const sit = p.sit; for (let i = 0; i < 2; i++) { const f = feet[i]; if (f.ex) continue; const side = i ? 1 : -1; const nx = lerp(f.x, side * (sit.kneeX ?? 0.115), sk), nz = lerp(f.z, sit.footZ ?? 0.43, sk); const ny = lerp(f.y, Math.max(gl(nx, nz - 0.07), gl(nx, nz + 0.19)), sk); f.x = nx; f.z = nz; f.y = ny; f.pitch = lerp(f.pitch, 0.05, sk); f.yaw = lerp(f.yaw, side * 0.05, sk); } }
    // pelvis height from the leg that is most extended (never over-reaches, bobs naturally)
    let pelY = 1e9; const crouch = (p.crouch || 0);
    for (const f of feet) { if (f.ex) continue; const dx = f.x - Math.sign(f.x) * HIP, dz = f.z; const v = Math.sqrt(Math.max(0.05, (LEG - 0.012 - crouch * 0.4) ** 2 - dx * dx - dz * dz)); pelY = Math.min(pelY, f.y + ANK + v + 0.05); }
    if (pelY > 1e8) pelY = (feet[0].y + feet[1].y) / 2 + 0.93;
    if (walking) pelY += (0.012 * gaitK) * Math.sin(phr * 2 + 1.2) * 0; // bob comes from the geometry
    pelY -= (p.pelDrop || 0); if (walking) pelY += (p.bounce || 0) * 0.04 * Math.abs(Math.sin(phr)) * wk;   // happy / energetic spring in the step
    let seatY = p.seatY ?? (feet[0].y + 0.57);
    if (p.sit) { const sl = (p.sit.h - rootY) / sc, front = p.sit.front ?? 0.22; let py = sl + 0.14; const f0 = feet[0];
      for (let it = 0; it < 3; it++) { const r = ik2(V(-HIP, py - 0.05, 0), V(f0.x, f0.y + ANK, f0.z), L1, L2, V(0, 0.05, 1)); const slope = Math.max(0, (py - 0.05 - r.mid.y) / Math.max(0.05, r.mid.z)); py = sl + 0.142 + slope * front; }   // thigh must clear the seat edge even when the knee hangs lower than the hip
      seatY = py; }
    pelY = lerp(pelY, seatY, sk);
    let assistLean = 0;
    if (p.reachAssist !== false) { const tg = [p.handL, p.handR].filter(h => h && h.w && (h.k ?? 1) > 0.3); if (tg.length) {
      const rp = this.root.position, yaw = this.root.rotation.y, cy = Math.cos(yaw), sy = Math.sin(yaw); let worst = null;
      const bl = rad(p.lean || 0); const shoulderAt = (al, drop, sgn) => { const A_ = al + bl, ly = 0.55 * Math.cos(A_), lz = 0.55 * Math.sin(A_); const x = sgn * this.LS, y = pelY - drop + ly, z = (p.hipZ || 0) + lz; return V(rp.x + (x * cy + z * sy) * sc, rp.y + y * sc, rp.z + (-x * sy + z * cy) * sc); };
      const dist = (al, drop) => { let m = 0; for (const h of tg) { const sgn = h === p.handL ? -1 : 1; let tw = h.w; if (h.dir) tw = h.w.clone().add(V(-(h.dir[0] * cy + h.dir[2] * sy), -h.dir[1], -(-h.dir[0] * sy + h.dir[2] * cy)).multiplyScalar(0.066 * sc)); const d = shoulderAt(al, drop, sgn).distanceTo(tw) / sc - (h.dir ? 0 : 0.066); m = Math.max(m, d); } return m; };   /* distance to the WRIST target (palm minus finger direction) */
      const LIM = 0.505; // comfortable palm reach in local units (arm 0.56 + palm 0.066, minus slack)
      let al = 0, drop = 0; if (dist(0, 0) > LIM) { let lo = 0, hi = 0.95; for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; if (dist(mid, 0) > LIM) lo = mid; else hi = mid; } al = hi; if (!p.sit && dist(al, 0) > LIM) { let l2 = 0, h2 = 0.52; for (let i = 0; i < 12; i++) { const mid = (l2 + h2) / 2; if (dist(al, mid) > LIM) l2 = mid; else h2 = mid; } drop = h2; } }
      if (!p.sit && al > 0.5) { /* prefer crouching over folding in half; seated people can only lean (the pelvis rests ON the seat) */ let l2 = 0, h2 = 0.52; for (let i = 0; i < 12; i++) { const mid = (l2 + h2) / 2; if (dist(0.5, mid) > LIM) l2 = mid; else h2 = mid; } if (dist(0.5, h2) <= LIM + 0.02) { al = 0.5; drop = h2; } }
      const kk = Math.max(...tg.map(h => h.k ?? 1)); assistLean = al * (180 / Math.PI) * kk; pelY -= drop * kk; this.dbg.assist = { lean: assistLean, drop }; { const sp2 = Math.min(1, drop / 0.22) * kk * 0.08; for (const f of feet) if (!f.ex) f.x += (f.x < 0 ? -1 : 1) * sp2; } /* squat with knees apart */ } }
    const swayX = walking ? 0.014 * Math.sin(phr) : 0.014 * Math.sin(T * 0.55 + this.seed);
    this.pelvis.position.set(p.hipX ?? (swayX + (p.shiftX || 0)), pelY, p.hipZ || 0);
    const hipYaw = rad(p.hipYaw || 0) + (walking ? 0.07 * (p.hipSway ?? 1) * gaitK * Math.sin(phr) : 0.012 * Math.sin(T * 0.4 + this.seed));
    this.pelvis.rotation.set(0, hipYaw, walking ? 0.035 * Math.sin(phr) : 0.01 * Math.sin(T * 0.55 + this.seed));
    const breath = (p.breath ?? 1) * (0.5 + 0.5 * Math.sin(T * (p.breathRate || 1.5) + this.seed));
    this.torso.rotation.set(rad((p.lean || 0) + assistLean) + (walking ? rad(3 * gaitK) : 0) + 0.006 * Math.sin(T * 1.7), rad(p.twist || 0) - (walking ? 0.1 * gaitK * Math.sin(phr) : -0.01 * Math.sin(T * 0.8)), rad(p.sway || 0) + (walking ? -0.03 * Math.sin(phr) : 0.012 * Math.sin(T * 0.9)));
    this.torso.position.y = 0;
    this.tm.scale.set(bd.w * (1 + 0.012 * breath + 0.035 * (p.chest || 0)), 1 + 0.006 * breath + 0.012 * (p.chest || 0), 0.68 * bd.d * (1 + 0.02 * breath + 0.05 * (p.chest || 0)));
    if (this.b9) { if (this.beltMesh) this.beltMesh.scale.copy(this.tm.scale); if (this.coatBand) this.coatBand.scale.copy(this.tm.scale); if (this.waistcoatFollow) this.waistcoatMesh.scale.copy(this.tm.scale); }
    const shr = (p.shrug || 0) * 0.035 + 0.004 * breath, SY = 0.55 + shr;
    this.pelvis.updateMatrix(); this.torso.updateMatrix(); this.root.updateMatrixWorld(true);
    // ---- legs IK ----
    const pelInv = new THREE.Matrix4().copy(this.pelvis.matrix).invert();
    for (let i = 0; i < 2; i++) {
      const s = i ? 'R' : 'L', side = i ? 1 : -1, f = feet[i]; const hip = V(side * HIP, -0.05, 0);
      let ank = V(f.x, f.y + ANK, f.z); if (!f.ex) ank.y += Math.max(0, -f.pitch) * 0.12 + Math.max(0, f.pitch) * 0.07; ank.applyMatrix4(pelInv);
      if (sk > 0.001 && !p.sit) { const fT = p.sitF ?? 88, kT = p.sitKn ?? 88; const [d1] = limbDir(fT, 3, 0, side); const [, d2] = limbDir(fT, 3, -kT, side); const kn = hip.clone().addScaledVector(d1, L1); const fk = kn.clone().addScaledVector(d2, L2); ank.lerp(fk, sk); }
      const r = ik2(hip, ank, L1, L2, V(side * 0.12, 0.05, 1)); const kneeP = r.mid, ankE = r.end;
      this.seg(this.limb['t' + s], hip, kneeP); this.jt['kn' + s].position.copy(kneeP); this.jt['hp' + s].position.copy(hip);
      if (this.limb['k' + s]) { const hem = kneeP.clone().lerp(ankE, sp.baggy ? 0.8 : 0.77); this.seg(this.limb['s' + s], kneeP, hem); this.seg(this.limb['k' + s], hem, ankE); } else this.seg(this.limb['s' + s], kneeP, ankE);
      const sh = this.shoes[i]; sh.position.copy(ankE); const shin = ankE.clone().sub(kneeP).normalize();
      const pitch = sk > 0.5 ? 0.15 : f.pitch; sh.quaternion.setFromEuler(new THREE.Euler(pitch, f.yaw - hipYaw * 0, 0, 'YXZ')); // yaw in pelvis space
      this.dbg['foot' + s] = { y: f.y, reach: r.reach };
      // coat / kameez panels follow the thigh but hang (gravity)
    }
    for (const pn of this.panels) { const i = pn.s < 0 ? 0 : 1; const hip = V(pn.s * HIP * 0.9, -0.03, 0); const t = this.limb[i ? 'tR' : 'tL'];
      const thighDir = V(0, 1, 0).applyQuaternion(t.quaternion).normalize(); const wkv = (p.walkK ?? (walking ? 1 : 0)) * (p.gait ?? 1);
      const hang = V(0, -1, 0).add(V(0, 0, -0.32 * wkv * Math.min(1.5, gaitK + 0.2)));                      // coat trails behind when moving (secondary motion)
      const d = thighDir.clone().multiplyScalar(0.38).add(hang.multiplyScalar(0.62)).lerp(thighDir, sk * 0.9).normalize(); let len = pn.m.userData.len * (1 - 0.3 * sk);
      // hem must stay above the ground: shorten the panel instead of sinking into the floor
      { const hemP = hip.clone().addScaledVector(d, len).applyMatrix4(this.pelvis.matrix), hipP = hip.clone().applyMatrix4(this.pelvis.matrix), g = gl(hemP.x, hemP.z) + 0.03; if (hemP.y < g && hipP.y - hemP.y > 1e-4) len *= Math.max(0.2, (hipP.y - g) / (hipP.y - hemP.y)); }
      pn.m.position.copy(hip).addScaledVector(d, len / 2).add(V(0, 0.03 * sk, 0)); pn.m.quaternion.setFromUnitVectors(UP, d.clone().negate()); pn.m.scale.set((1 - 0.25 * sk) * (this.panelW || 1), len, (0.9 - 0.2 * sk) * (this.panelD || 1)); }
    // ---- arms (FK default, IK when hand targets are given) ----
    const avoidBody = (tl) => {            // push a point (torso space) OUT of the torso ellipsoid and head sphere (cloth thickness + hand radius included); returns true if moved
      let moved = false; const b9 = this.b9 || {}, wk = Math.max(1, b9.waist || 1, b9.chest || 1) * (1 + 0.25 * (b9.belly || 0)), rx = (0.19 * bd.w + 0.055) * wk, rz = (0.125 * bd.d + 0.075) * wk * (1 + 0.3 * (b9.belly || 0)) + 0.02 * (b9.bust || 0);
      if (tl.y > -0.42 && tl.y < 0.64) { const lowK = tl.y < 0.05 ? 1.08 : 1, q = Math.hypot(tl.x / (rx * lowK), tl.z / (rz * lowK)); if (q < 1) { if (q > 1e-4) { tl.x /= q; tl.z /= q; } else tl.z = rz; moved = true; } }
      const hc = V(0, 0.875, 0.01), hr = 0.172 * (this.sp.headScale || 1) + 0.03, dv = tl.clone().sub(hc), dl = dv.length(); if (dl < hr) { tl.copy(hc).add(dl > 1e-4 ? dv.multiplyScalar(hr / dl) : V(0, 0, hr)); moved = true; }
      return moved;
    };
    this.handPos = {}; this.dbg.hands = {};
    const reachAssist = [];
    for (const s of ['L', 'R']) {
      const side = s === 'L' ? -1 : 1; let a = p['arm' + s]; const tg = p['hand' + s];
      if (!a) a = walking ? { f: Math.sin(phr + (s === 'L' ? Math.PI : 0)) * 26 * gaitK * (p.armAmp ?? 1), o: 6, b: 14 + 8 * gaitK } : { f: 2 + 1.5 * Math.sin(T * 0.7 + this.seed), o: 7, b: 8 + 2 * breath };
      const shLift = p['sh' + s] || 0, Sp = V(side * this.LS, SY + 0.04 * shLift, 0.02 * (p['shF' + s] || 0)), POLE = V(side * (0.5 + 1.8 * clamp((p['elbow' + s] || 0) + ((tg && tg.e) || 0), 0, 1.2)), -0.8, -0.35); const [d1, d2] = limbDir(a.f, a.o, a.b, side);
      let E = Sp.clone().addScaledVector(d1, 0.29), Wr = E.clone().addScaledVector(d2, 0.27); let fd = d2.clone(); let pn = V(-side, 0, 0);
      let k = 0; let tl = null;
      if (tg) { k = tg.k ?? 1; if (tg.w) { tl = tg.w.clone(); this.torso.updateWorldMatrix(true, false); this.torso.worldToLocal(tl); } else if (tg.l) tl = V(...tg.l); if (tg.k === 0) tl = null; }
      let reach = 0;
      if (tl && tg.selfAvoid !== false) avoidBody(tl);
      if (tl) {
        // wrist from palm target: palm centre is 0.066 beyond the wrist along the finger direction
        let dir = tg.dir ? V(...tg.dir).normalize() : null; if (dir && tg.dirW) { dir = tg.dirW.clone(); }
        let wr = tl.clone(); let r = null;
        for (let it = 0; it < 3; it++) { r = ik2(Sp, wr, 0.29, 0.27, POLE); const dd = dir || tl.clone().sub(r.mid).normalize(); wr = tl.clone().addScaledVector(dd, -0.066); fd = dd.clone(); }
        r = ik2(Sp, wr, 0.29, 0.27, POLE); reach = r.reach; const E2 = r.mid, W2 = r.end;
        E = E.lerp(E2, k); Wr = Wr.lerp(W2, k); fd = d2.clone().lerp(fd, k).normalize();
        if (tg.pn) pn = V(...tg.pn).lerp(pn, 1 - k).normalize();
      }
      if (!tg || tg.selfAvoid !== false) {   // forearm + wrist must not sink into the belly / hips either: push the wrist out until the whole forearm is clear
        for (let it = 0; it < 4; it++) { let hit = false; for (const u of [0.45, 0.75, 1.0]) { const pt = E.clone().lerp(Wr, u), q0 = pt.clone(); if (avoidBody(pt)) { hit = true; const push = pt.sub(q0); Wr.add(push.multiplyScalar(1.15 / Math.max(u, 0.45))); } }
          if (!hit) break; const r4 = ik2(Sp, Wr, 0.29, 0.27, V(side * 1.6, -0.6, -0.2)); E = r4.mid; Wr = r4.end; fd = Wr.clone().sub(E).normalize(); } }
      if (!tg || tg.selfAvoid !== false) { const pal = Wr.clone().addScaledVector(fd, 0.066); if (avoidBody(pal)) { const r2 = ik2(Sp, pal.clone().addScaledVector(fd, -0.066), 0.29, 0.27, POLE); E = r2.mid; Wr = r2.end; } }
      if (p.colliders && (!tg || tg.selfAvoid !== false)) { const pal = Wr.clone().addScaledVector(fd, 0.066), pw = this.torso.localToWorld(pal.clone()), np = p.colliders.pushPoint(pw.x, pw.y, pw.z, 0.03 * sc); if (np.distanceToSquared(pw) > 1e-8) { const nl = this.torso.worldToLocal(np.clone()); const r3 = ik2(Sp, nl.clone().addScaledVector(fd, -0.066), 0.29, 0.27, POLE); E = r3.mid; Wr = r3.end; } }   // hands slide along furniture instead of entering it
      this.seg(this.limb['a' + s], Sp, E); this.seg(this.limb['f' + s], E, Wr); this.jt['sh' + s].position.copy(Sp); this.jt['el' + s].position.copy(E);
      const hnd = this.hand[s]; hnd.position.copy(Wr);
      const Y = fd.clone().negate(); let Z = pn.clone().addScaledVector(Y, -pn.dot(Y)); if (Z.lengthSq() < 1e-5) Z.set(0, 0, 1); Z.normalize(); const X = new THREE.Vector3().crossVectors(Y, Z).normalize();
      hnd.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); { const w = p['wrist' + s]; if (w) hnd.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(w.flex || 0), rad(w.twist || 0), rad(w.dev || 0)))); }
      this.handPos[s] = Wr.clone().addScaledVector(fd, 0.066);
      const grip = (p['grip' + s]) || { curl: 0.28 + 0.04 * Math.sin(T * 0.8 + side), thumb: 0.35 };
      this._poseHand(s, { curl: grip.curl, thumb: grip.thumb, spread: grip.spread, tap: grip.tap, wiggle: grip.wiggle, fingers: grip.fingers }, T);
      this.dbg.hands[s] = { reach, k: tg ? (tg.k ?? 1) : 0, palmLocal: this.handPos[s].clone() };
    }
    // ---- head & face ----
    const h = p.head || {}; let lkX = 0, lkY = 0, hYaw = 0, hPit = 0;
    if (p.lookAt && (p.lookAt.k ?? 1) > 0.001 && p.lookAt.w) {                 // look at a WORLD point: head takes ~70% of the turn, eyes the rest (natural, eyes lead)
      const k = p.lookAt.k ?? 1; this.torso.updateWorldMatrix(true, false); const v = this.torso.worldToLocal(p.lookAt.w.clone()).sub(V(0, 0.875, 0.01));
      const yaw = Math.atan2(v.x, v.z), pitch = Math.atan2(-v.y, Math.hypot(v.x, v.z)), mY = rad(p.lookAt.maxYaw ?? 62), hy2 = clamp(yaw * 0.72, -mY, mY), hp2 = clamp(pitch * 0.6, -rad(32), rad(32));
      hYaw = (hy2 * 180 / Math.PI) * k; hPit = (hp2 * 180 / Math.PI) * k; lkX = clamp((yaw - hy2) / 0.5, -1, 1) * k; lkY = clamp((pitch - hp2) / 0.38, -1, 1) * k; }
    this.head.rotation.set(rad((h.pitch || 0) + hPit) + 0.004 * Math.sin(T * 1.1 + this.seed), rad((h.yaw || 0) + hYaw), rad(h.roll || 0));
    this._updateFace(lkX || lkY ? { ...p, look: [clamp((p.look ? p.look[0] : 0) + lkX, -1, 1), clamp((p.look ? p.look[1] : 0) + lkY, -1, 1)] } : p, T);
    this.updateProp(p);
  }
  _updateFace(p, T) {
    const e1 = EXPR[p.expr || 'neutral'] || EXPR.neutral, e2 = p.expr2 ? EXPR[p.expr2] : null; const ex = e2 ? lerpExp(e1, e2, p.mix || 0) : { ...e1 };
    if (p.fx) for (const k in p.fx) ex[k] = (ex[k] || 0) + p.fx[k];
    if (p.viseme) { const v = p.viseme, sc = p.speakScale ?? 1; ex.open = (ex.open || 0) * 0.35 + v.open * sc; ex.oround = Math.max(ex.oround || 0, (v.round || 0) * Math.min(1.2, sc)); ex.mw = (ex.mw || 0) + (v.wide || 0) * 0.6; ex.teeth = Math.max(ex.teeth || 0, v.teeth || 0); ex.bite = v.bite || 0; ex.press = (ex.press || 0) * (1 - Math.min(1, v.open * 2)); ex.tongueV = v.tongue || 0; }   // speech: lip shapes from lipsync.js
    if (p.exScale && p.exScale !== 1) for (const k in ex) if (k !== 'tear' && k !== 'sweat' && k !== 'quiver' && k !== 'asym' && k !== 'teeth') ex[k] *= p.exScale;
    const F = this.F, surf = this.surf, lk = p.look || [0, 0]; const blink = clamp(p.blink || 0, 0, 1);
    for (const E of this.eyes) {
      const s = E.s; const bk = Math.max(blink, p[s < 0 ? 'winkL' : 'winkR'] || 0), lid = clamp(ex.lid + (F.lidRest || 0) + ex.squint * 0.25 + bk * (1 - ex.lid - (F.lidRest || 0)), 0, 1), wide = clamp(ex.wide, 0, 1);
      E.ball.rotation.set(lk[1] * 0.38, lk[0] * 0.5, 0, 'YXZ');
      const upOpen = -0.66 - 0.4 * wide, upClosed = 0.5; E.up.rotation.set(lerp(upOpen, upClosed, lid), 0, -ex.lidTilt * s * 0.3 * (1 - blink));
      const loOpen = 0.9 - 0.18 * wide; E.lo.rotation.set(lerp(loOpen, 0.5, bk) - ex.cheek * 0.34 - lid * 0.1 - ex.squint * 0.3, 0, 0);
      if (E.bag) E.bag.scale.set(E.ER * 1.1 * 1.5, E.ER * 1.1 * (0.28 + 0.2 * ex.lid), E.ER * 0.3);
    }
    const Tt = p.t || 0;
    for (const td of this.tears) { const on = ex.tear > 0.05, ph = (((Tt * 0.33 + td.i * 0.5 + (td.s > 0 ? 0.13 : 0)) % 1) + 1) % 1; td.m.visible = on && ph > 0.03; if (td.m.visible) { const y = F.eyeY - 0.03 - 0.062 * Math.pow(ph, 1.5), x = td.s * (F.eyeGap * 1.0 + 0.012 * ph); td.m.position.set(x, y, surf(x, y) + 0.0035); const k = ex.tear * (0.7 + 0.5 * Math.sin(Math.PI * Math.min(1, ph * 1.3))); td.m.scale.set(0.0042 * k, 0.0066 * k * (0.7 + ph), 0.0042 * k); } }
    { const on = ex.sweat > 0.05, ph = ((Tt * 0.45) % 1); this.sweatD.visible = on; if (on) { const y = 0.1 - 0.13 * Math.pow(ph, 1.3), x = 0.105 + 0.012 * ph; this.sweatD.position.set(x, y, surf(x, y) + 0.004); const k = ex.sweat * (0.6 + 0.6 * ph); this.sweatD.scale.set(0.0045 * k, 0.0075 * k, 0.0045 * k); } }
    for (const [m, y0] of this.noseParts) m.position.y = y0 + 0.0035 * ex.nosew + 0.0045 * ex.scrunch;
    for (const a of this.alae) { a.m.position.x = a.x0 * (1 + 0.5 * ex.flare); a.m.scale.set(a.b.x * (1 + 0.3 * ex.flare), a.b.y * (1 + 0.15 * ex.flare), a.b.z * (1 + 0.3 * ex.flare)); }
    for (const n of this.nostrils) { n.m.position.x = n.x0 * (1 + 0.7 * ex.flare); n.m.scale.set(n.b.x * (1 + 0.5 * ex.flare), n.b.y * (1 + 0.9 * ex.flare), n.b.z); }
    // brows (smooth strips)
    const eg = F.eyeGap, by0 = this.browY0 ?? (F.eyeY + 0.062), th = this.browTh, NB = this.browN, bk = this.browK || 1;
    for (const B of this.brows) { const s = B.s, sd = s < 0 ? 'L' : 'R', bR = (ex['brow' + sd] || 0), bI = (ex['browIn' + sd] || 0), asy = ex.asym * (s > 0 ? 0.9 : -0.1), pts = [], ry = [], rz = [];
      for (let i = 0; i < NB; i++) { const u = i / (NB - 1);
        const xi = eg * (0.38 - 0.14 * Math.max(0, -ex.browTilt)), xo = eg * 1.5, x = s * lerp(xi, xo, u);
        const y = by0 + bk * (0.002 * ex.quiver * Math.sin(Tt * 41 + i) + 0.021 * ex.brow + 0.015 * asy + 0.016 * ex.browTilt * (1 - u) - 0.008 * ex.browTilt * u + 0.011 * (ex.browArc + (F.browArc ?? 0.25)) * Math.sin(Math.PI * Math.min(1, u * (F.browPeak ?? 1))) + (F.browAng || 0) * (u - 0.5) - 0.011 * ex.browOuter * u * u + (ex.browTilt < 0 ? ex.browTilt * 0.012 * (1 - u) : 0) + 0.006 * ex.wide + 0.021 * bR + 0.02 * bI * Math.pow(1 - u, 1.5) - 0.006 * ex.scrunch * (1 - u));
        const r = th * (1.0 - (F.browTaper ?? 0.5) * u * u) * (0.88 + 0.25 * Math.sin(Math.PI * Math.min(1, u * 1.2)));
        pts.push([x, y, surf(x, y) + r * 0.45 + (this.sp.pixar ? 0.004 + 0.006 * u : 0)]); ry.push(r * (this.sp.pixar ? 0.7 : 1)); rz.push(r * 0.8); }
      B.st.set(pts, ry, rz); }
    // lips (smooth strips)
    const n = this.lipN, my = this.mouthY0 - 0.004 * ex.mouthY, w0 = 0.05 * (this.mouthK || 1) * F.mouthW * (1 + ex.mw * 0.3) * (1 - 0.42 * ex.oround) * (1 - 0.1 * ex.press);
    const open = clamp(ex.open, 0, 1.15) * 0.034 + (p.jaw || 0) * 0.026 + 0.004 * ex.tongueOut, smileLift = 0.0135 * ex.smile - 0.0125 * ex.frown;
    const thick = (this.lipThin || 1) * 0.0092 * F.lipFull * (1 - 0.4 * ex.press) * (1 - 0.3 * Math.abs(ex.smile)) * (1 + 0.5 * ex.oround);
    const up = [], uy = [], uz = [], lo = [], ly = [], lz = [], ml = [], my2 = [], mz = [];
    for (let i = 0; i < n; i++) { const u = (i / (n - 1)) * 2 - 1, x = u * w0, corner = u * u;
      const yl = my + 0.0013 * ex.quiver * Math.sin(Tt * 47 + u * 7) + 0.004 * ex.nosew * (1 - corner) + smileLift * corner - 0.0035 * ex.smile * (1 - corner) + 0.004 * ex.frown * (1 - corner) + ex.smirk * 0.006 * u + ex.mouthY * 0.0025 * u + 0.012 * (u < 0 ? ex.smileL : ex.smileR) * corner + 0.003 * ex.scrunch * (1 - corner);
      const tp = (1 - 0.7 * corner) * thick + 0.0008, gap = open * (1 - corner * 0.9), bt = (ex.bite || 0);
      const yu = yl + gap * 0.25 + tp * 0.4, yw = yl - gap * 0.75 - tp * 0.5 + bt * 0.0075 * (1 - corner);
      const lz_ = this.lipZ ?? 1; up.push([x, yu, surf(x, yu) + tp * 0.7 * lz_]); uy.push(tp * (this.sp.pixar ? 0.62 + 0.25 * gauPX(Math.abs(u), 0.28, 0.2) : 0.85)); uz.push(tp * 0.9 * lz_);
      lo.push([x, yw, surf(x, yw) + tp * 0.8 * lz_]); ly.push(tp * 1.05); lz.push(tp * lz_);
      ml.push([x, yl - gap * 0.25, surf(x, yl) + tp * 0.5]); my2.push(0.0009 + gap * 0.28); mz.push(tp * 0.6); }
    this.upS.set(up, uy, uz); this.loS.set(lo, ly, lz); this.mlS.set(ml, my2, mz); this.mlS.visible = open < 0.004;
    const mi = this.mouthIn; mi.visible = open > 0.006 || ex.teeth > 0.3; if (mi.visible) { mi.position.set(0, my - open * 0.25, surf(0, my) - 0.001); mi.scale.set(w0 * 0.82, Math.max(0.003, open * 0.75 + 0.002), 0.006); }
    const tgv = clamp((ex.tongueV || 0) + ex.tongueOut, 0, 1), tg = this.tongue; tg.visible = open > 0.014 || ex.tongueOut > 0.1; if (tg.visible) { tg.position.set(0, my - open * (0.55 - 0.25 * tgv) + 0.002 * ex.tongueOut, surf(0, my) - 0.0035 + 0.004 * ex.tongueOut); tg.scale.set(w0 * (0.5 + 0.12 * ex.tongueOut), Math.max(0.002, open * 0.28 + 0.003 * ex.tongueOut), 0.006 + 0.004 * ex.tongueOut); }
    const te = this.teeth, tl = this.teethLo; te.visible = (ex.teeth > 0.3 || (ex.bite || 0) > 0.4) && open > 0.004; if (te.visible) { te.position.set(0, my + open * 0.2, surf(0, my) + (this.sp.pixar ? -0.003 : 0.002)); te.scale.set(w0 * (this.sp.pixar ? 0.6 : 0.78), Math.max(0.002, open * 0.3), 0.004); }
    tl.visible = ex.teeth > 0.55 && open > 0.012 && (ex.bite || 0) < 0.4 && tgv < 0.6; if (tl.visible) { tl.position.set(0, my - open * 0.72, surf(0, my) + (this.sp.pixar ? -0.003 : 0.0015)); tl.scale.set(w0 * (this.sp.pixar ? 0.55 : 0.7), Math.max(0.002, open * 0.2), 0.004); }
    this._deform(open * 0.82, ex.puff, ex);
    this._decals(ex);
  }
  // ---- jaw drop + cheek puff: CPU deformation of the head vertices below the mouth line (cheap: ~3.7k vertices, only when something changed) ----
  _initJaw() {
    const g = this.headMesh.geometry, P = g.attributes.position, n = P.count, my = this.mouthY0; this._rest = Float32Array.from(P.array); this._jw = new Float32Array(n); this._pw = new Float32Array(n); this._jawLast = 0; this._puffLast = 0;
    for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), ax = Math.abs(x), front = sstep(-0.02, 0.09, z);
      this._jw[i] = sstep(my + 0.014, my - 0.05, y) * front * (1 - 0.55 * sstep(0.07, 0.16, ax));                                         // below the mouth line, in front of the ear hinge
      this._pw[i] = front * Math.exp(-(((ax - 0.085) / 0.04) ** 2) - (((y - (my + 0.012)) / 0.045) ** 2)); }                              // cheeks beside the mouth
  }
  _deform(jawDy, puff, ex) {
    if (Math.abs(jawDy - this._jawLast) < 0.0004 && Math.abs(puff - this._puffLast) < 0.01) return; this._jawLast = jawDy; this._puffLast = puff;
    const g = this.headMesh.geometry, P = g.attributes.position, R = this._rest, n = P.count;
    for (let i = 0; i < n; i++) { const w = this._jw[i], pw = this._pw[i]; let x = R[i * 3], y = R[i * 3 + 1] - jawDy * w, z = R[i * 3 + 2] - jawDy * 0.28 * w;
      if (pw > 0.001 && puff > 0.01) { x += Math.sign(x) * 0.013 * puff * pw; z += 0.006 * puff * pw; } P.setXYZ(i, x, y, z); }
    P.needsUpdate = true; g.computeVertexNormals();
    if (this.jawFollow) for (const m of this.jawFollow) m[0].position.y = -jawDy * m[1];
  }
  // ---- expression wrinkles (thin skin-shade lines that appear with brow raise / frown / smile): forehead, glabella, crow's feet, nasolabial folds ----
  _buildDecals(skinHex, surf, F) {
    const fr = this.faceRoot, mat = M(shade(skinHex, 0.7), { noInk: 1 }); this.dec = { fh: [], gl: [], cf: [], nl: [] }; const eg = F.eyeGap, ey = F.eyeY;
    for (let i = 0; i < 3; i++) { const y = 0.118 + i * 0.016, b = B_(fr, mat, 0.085, 0.0013, 0.0015, 0, y, surf(0, y) + 0.0012); b.visible = false; this.dec.fh.push({ m: b, y0: y }); }
    for (const s of [-1, 1]) { const x = s * eg * 0.3, y = F.eyeY + 0.062; const b = B_(fr, mat, 0.0016, 0.02, 0.0015, x, y, surf(x, y) + 0.0012); b.visible = false; this.dec.gl.push({ m: b, x0: x, y0: y }); }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = s * (eg + 0.034 + i * 0.002), y = ey - 0.006 - i * 0.011, b = B_(fr, mat, 0.016, 0.0012, 0.0015, x, y, surf(x, y) + 0.0012); b.rotation.z = s * (0.35 - i * 0.3); b.visible = false; this.dec.cf.push({ m: b, i }); }
    for (const s of [-1, 1]) { const x = s * 0.048, y = this.mouthY0 + 0.025, b = B_(fr, mat, 0.0014, 0.034, 0.0015, x, y, surf(x, y) + 0.0012); b.rotation.z = s * 0.5; b.visible = false; this.dec.nl.push({ m: b, s }); }
  }
  _decals(ex) {
    const raise = ex.brow + 0.5 * ex.wide + 0.3 * ex.browArc; this.dec.fh.forEach((d, i) => { d.m.visible = raise > 0.55 + i * 0.18; d.m.position.y = d.y0 + 0.012 * ex.brow; });
    const frown = Math.max(0, -ex.browTilt) * 0.8 + 0.5 * ex.frown * (ex.browTilt > 0.4 ? 1 : 0.4) + 0.4 * ex.scrunch; this.dec.gl.forEach((d) => { d.m.visible = frown > 0.45; d.m.position.y = d.y0 - 0.012 * Math.max(0, -ex.browTilt) * 0.5; });
    const crow = (ex.smile > 0.7 || ex.cheek > 0.65 || ex.squint > 0.4) ? 1 : 0; this.dec.cf.forEach((d) => { d.m.visible = !!crow && d.i < (ex.cheek > 0.9 || ex.squint > 0.5 ? 3 : 2); });
    this.dec.nl.forEach((d) => { d.m.visible = ex.smile > 0.5 || ex.cheek > 0.6 || ex.scrunch > 0.4; });
  }
  updateProp(p) {
    const pr = p.prop; const g = this.props; while (g.children.length) g.remove(g.children[0]);
    if (!pr) return; const list = Array.isArray(pr) ? pr : [pr];
    for (const q of list) { const H = this.handPos[q.hand || 'R']; if (!H) continue; const grp = new THREE.Group(); grp.position.copy(H); g.add(grp); if (q.rot) grp.rotation.set(...q.rot);
      const white = M('#f3efe6'), dark = M('#1b1a1e');
      switch (q.k) { case 'cup': { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.038, 0.07, 16), white); c.position.set(0, -0.0, 0.0); grp.add(c); break; } case 'coin': { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.004, 14), M('#d8b24a', { emis: 0.1 })); c.rotation.x = Math.PI / 2; grp.add(c); break; } } }
  }
  // world position of a hand (palm centre) and a body point, for QA / grip logic
  palmWorld(s) { const v = this.handPos[s].clone(); this.torso.updateWorldMatrix(true, false); return this.torso.localToWorld(v); }
  shoulderWorld(s) { const v = new THREE.Vector3((s === 'L' ? -1 : 1) * this.LS, 0.55, 0); this.torso.updateWorldMatrix(true, false); return this.torso.localToWorld(v); }
  headWorld() { const v = new THREE.Vector3(0, 0, 0); this.head.updateWorldMatrix(true, false); return this.head.localToWorld(v); }
  footWorld(i) { const v = this.shoes[i].position.clone(); this.pelvis.updateWorldMatrix(true, false); return this.pelvis.localToWorld(v); }
}

// deterministic random face so crowds / extras never share one face. randomFace(7) -> face params (pass as {face: randomFace(7)})
export function randomFace(seed = 1) {
  const r = (i, a, b) => { const x = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453; return a + (x - Math.floor(x)) * (b - a); };
  const base = Object.values(FACES)[Math.floor(r(0, 0, 6)) % 6];
  return { ...base, w: base.w * r(1, 0.94, 1.06), jaw: clamp(base.jaw + r(2, -0.08, 0.08), 0.65, 1.05), chin: base.chin + r(3, -0.04, 0.05), cheek: clamp(base.cheek + r(4, -0.15, 0.15), 0, 0.7), brow: clamp(base.brow + r(5, -0.2, 0.2), 0, 1), noseL: base.noseL * r(6, 0.9, 1.1), noseW: base.noseW * r(7, 0.9, 1.1), eyeGap: base.eyeGap + r(8, -0.006, 0.006), eyeSize: base.eyeSize * r(9, 0.92, 1.08), lipFull: base.lipFull * r(10, 0.85, 1.15), mouthW: base.mouthW * r(11, 0.92, 1.08), ear: base.ear * r(12, 0.9, 1.1), age: 0 };
}
