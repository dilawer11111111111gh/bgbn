// rig2.js : ACTING RIG v2 — a boned 2D cartoon character drawn on a canvas, made for snappy, readable acting.
//  * real joints: hips, bendy spine, neck, head (nod/tilt), shoulders, elbows, hips, knees, feet
//  * any view between FRONT (yaw 0) and SIDE PROFILE (yaw 1): eyes slide, far eye hides, nose + profile appear, torso narrows
//  * whole-body rotation around the feet (falls, tips, tumbles), squash & stretch at the feet
//  * expressions: eyes (open/wide/half/closed/happy/x/cross/tiny/spiral), pupils look, brows, 8 mouths, sweat, shock lines, blush
//  * SMEARS: pass the previous-frame pose and fast limbs / fast body rotation leave ghost trails (2D animation smear frames)
//  * TIMING: keys(t, list) = pose-to-pose with holds, anticipation and overshoot ('back'), 2-frame snaps, ease in/out
// Units: canvas pixels. Feet pivot at (CW/2, GROUND). Angles in degrees; 0 = pointing DOWN, + = toward the facing side.
export const INK = '#2a1810';
const R = (d) => (d * Math.PI) / 180;
export const CW = 1400, CH = 1300, GROUND = 1180;
const P = { HEAD: 102, NECK: -26, TORSO: 350, TW: 214, UA: 125, FA: 118, TH: 72, SH: 72, HAND: 6 };
// paper-grain texture shared by heads and clothes (the reference's soft printed look)
let GRAIN = null; const grain = () => { if (GRAIN) return GRAIN; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const im = g.createImageData(256, 256); let s = 7;
  for (let i = 0; i < im.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = (s / 2147483647); const a = v < 0.5 ? 0 : 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = a; im.data[i + 3] = Math.round(14 + 22 * Math.abs(v - 0.5)); } g.putImageData(im, 0, 0); GRAIN = c; return c; };

export const EASE = {
  io: (u) => u * u * (3 - 2 * u), in: (u) => u * u * u, out: (u) => 1 - (1 - u) ** 3, lin: (u) => u,
  back: (u) => { const c = 2.2; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; },
  snap: (u) => 1 - (1 - u) ** 4,
  elastic: (u) => (u <= 0 ? 0 : u >= 1 ? 1 : Math.pow(2, -9 * u) * Math.sin((u * 10 - 0.75) * (2 * Math.PI) / 3) + 1),
};
const isNum = (v) => typeof v === 'number';
function mixVal(a, b, k) { if (isNum(a) && isNum(b)) return a + (b - a) * k; if (Array.isArray(a) && Array.isArray(b)) return a.map((v, i) => mixVal(v, b[i], k)); if (a && b && typeof a === 'object' && typeof b === 'object') { const o = { ...a }; for (const q in b) o[q] = q in a ? mixVal(a[q], b[q], k) : b[q]; return o; } return k < 0.5 ? a : b; }
// pose-to-pose: list = [[t, pose, dur = 0.12, ease = 'back'], ...] — the pose is REACHED at t; the move starts at t - dur
export function keys(t, list, base = {}) {
  let cur = { ...base };
  for (let i = 0; i < list.length; i++) { const [t1, p, d = 0.12, e = 'back'] = list[i]; const t0 = t1 - d;
    if (t < t0) break; const tgt = { ...cur, ...p }; if (t >= t1) { cur = tgt; continue; }
    const k = (EASE[e] || EASE.io)(Math.min(1, Math.max(0, (t - t0) / Math.max(1e-3, d)))); const o = { ...cur }; for (const q in p) o[q] = q in cur ? mixVal(cur[q], p[q], k) : p[q]; cur = o; break; }
  return cur;
}
// faces swap instantly (like 2D replacement mouths/eyes)
export function faceAt(t, list) { let f = list[0][1]; for (const [t1, ff] of list) if (t >= t1) f = ff; return f; }

