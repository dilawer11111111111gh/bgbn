// srig.js : SPRITE RIG — animates the user's own character art (head + body cut from their images by tools/cut_cast.py).
// Head and clothes are the artist's pixels; arms and legs are redrawn as the same ink lines (same width + colour) so they can
// take any pose; faces can switch to new expressions drawn in the same simple ink style (dots, lid lines, arcs, mouths).
// All coordinates are in SOURCE image pixels; the rig canvas has the feet at (CX, FY).
export const RW = 1000, RH = 1300, CX = 500, FY = 1220;
const R = (d) => (d * Math.PI) / 180;
const load = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
export const EASE = { io: (u) => u * u * (3 - 2 * u), in: (u) => u * u * u, out: (u) => 1 - (1 - u) ** 3, snap: (u) => 1 - (1 - u) ** 4,
  back: (u) => { const c = 2.0; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; } };
const mixV = (a, b, k) => (typeof a === 'number' && typeof b === 'number' ? a + (b - a) * k : Array.isArray(a) && Array.isArray(b) ? a.map((v, i) => mixV(v, b[i], k)) : k < 0.5 ? a : b);
// pose-to-pose keys: [[t, pose, dur = 0.12, ease = 'back'], ...]; pose reached at t, move starts at t - dur
export function keys(t, list, base = {}) { let cur = { ...base };
  for (const [t1, p, d = 0.12, e = 'back'] of list) { const t0 = t1 - d; if (t < t0) break; if (t >= t1) { cur = { ...cur, ...p }; continue; }
    const k = (EASE[e] || EASE.io)(Math.min(1, Math.max(0, (t - t0) / d))); const o = { ...cur }; for (const q in p) o[q] = q in cur ? mixV(cur[q], p[q], k) : p[q]; cur = o; break; }
  return cur; }
export const faceAt = (t, list) => { let f = list[0][1]; for (const [t1, ff] of list) if (t >= t1) f = ff; return f; };
// per-character facial hair / glasses redrawn on top of a replaced face
const EXTRAS = { king: { goatee: 1 }, vizier: { goatee: 1 }, sheriff: { stache: 'big', straw: 1 }, tinker: { glasses: 1, stache: 'small' } };