export const DEFAULT_POSE = { dir: 1, yaw: 0.85, rot: 0, pivot: 'feet', x: 0, y: 0, hop: 0, sx: 1, sy: 1, lean: 0, bend: 0, crouch: 0, headTilt: 0, headNod: 0, headLag: 0,
  aN: [8, 10], aF: [-6, 12], lN: null, lF: null, hatOff: 0, hatRot: 0, prop: null, propAng: 0, face: { eye: 'open', look: [0.3, 0], brow: 0, mouth: 'line', mo: 0.5 } };

export class Rig2 {
  constructor(o = {}) {
    this.o = { skin: '#f8f8f6', coat: '#8a2a1a', coat2: null, trim: '#2a2a32', belt: '#3a2418', hat: 'helmet', hatCol: '#8a8f9a', plume: null, hair: '#3a2418', mustache: false, beard: null, plate: '#8a909c', sword: '#d8dde4', scale: 1, ...o };
    this.cv = document.createElement('canvas'); this.cv.width = CW; this.cv.height = CH; this.g = this.cv.getContext('2d');
  }
  // world helpers for the scene: where is a body point (canvas px) after the last draw?
  draw(p0, prev = null) {
    const p = { ...DEFAULT_POSE, ...p0, face: { ...DEFAULT_POSE.face, ...(p0.face || {}) } }; const g = this.g;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH);
    // smear ghost: the whole body where it was a frame ago (fast tips/tumbles), then the real body
    if (prev) { const dr = Math.abs((prev.rot || 0) - (p.rot || 0)), dy = Math.abs((prev.hop || 0) - (p.hop || 0)) + Math.abs((prev.y || 0) - (p.y || 0)) + Math.abs((prev.x || 0) - (p.x || 0));
      if (dr > 9 || dy > 40) { const steps = Math.min(3, Math.ceil(Math.max(dr / 9, dy / 40))); for (let s = steps; s >= 1; s--) { const k = s / (steps + 1); g.globalAlpha = 0.16 * (1 - k * 0.5); this.body(g, mixVal(p, { ...p, ...prev, face: p.face }, k), true); } g.globalAlpha = 1; } }
    this.body(g, p, false, prev ? { ...DEFAULT_POSE, ...prev } : null);
    this.last = p; return this.cv;
  }
  body(g, p, ghost, prev) {
    const o = this.o, dir = p.dir, yaw = Math.max(0, Math.min(1, p.yaw));
    const dv = (a) => [Math.sin(R(a)) * dir, Math.cos(R(a))];
    g.save(); const px = CW / 2 + p.x, py = GROUND + p.y; g.translate(px, py); g.rotate(R(p.rot) * dir); g.scale(p.sx, p.sy); g.translate(0, -p.hop);
    g.lineCap = 'round'; g.lineJoin = 'round';
    // ---- legs from the hip: feet stay on the ground (the near leg is solved so its foot sits at the pivot)
    const cr = p.crouch; const lN = p.lN || [4 + 38 * cr, -8 - 92 * cr], lF = p.lF || [-6 + 30 * cr, -4 - 80 * cr];
    const fk = (L) => { const k = dv(L[0]), kk = [k[0] * P.TH, k[1] * P.TH]; const f = dv(L[0] + L[1]); return [kk, [kk[0] + f[0] * P.SH, kk[1] + f[1] * P.SH]]; };
    const [kN, fN] = fk(lN), [kF, fF] = fk(lF); const hip = p.lN || p.crouch ? [-fN[0], -fN[1]] : [0, -(P.TH + P.SH)];
    if (!p.lN && !p.crouch) { hip[0] = 0; }
    const leg = (kq, fq, far) => { const k = [hip[0] + kq[0], hip[1] + kq[1]], f = [hip[0] + fq[0], hip[1] + fq[1]]; g.strokeStyle = far ? '#4a3428' : INK; g.lineWidth = 12; g.beginPath(); g.moveTo(hip[0], hip[1]); g.quadraticCurveTo(2 * k[0] - (hip[0] + f[0]) / 2, 2 * k[1] - (hip[1] + f[1]) / 2, f[0], f[1]); g.stroke();
      g.fillStyle = far ? '#4a3428' : INK; g.beginPath(); g.ellipse(f[0] + dir * 10, f[1] - 3, 16, 8, 0, 0, 7); g.fill(); };
    // ---- spine / torso
    const lean = p.lean, chestA = lean + p.bend * 0.5; const sp = dv(180 + lean); const chest = [hip[0] + sp[0] * P.TORSO + dir * p.bend * 0.6, hip[1] + sp[1] * P.TORSO];
    const tw = P.TW * (1 - 0.32 * yaw);
    const shoulder = (side) => [chest[0] + side * tw * 0.36 * (1 - 0.6 * yaw) + dir * yaw * (side > 0 ? 4 : -2), chest[1] + 92];
    const arm = (A, side, far, isProp) => { const s = shoulder(side); const e = dv(lean + A[0]); const el = [s[0] + e[0] * P.UA, s[1] + e[1] * P.UA]; const h2 = dv(lean + A[0] + A[1]); const hd = [el[0] + h2[0] * P.FA, el[1] + h2[1] * P.FA];
      g.strokeStyle = far ? '#4a3428' : INK; g.lineWidth = 11; g.beginPath(); g.moveTo(s[0], s[1]); g.quadraticCurveTo(2 * el[0] - (s[0] + hd[0]) / 2, 2 * el[1] - (s[1] + hd[1]) / 2, hd[0], hd[1]); g.stroke();
      if (isProp && p.prop === 'sword') { const a = lean + A[0] + A[1] + p.propAng; const v = dv(a); g.save(); g.translate(hd[0], hd[1]); g.rotate(Math.atan2(v[0], -v[1]));
        g.fillStyle = o.sword; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(-9, -22); g.lineTo(-9, -230); g.lineTo(0, -258); g.lineTo(9, -230); g.lineTo(9, -22); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = '#9aa0aa'; g.beginPath(); g.roundRect(-34, -30, 68, 14, 5); g.fill(); g.stroke(); g.fillStyle = '#5a3a22'; g.beginPath(); g.roundRect(-7, -16, 14, 34, 4); g.fill(); g.stroke(); g.restore(); }
      g.fillStyle = far ? '#4a3428' : INK; g.beginPath(); g.arc(hd[0], hd[1], P.HAND, 0, 7); g.fill(); return hd; };
    // arm smears: ghost arms where the arm was last frame if it swung fast
    const armGhost = (A0, A1, side) => { if (!prev || ghost) return; const d = Math.abs(A0[0] - A1[0]) + Math.abs(A0[1] - A1[1]); if (d < 28) return; g.save(); for (let s = 1; s <= 3; s++) { g.globalAlpha = 0.22 - s * 0.05; arm(mixVal(A1, A0, 1 - s / 4), side, false, side > 0); } g.restore(); };
    arm(p.aF, -1, true, false); leg(kF, fF, true);
    // torso: a tall rounded CAPSULE (reference body) + the outfit; flat colour, soft side shade, paper grain, thin ink
    g.save(); g.translate(hip[0], hip[1]); g.rotate(R(-lean * dir)); const TH = P.TORSO, wb = tw * 0.5;
    const wt = wb * 0.84, wh = wb * 1.02; const cap = () => { g.beginPath(); g.moveTo(-wh, -4); g.bezierCurveTo(-wh * 1.02, -TH * 0.4, -wt * 1.02, -TH * 0.75, -wt, -TH + wt * 0.85); g.bezierCurveTo(-wt * 0.98, -TH - 4, wt * 0.98, -TH - 4, wt, -TH + wt * 0.85); g.bezierCurveTo(wt * 1.02, -TH * 0.75, wh * 1.02, -TH * 0.4, wh, -4); g.quadraticCurveTo(0, 10, -wh, -4); g.closePath(); };
    cap(); g.fillStyle = o.coat; g.fill(); g.save(); cap(); g.clip();
    const fx = dir * yaw * wb * 0.25;
    if (o.outfit === 'apron') { g.fillStyle = o.coat2 || '#c87a2e'; g.beginPath(); g.roundRect(-wb * 0.78 + fx, -TH * 0.68, wb * 1.56, TH * 0.72, 18); g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke();
      g.beginPath(); g.roundRect(-wb * 0.45 + fx, -TH * 0.36, wb * 0.5, 40, 6); g.stroke(); g.beginPath(); g.moveTo(-wb * 0.6 + fx, -TH * 0.68); g.lineTo(-wb * 0.3 + fx, -TH + 30); g.moveTo(wb * 0.6 + fx, -TH * 0.68); g.lineTo(wb * 0.3 + fx, -TH + 30); g.stroke(); }
    else if (o.outfit === 'robe') { g.fillStyle = o.coat2 || 'rgba(0,0,0,0.12)'; g.fillRect(-6 + fx, -TH, 12, TH + 20); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 3; g.beginPath(); g.moveTo(fx, -TH + 40); g.lineTo(fx, 0); g.stroke(); }
    else { g.fillStyle = o.plate || '#9aa0aa'; g.beginPath(); g.roundRect(-wb, -TH + wb * 0.5, wb * 2, 46, 10); g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke();
      g.fillStyle = o.coat2 || 'rgba(255,255,255,0.12)'; g.fillRect(-wb * 0.35 + fx, -TH + wb * 0.5 + 46, wb * 0.7, TH); }
    { const sh = g.createLinearGradient(-wb, 0, wb, 0); sh.addColorStop(0, 'rgba(255,255,255,0.2)'); sh.addColorStop(0.35, 'rgba(255,255,255,0.04)'); sh.addColorStop(0.7, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(30,10,10,0.35)'); g.fillStyle = sh; g.fillRect(-wb - 4, -TH - 4, wb * 2 + 8, TH + 20); }
    { g.fillStyle = 'rgba(20,8,8,0.22)'; g.beginPath(); g.moveTo(wh * 0.38, 0); g.bezierCurveTo(wh * 0.55, -TH * 0.4, wt * 0.6, -TH * 0.75, wt * 0.45, -TH + 10); g.lineTo(wt + 20, -TH); g.lineTo(wh + 20, 0); g.closePath(); g.fill();   // painted shadow side
      g.strokeStyle = 'rgba(255,255,255,0.28)'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(-wt * 0.72, -TH + wt * 0.9); g.bezierCurveTo(-wt * 0.8, -TH * 0.7, -wh * 0.8, -TH * 0.4, -wh * 0.82, -TH * 0.14); g.stroke();   // rim light
      g.strokeStyle = 'rgba(30,10,10,0.35)'; g.lineWidth = 4; for (const fx2 of [-0.5, -0.05, 0.42]) { g.beginPath(); g.moveTo(wh * fx2, -6); g.quadraticCurveTo(wh * fx2 + 8, -TH * 0.15, wh * fx2 - 2, -TH * 0.28); g.stroke(); } }   // cloth folds at the hem
    g.fillStyle = g.createPattern(grain(), 'repeat'); g.globalAlpha = 0.5; g.fillRect(-wh - 4, -TH - 4, wh * 2 + 8, TH + 20); g.globalAlpha = 1;
    g.restore(); if (o.noBelt) {} else g.fillStyle = o.belt; g.strokeStyle = INK; g.lineWidth = 3.5; g.beginPath(); g.roundRect(-wb, -TH * 0.32, wb * 2, 14, 3); g.fill(); g.stroke();
    g.lineWidth = 7; cap(); g.stroke(); g.save(); g.translate(1.6, 1.2); g.lineWidth = 3; g.globalAlpha = 0.55; cap(); g.stroke(); g.restore();
    g.restore();
    leg(kN, fN, false);
    // ---- head
    const nk = dv(180 + lean + p.headTilt * 0.4); const neck = [chest[0] + nk[0] * P.NECK, chest[1] + nk[1] * P.NECK];
    const ha = lean + p.headTilt; const hv = dv(180 + ha); const r = P.HEAD; const hc = [neck[0] + hv[0] * r * 0.82 + dir * p.headLag, neck[1] + hv[1] * r * 0.9 + p.headNod];
    g.save(); g.translate(hc[0], hc[1]); g.rotate(R(-ha * dir)); this.head(g, p, r, dir, yaw); g.restore();
    armGhost(prev ? prev.aN : p.aN, p.aN, 1);
    this.hand = arm(p.aN, 1, false, true);
    g.restore();
    this.headPos = [px, py];   // for the scene (approx)
  }
  head(g, p, r, dir, yaw) {
    const o = this.o, f = p.face; const rx = r, ry = r * 1.02;
    g.fillStyle = o.skin; g.strokeStyle = INK; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.fill();
    g.save(); g.clip(); const sh = g.createRadialGradient(-rx * 0.35, -ry * 0.4, r * 0.1, 0, 0, r * 1.15); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.62, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(120,125,140,0.22)'); g.fillStyle = sh; g.fillRect(-r * 2, -r * 2, r * 4, r * 4); g.restore(); g.lineWidth = 7.5; g.stroke(); g.save(); g.lineWidth = 3; g.globalAlpha = 0.5; g.beginPath(); g.ellipse(1.8, 1.4, rx, ry, 0, 0.4, 2.8); g.stroke(); g.restore();
    // features sit toward the facing side (3/4 look even at yaw 0.85, never a hard profile)
    const off = dir * rx * 0.3 * yaw, sp = rx * 0.27 * (1 - yaw * 0.2), ey = -ry * 0.04, look = f.look || [0, 0], E = f.eye || 'dot';
    const eyes = [off - sp, off + sp * 0.9];
    for (const [i, ex] of eyes.entries()) { g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 5;
      if (E === 'closed') { g.beginPath(); g.moveTo(ex - 13, ey + 2); g.quadraticCurveTo(ex, ey + 9, ex + 13, ey + 2); g.stroke(); continue; }
      if (E === 'happy') { g.beginPath(); g.moveTo(ex - 13, ey + 5); g.quadraticCurveTo(ex, ey - 10, ex + 13, ey + 5); g.stroke(); continue; }
      if (E === 'x') { g.beginPath(); g.moveTo(ex - 10, ey - 10); g.lineTo(ex + 10, ey + 10); g.moveTo(ex + 10, ey - 10); g.lineTo(ex - 10, ey + 10); g.stroke(); continue; }
      if (E === 'spiral') { g.lineWidth = 3.5; g.beginPath(); for (let k = 0; k <= 26; k++) { const a = k * 0.62 + (p.t || 0) * 12, rr2 = k * 0.55; g.lineTo(ex + Math.cos(a) * rr2, ey + Math.sin(a) * rr2); } g.stroke(); continue; }
      if (E === 'wide' || E === 'cross') { const rr = 19; g.fillStyle = '#fffdf6'; g.beginPath(); g.ellipse(ex, ey, rr, rr * 1.08, 0, 0, 7); g.fill(); g.stroke();
        let lx = look[0] * 6 * dir, ly = look[1] * 6; if (E === 'cross') { lx = (i === 0 ? 7 : -7); ly = 2; } g.fillStyle = INK; g.beginPath(); g.arc(ex + lx, ey + ly, 6.5, 0, 7); g.fill(); continue; }
      if (E === 'angry') { g.save(); g.translate(ex, ey + 4); g.rotate(i === 0 ? 0.35 : -0.35); g.beginPath(); g.ellipse(0, 0, 12, 6.5, 0, 0, 7); g.fill(); g.restore(); continue; }
      if (E === 'sad') { g.beginPath(); g.ellipse(ex, ey + 3, 7, 8.5, 0, 0, 7); g.fill(); continue; }
      if (E === 'tiny') { g.beginPath(); g.arc(ex, ey, 4, 0, 7); g.fill(); continue; }
      if (E === 'half' || E === 'lid') {   // smug / sly: a lid line over a small pupil
        g.beginPath(); g.ellipse(ex + look[0] * 4 * dir, ey + 3, 6.5, 6.5, 0, 0, 7); g.fill(); g.lineWidth = 5.5; g.beginPath(); g.moveTo(ex - 15, ey - 3); g.quadraticCurveTo(ex, ey - 9, ex + 15, ey - 2); g.stroke(); continue; }
      g.save(); g.translate(ex + look[0] * 3 * dir, ey + 2 + look[1] * 3); g.rotate((i === 0 ? 0.12 : -0.12)); g.beginPath(); g.ellipse(0, 0, 11, 7.5, 0, 0, 7); g.fill(); g.restore(); }   // default: black almond eyes
    const b = (f.brow || 0) - 0.35; g.strokeStyle = INK; g.lineWidth = 6; for (const [i, ex] of eyes.entries()) { const s2 = i === 0 ? -1 : 1, by = ey - 26 - b * 8; g.beginPath(); g.moveTo(ex - 13, by + s2 * b * 5 * (b < 0 ? -1.4 : 1)); g.lineTo(ex + 13, by - s2 * b * 5 * (b < 0 ? -1.4 : 1)); g.stroke(); }
    // mustache / beard
    const mx = dir * rx * 0.3 * yaw, my = ry * 0.36;
    if (o.beard) { g.fillStyle = o.beard; g.beginPath(); g.moveTo(-rx * 0.8, 20); g.quadraticCurveTo(mx, ry * 1.35, rx * 0.8, 20); g.quadraticCurveTo(mx, ry * 0.8, -rx * 0.8, 20); g.fill(); }
    // mouth
    const M = f.mouth || 'line', mo = f.mo ?? 0.5, mw = 26, mY = my + 14; g.strokeStyle = INK; g.lineWidth = 6; g.fillStyle = '#6a1a14';
    if (M === 'line') { g.beginPath(); g.moveTo(mx - mw * 0.6, mY); g.lineTo(mx + mw * 0.6, mY); g.stroke(); }
    else if (M === 'smile' || M === 'smirk') { g.beginPath(); g.moveTo(mx - mw, mY - 6); g.quadraticCurveTo(mx, mY + (M === 'smile' ? 18 : 8), mx + mw, mY - (M === 'smirk' ? 14 : 6)); g.stroke(); }
    else if (M === 'grin') { const W2 = mw * 1.25; g.beginPath(); g.moveTo(mx - W2, mY - 10); g.quadraticCurveTo(mx, mY - 4, mx + W2, mY - 12); g.quadraticCurveTo(mx + W2 * 0.7, mY + 24, mx, mY + 26); g.quadraticCurveTo(mx - W2 * 0.7, mY + 24, mx - W2, mY - 10); g.closePath(); g.fillStyle = '#fffdf6'; g.fill(); g.stroke(); g.lineWidth = 3; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(mx + k * W2 * 0.33, mY - 8); g.lineTo(mx + k * W2 * 0.3, mY + 22); g.stroke(); } g.beginPath(); g.moveTo(mx - W2 * 0.95, mY + 7); g.lineTo(mx + W2 * 0.95, mY + 6); g.stroke(); }
    else if (M === 'frown') { g.beginPath(); g.moveTo(mx - mw, mY + 8); g.quadraticCurveTo(mx, mY - 10, mx + mw, mY + 8); g.stroke(); }
    else if (M === 'wavy') { g.beginPath(); for (let k = 0; k <= 12; k++) { const x = mx - mw + (k / 12) * mw * 2; g.lineTo(x, mY + Math.sin(k * 1.6) * 5); } g.stroke(); }
    else if (M === 'o') { g.beginPath(); g.ellipse(mx, mY + 4, 11 + 6 * mo, 13 + 14 * mo, 0, 0, 7); g.fill(); g.stroke(); }
    else if (M === 'scream') { g.beginPath(); g.ellipse(mx, mY + 10, 22, 26 + 14 * mo, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#e8605a'; g.beginPath(); g.ellipse(mx, mY + 26 + 6 * mo, 12, 8, 0, 0, 7); g.fill(); }
    else if (M === 'teeth') { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(mx - mw, mY - 10, mw * 2, 22, 6); g.fill(); g.stroke(); g.beginPath(); g.moveTo(mx - mw, mY + 1); g.lineTo(mx + mw, mY + 1); g.stroke(); }
    if (o.mustache) { g.fillStyle = INK; g.beginPath(); g.moveTo(mx, my); g.bezierCurveTo(mx - 14, my - 9, mx - 36, my - 4, mx - 38, my + 6); g.bezierCurveTo(mx - 40, my + 14, mx - 30, my + 14, mx - 30, my + 8); g.bezierCurveTo(mx - 20, my + 6, mx - 10, my + 8, mx, my + 6); g.bezierCurveTo(mx + 10, my + 8, mx + 20, my + 6, mx + 30, my + 8); g.bezierCurveTo(mx + 30, my + 14, mx + 40, my + 14, mx + 38, my + 6); g.bezierCurveTo(mx + 36, my - 4, mx + 14, my - 9, mx, my); g.fill(); }
    // sweat drop + shock lines
    if (f.sweat) { g.fillStyle = '#9ad8ff'; g.strokeStyle = INK; g.lineWidth = 4; const sx = -dir * rx * 0.55, sy = -ry * 0.45 + ((p.t || 0) * 60) % 40; g.beginPath(); g.moveTo(sx, sy - 18); g.quadraticCurveTo(sx + 12, sy + 4, sx, sy + 10); g.quadraticCurveTo(sx - 12, sy + 4, sx, sy - 18); g.fill(); g.stroke(); }
    if (f.shock) { g.strokeStyle = INK; g.lineWidth = 6; for (let k = 0; k < 5; k++) { const a = R(-150 + k * 30); g.beginPath(); g.moveTo(Math.cos(a) * r * 1.25, Math.sin(a) * r * 1.2); g.lineTo(Math.cos(a) * r * 1.55, Math.sin(a) * r * 1.5); g.stroke(); } }
    // helmet (kettle hat): dome + brim; pops / tilts with hatOff / hatRot
    if (o.hat === 'helmet') { g.save(); g.translate(0, -ry * 0.55 - p.hatOff); g.rotate(R(p.hatRot * dir)); g.fillStyle = o.hatCol; g.strokeStyle = INK; g.lineWidth = 7;
      g.beginPath(); g.moveTo(-rx * 0.95, 0); g.bezierCurveTo(-rx * 0.98, -ry * 0.95, rx * 0.98, -ry * 0.95, rx * 0.95, 0); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.ellipse(-rx * 0.4, -ry * 0.5, 16, 30, -0.5, 0, 7); g.fill();
      g.fillStyle = o.hatCol; g.beginPath(); g.ellipse(0, 4, rx * 1.3, 15, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(0, -ry * 0.72); g.lineTo(0, 0); g.stroke();
      if (o.plume) { g.fillStyle = o.plume; g.beginPath(); g.moveTo(-4, -ry * 0.7); g.bezierCurveTo(-30, -ry * 1.6, dir * 60, -ry * 1.7, dir * 90, -ry * 1.2); g.bezierCurveTo(dir * 50, -ry * 1.3, dir * 20, -ry * 1.0, 6, -ry * 0.7); g.fill(); g.stroke(); }
      g.restore(); }
  }
}