export class SpriteRig {
  static async load(meta, name, base = '../../assets/cast/') { const m = meta[name]; const r = new SpriteRig(m, name); [r.head, r.body, r.blank] = await Promise.all([load(base + m.head.file), load(base + m.body.file), load(base + m.head.file.replace('_head', '_headblank'))]); return r; }
  constructor(m, name) { this.m = m; this.name = name; this.x = EXTRAS[name] || {}; this.cv = document.createElement('canvas'); this.cv.width = RW; this.cv.height = RH; this.g = this.cv.getContext('2d');
    const hx = (m.hipL[0] + m.hipR[0]) / 2; this.ox = CX - hx; this.oy = FY - m.feet;   // source -> rig canvas
    const legLen = m.feet - m.hipL[1]; this.TH = legLen * 0.5; this.SH = legLen * 0.5; const armLen = (m.hipL[1] - m.shoulderL[1]) * 1.05 + 20; this.UA = armLen * 0.52; this.FA = armLen * 0.48; }
  draw(p0 = {}) {
    const p = { dir: 1, rot: 0, lean: 0, hop: 0, sx: 1, sy: 1, crouch: 0, headTilt: 0, headNod: 0, headX: 0, armL: [8, 6], armR: [8, 6], legL: null, legR: null, face: null, ...p0 };
    const g = this.g, m = this.m, ink = m.ink, lw = m.lw; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, RW, RH);
    g.translate(CX, FY); g.scale(p.dir, 1); g.rotate(R(p.rot)); g.scale(p.sx, p.sy); g.translate(-CX, -FY);
    g.translate(this.ox, this.oy - p.hop); g.lineCap = 'round'; g.lineJoin = 'round';
    const hip = [(m.hipL[0] + m.hipR[0]) / 2, m.hipL[1] + p.crouch * 70];
    const dv = (a) => [Math.sin(R(a)), Math.cos(R(a))];
    // legs: from the hip line down to the floor (feet stay planted unless legL/legR are given)
    for (const [hp, L, s] of [[m.hipL, p.legL, -1], [m.hipR, p.legR, 1]]) { const h0 = [hp[0], hp[1] + p.crouch * 70];
      let knee, foot; if (L) { const a = dv(s * L[0]); knee = [h0[0] + a[0] * this.TH, h0[1] + a[1] * this.TH]; const b = dv(s * (L[0] + L[1])); foot = [knee[0] + b[0] * this.SH, knee[1] + b[1] * this.SH]; }
      else { foot = [h0[0] + s * (10 + p.crouch * 40), m.feet + p.hop * 0]; const d = Math.hypot(foot[0] - h0[0], foot[1] - h0[1]), L2 = this.TH + this.SH, bend = Math.sqrt(Math.max(0, (L2 / 2) ** 2 - (d / 2) ** 2)); knee = [(h0[0] + foot[0]) / 2 + s * bend, (h0[1] + foot[1]) / 2]; }
      g.strokeStyle = ink; g.lineWidth = lw; g.beginPath(); g.moveTo(h0[0], h0[1] - 10); g.lineTo(knee[0], knee[1]); g.lineTo(foot[0], foot[1]); g.lineTo(foot[0] + s * 34, foot[1] + 2); g.stroke(); }
    // torso (the artist's clothes) leaning around the hip
    g.save(); g.translate(hip[0], hip[1]); g.rotate(R(p.lean)); g.translate(-hip[0], -hip[1]);
    if (this.body) g.drawImage(this.body, m.body.x0, m.body.y0 + p.crouch * 70);
    // arms: [shoulder angle (0 = down, + = outward), elbow bend]
    const arm = (sh, A, s) => { const s0 = [sh[0], sh[1] + p.crouch * 70]; const a = dv(s * A[0]); const el = [s0[0] + a[0] * this.UA, s0[1] + a[1] * this.UA]; const b = dv(s * (A[0] + A[1])); const hd = [el[0] + b[0] * this.FA, el[1] + b[1] * this.FA];
      g.strokeStyle = ink; g.lineWidth = lw; g.beginPath(); g.moveTo(s0[0], s0[1]); g.quadraticCurveTo(el[0], el[1], hd[0], hd[1]); g.stroke(); g.fillStyle = ink; g.beginPath(); g.arc(hd[0], hd[1], lw * 0.95, 0, 7); g.fill(); return hd; };
    this.handL = arm(m.shoulderL, p.armL, -1); this.handR = arm(m.shoulderR, p.armR, 1);
    // head: pivots at the chin
    const h = m.head, neck = [h.cx, h.cy + h.r * 0.92 + p.crouch * 70];
    g.save(); g.translate(neck[0] + p.headX, neck[1] + p.headNod); g.rotate(R(p.headTilt)); g.scale(p.headSx || 1, p.headSy || 1); g.translate(-neck[0], -neck[1]);
    const hi = p.face && this.blank ? this.blank : this.head; if (hi) g.drawImage(hi, h.x0, h.y0 + p.crouch * 70);
    if (p.face) this.face(g, p.face, h.cx, h.cy + p.crouch * 70, h.r);
    g.restore(); g.restore();
    return this.cv;
  }
  // a NEW face over the artist's head, in the same ink style
  face(g, f, cx, cy, r) {
    const m = this.m, ink = m.ink, lw = m.lw; g.save(); g.beginPath(); g.arc(cx, cy, r - lw * 0.75, 0, 7); g.clip();
    g.restore();
    const ex = r * 0.24, ey = cy - r * 0.06, E = f.eye || 'dot', look = f.look || [0, 0];
    g.strokeStyle = ink; g.fillStyle = ink; g.lineCap = 'round';
    for (const s of [-1, 1]) { const x = cx + s * ex + look[0] * 6, y = ey + look[1] * 5; g.lineWidth = lw * 0.42;
      if (E === 'closed') { g.beginPath(); g.moveTo(x - 14, y); g.quadraticCurveTo(x, y + 8, x + 14, y); g.stroke(); }
      else if (E === 'happy') { g.beginPath(); g.moveTo(x - 15, y + 6); g.quadraticCurveTo(x, y - 12, x + 15, y + 6); g.stroke(); }
      else if (E === 'wide') { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, 21, 0, 7); g.fill(); g.lineWidth = lw * 0.4; g.stroke(); g.fillStyle = ink; g.beginPath(); g.arc(x + look[0] * 6, y + look[1] * 6, 8, 0, 7); g.fill(); }
      else if (E === 'x') { g.beginPath(); g.moveTo(x - 11, y - 11); g.lineTo(x + 11, y + 11); g.moveTo(x + 11, y - 11); g.lineTo(x - 11, y + 11); g.stroke(); }
      else { g.beginPath(); g.ellipse(x, y, 7.5, 9, 0, 0, 7); g.fill();
        if (E === 'lid') { g.lineWidth = lw * 0.4; g.beginPath(); g.moveTo(x - 17, y - 6 + s * 2); g.lineTo(x + 17, y - 6 - s * 2); g.stroke(); } } }
    // brows: thin, short; b > 0 raised, b < 0 angry (inner ends down)
    const b = f.brow || 0; g.lineWidth = lw * 0.38; for (const s of [-1, 1]) { const x = cx + s * ex, y = ey - 34 - b * 10; g.beginPath(); g.moveTo(x - s * 16, y + (b < 0 ? 10 * -b : -4 * b)); g.quadraticCurveTo(x, y - 6, x + s * 16, y); g.stroke(); }
    // mouth
    const M = f.mouth || 'flat', my = cy + r * 0.42, mo = f.mo ?? 0.5; g.lineWidth = lw * 0.4;
    if (M === 'flat') { g.beginPath(); g.moveTo(cx - 18, my); g.lineTo(cx + 18, my); g.stroke(); }
    else if (M === 'smile' || M === 'smirk') { g.beginPath(); g.moveTo(cx - 28, my - 6); g.quadraticCurveTo(cx, my + 16, cx + 30, my - (M === 'smirk' ? 14 : 6)); g.stroke(); }
    else if (M === 'frown') { g.beginPath(); g.moveTo(cx - 22, my + 8); g.quadraticCurveTo(cx, my - 8, cx + 22, my + 8); g.stroke(); }
    else if (M === 'o' || M === 'talk') { g.fillStyle = '#5a1e24'; g.beginPath(); g.ellipse(cx, my + 4, 12 + 6 * mo, 6 + 20 * mo, 0, 0, 7); g.fill(); g.stroke(); }
    else if (M === 'grin' || M === 'teeth') { const w = M === 'grin' ? 40 : 30, h2 = M === 'grin' ? 26 : 16; g.fillStyle = '#ffffff'; g.beginPath(); if (M === 'grin') { g.moveTo(cx - w, my - 8); g.quadraticCurveTo(cx, my - 2, cx + w, my - 8); g.quadraticCurveTo(cx + w * 0.7, my + h2, cx, my + h2); g.quadraticCurveTo(cx - w * 0.7, my + h2, cx - w, my - 8); } else g.roundRect(cx - w, my - 8, w * 2, h2, 6); g.fill(); g.stroke();
      g.lineWidth = lw * 0.25; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(cx + k * w * 0.32, my - 6); g.lineTo(cx + k * w * 0.32, my + h2 - 4); g.stroke(); } }
    else if (M === 'wavy') { g.beginPath(); for (let k = 0; k <= 10; k++) g.lineTo(cx - 24 + k * 4.8, my + Math.sin(k * 1.7) * 5); g.stroke(); }
    // the character's own facial hair / glasses
    const X = this.x; g.fillStyle = ink;
    if (X.goatee) { g.beginPath(); g.moveTo(cx - 12, my + 30); g.lineTo(cx + 12, my + 30); g.lineTo(cx, my + 72); g.closePath(); g.fill(); }
    if (X.stache) { const k = X.stache === 'big' ? 1.25 : 0.7; g.beginPath(); g.ellipse(cx - 20 * k, my - 16, 22 * k, 12 * k, 0.2, 0, 7); g.ellipse(cx + 20 * k, my - 16, 22 * k, 12 * k, -0.2, 0, 7); g.fill(); }
    if (X.glasses) { g.lineWidth = lw * 0.35; for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * ex, ey, 26, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(cx - ex + 26, ey); g.lineTo(cx + ex - 26, ey); g.stroke(); }
  }
}
