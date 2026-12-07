// crig.js : CHARACTER RIG drawn entirely in code, in the user's target style (measured from their sample sheets):
// big round white head (~1/3 of the height) with a thick dark outline, a short rounded bean torso, long thin stick legs with short feet,
// thin stick arms with round ball hands, simple faces (dot / lid eyes, thin brows, small mouths), flat-colour clothes with simple details.
// Same pose API as srig.js (dir, rot, lean, hop, sx, sy, crouch, headTilt, headNod, armL/armR [shoulder, elbow], legL/legR, face).
export const RW = 1000, RH = 1300, CX = 500, FY = 1220;
const R = (d) => (d * Math.PI) / 180;
export { keys, faceAt, EASE } from './srig.js';
const INK = '#2c1d27', SKIN = '#fbf3f1', LW = 16;
const G = { headY: 515, headR: 132, bodyTop: 628, bodyBot: 905, bodyW: 232, hipY: 875, shY: 690, shX: 104 };
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(f).map((v) => v.toString(16).padStart(2, '0')).join(''); };

export class CharRig {
  // o: { body: 'tunic'|'overalls'|'vest'|'uniform'|'stripes'|'jacket'|'apron'|'robe', col, col2, shirt, hat: 'crown'|'turban'|'cap'|'flatcap'|'brim'|'police'|'hardhat'|'headband'|'bowler'|'helmet'|null,
  //      hatCol, hair: 'bangs'|'side'|null, hairCol, stache, goatee, glasses, badge, sash, bag, patch, buttons }
  constructor(o = {}) { this.o = { body: 'tunic', col: '#b8302c', col2: '#e0a832', shirt: '#f2ead8', hat: null, hatCol: '#5a5a7a', hair: null, hairCol: '#1e1418', ...o };
    this.cv = document.createElement('canvas'); this.cv.width = RW; this.cv.height = RH; this.g = this.cv.getContext('2d'); }
  draw(p0 = {}) {
    const p = { dir: 1, rot: 0, lean: 0, hop: 0, sx: 1, sy: 1, crouch: 0, headTilt: 0, headNod: 0, headX: 0, armL: [12, -4], armR: [12, -4], legL: null, legR: null, face: null, ...p0 };
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, RW, RH);
    g.translate(CX, FY); g.scale(p.dir, 1); g.rotate(R(p.rot)); g.scale(p.sx, p.sy); g.translate(-CX, -FY); g.translate(0, -p.hop); g.lineCap = 'round'; g.lineJoin = 'round';
    const cr = p.crouch * 70, dv = (a) => [Math.sin(R(a)), Math.cos(R(a))], TH = (FY - G.hipY) * 0.5, SH = TH;
    // legs
    for (const [s, L] of [[-1, p.legL], [1, p.legR]]) { const h0 = [CX + s * 28, G.hipY + cr]; let knee, foot;
      if (L) { const a = dv(s * L[0]); knee = [h0[0] + a[0] * TH, h0[1] + a[1] * TH]; const b = dv(s * (L[0] + L[1])); foot = [knee[0] + b[0] * SH, knee[1] + b[1] * SH]; }
      else { foot = [h0[0] + s * (14 + p.crouch * 40), FY]; const d = Math.hypot(foot[0] - h0[0], foot[1] - h0[1]), bend = Math.sqrt(Math.max(0, (TH) ** 2 - (d / 2) ** 2)); knee = [(h0[0] + foot[0]) / 2 + s * bend, (h0[1] + foot[1]) / 2]; }
      g.strokeStyle = INK; g.lineWidth = LW; g.beginPath(); g.moveTo(h0[0], h0[1]); g.quadraticCurveTo(2 * knee[0] - (h0[0] + foot[0]) / 2, 2 * knee[1] - (h0[1] + foot[1]) / 2, foot[0], foot[1]); g.lineTo(foot[0] + s * 42, foot[1] + 2); g.stroke(); }
    g.save(); const hip = [CX, G.hipY + cr]; g.translate(hip[0], hip[1]); g.rotate(R(p.lean)); g.translate(-hip[0], -hip[1]); g.translate(0, cr);
    this.torso(g);
    const arm = (A, s) => { const s0 = [CX + s * G.shX, G.shY]; const a = dv(s * A[0]); const UA = 92, FA = 88; const el = [s0[0] + a[0] * UA, s0[1] + a[1] * UA]; const b = dv(s * (A[0] + A[1])); const hd = [el[0] + b[0] * FA, el[1] + b[1] * FA];
      g.strokeStyle = INK; g.lineWidth = LW; g.beginPath(); g.moveTo(s0[0], s0[1]); g.quadraticCurveTo(2 * el[0] - (s0[0] + hd[0]) / 2, 2 * el[1] - (s0[1] + hd[1]) / 2, hd[0], hd[1]); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(hd[0], hd[1], 15, 0, 7); g.fill(); return hd; };
    this.handL = arm(p.armL, -1); this.handR = arm(p.armR, 1);
    if (p.swordL != null) this.sword(g, this.handL, p.swordL); if (p.swordR != null) this.sword(g, this.handR, p.swordR);
    if (p.prop) p.prop(g, this);
    const neck = [CX, G.headY + G.headR * 0.92]; g.save(); g.translate(neck[0] + p.headX, neck[1] + p.headNod); g.rotate(R(p.headTilt)); g.translate(-neck[0], -neck[1]);
    this.back = !!p.back; this.headDraw(g, p.face || this.o.face0 || { eye: 'dot', mouth: 'flat' }); g.restore(); g.restore();
    return this.cv;
  }
  bean(g) { const W = G.bodyW / 2, T = G.bodyTop, B = G.bodyBot; g.beginPath(); g.moveTo(-W * 0.86 + CX, T + 40); g.quadraticCurveTo(-W * 0.88 + CX, T, CX, T); g.quadraticCurveTo(W * 0.88 + CX, T, W * 0.86 + CX, T + 40);
    g.bezierCurveTo(W * 1.02 + CX, T + (B - T) * 0.45, W * 1.04 + CX, B - 20, CX + W * 0.55, B - 2); g.quadraticCurveTo(CX, B + 12, CX - W * 0.55, B - 2); g.bezierCurveTo(-W * 1.04 + CX, B - 20, -W * 1.02 + CX, T + (B - T) * 0.45, -W * 0.86 + CX, T + 40); g.closePath(); }
  torso(g) { const o = this.o, W = G.bodyW / 2, T = G.bodyTop, B = G.bodyBot; const line = (w = 6) => { g.strokeStyle = INK; g.lineWidth = w; };
    g.save(); this.bean(g); g.fillStyle = o.body === 'overalls' || o.body === 'apron' || o.body === 'vest' ? o.shirt : o.col; g.fill(); g.clip();
    if (o.body === 'overalls' || o.body === 'apron') { g.fillStyle = o.col; g.beginPath(); g.roundRect(CX - W * 0.62, T + 70, W * 1.24, B - T, 26); g.fill(); g.fillRect(CX - W * 1.2, T + (B - T) * 0.62, W * 2.4, B); line(); g.beginPath(); g.roundRect(CX - W * 0.62, T + 70, W * 1.24, B - T, 26); g.stroke();
      g.beginPath(); g.roundRect(CX - 36, T + 112, 72, 56, 10); g.stroke(); g.fillStyle = o.col; for (const s of [-1, 1]) { g.fillRect(CX + s * W * 0.62 - (s > 0 ? 20 : 0), T, 20, 80); } if (o.body === 'overalls') { g.fillStyle = '#b8bec6'; for (const s of [-1, 1]) { g.beginPath(); g.arc(CX + s * W * 0.5, T + 84, 9, 0, 7); g.fill(); line(4); g.stroke(); } } }
    else if (o.body === 'vest') { g.fillStyle = o.col; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 14, T); g.lineTo(CX + s * 30, B); g.lineTo(CX + s * W * 1.3, B); g.lineTo(CX + s * W * 1.3, T); g.closePath(); g.fill(); line(); g.beginPath(); g.moveTo(CX + s * 14, T + 20); g.lineTo(CX + s * 30, B); g.stroke(); }
      line(5); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 50, T + (B - T) * 0.65); g.lineTo(CX + s * 90, T + (B - T) * 0.65); g.stroke(); } if (o.collar2) { g.fillStyle = o.collar2; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 10, T); g.lineTo(CX + s * W, T); g.lineTo(CX + s * W, T + 40); g.closePath(); g.fill(); } } }
    else if (o.body === 'stripes') { g.fillStyle = o.col2; for (let k = -3; k <= 3; k++) g.fillRect(CX + k * 40 - 5, T, 10, B - T); }
    else if (o.body === 'uniform' || o.body === 'jacket') { line(5); g.beginPath(); g.moveTo(CX, T + 30); g.lineTo(CX, B); g.stroke(); }
    if (o.buttons) { g.fillStyle = o.buttons; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(CX + (o.body === 'uniform' ? -18 : 0), T + 70 + k * 50, 9, 0, 7); g.fill(); } }
    if (o.body === 'jacket') { line(5); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 50, T + (B - T) * 0.6); g.lineTo(CX + s * 75, T + (B - T) * 0.72); g.stroke(); } }
    if (o.sash) { g.fillStyle = o.sash; g.beginPath(); g.moveTo(CX + W, T + 10); g.lineTo(CX + W + 10, T + 60); g.lineTo(CX - W, B - 50); g.lineTo(CX - W - 10, B - 100); g.closePath(); g.fill(); line(5); g.stroke(); }
    if (o.bag) { line(6); g.beginPath(); g.moveTo(CX - W * 0.7, T + 10); g.lineTo(CX + W * 0.5, T + (B - T) * 0.62); g.stroke(); g.fillStyle = o.bag; g.beginPath(); g.roundRect(CX + 10, T + (B - T) * 0.55, 100, 80, 14); g.fill(); g.stroke(); g.beginPath(); g.moveTo(CX + 10, T + (B - T) * 0.55 + 30); g.lineTo(CX + 110, T + (B - T) * 0.55 + 30); g.stroke(); }
    if (o.collar) { g.fillStyle = o.collar; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX, T + 4); g.lineTo(CX + s * 70, T + 4); g.lineTo(CX + s * 40, T + 46); g.closePath(); g.fill(); line(5); g.stroke(); } }
    if (o.badge) { g.fillStyle = o.badge; g.beginPath(); g.moveTo(CX + 40, T + 80); g.lineTo(CX + 76, T + 80); g.lineTo(CX + 76, T + 108); g.lineTo(CX + 58, T + 124); g.lineTo(CX + 40, T + 108); g.closePath(); g.fill(); line(4); g.stroke(); }
    if (o.patch) { g.fillStyle = '#f6eee0'; g.beginPath(); g.roundRect(CX + 34, T + 70, 50, 46, 8); g.fill(); line(4); g.stroke(); g.fillStyle = '#d03a32'; g.fillRect(CX + 53, T + 78, 12, 30); g.fillRect(CX + 44, T + 87, 30, 12); }
    g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(CX + W * 0.45, T, W, B - T); g.restore();
    line(LW); this.bean(g); g.stroke(); }
  headDraw(g, f) { const o = this.o, cx = CX, cy = G.headY, r = G.headR;
    g.fillStyle = SKIN; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    if (o.hair) { g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip(); g.fillStyle = o.hairCol; g.beginPath(); g.moveTo(cx - r, cy - r); g.lineTo(cx + r, cy - r);
      const y0 = cy - r * (o.hair === 'side' ? 0.35 : 0.42); g.lineTo(cx + r, y0); for (let k = 6; k >= 0; k--) { const x = cx - r + (k / 6) * 2 * r; g.quadraticCurveTo(x + r / 6, y0 + 30, x, y0); } g.closePath(); g.fill();
      if (o.hair === 'side') { g.beginPath(); g.ellipse(cx - r * 0.95, cy - r * 0.05, 26, 50, 0, 0, 7); g.ellipse(cx + r * 0.95, cy - r * 0.05, 26, 50, 0, 0, 7); g.fill(); } g.restore(); }
    g.strokeStyle = INK; g.lineWidth = LW; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
    if (!this.back) this.face(g, f, cx, cy, r); this.hat(g, cx, cy, r); }
  // a sword in a hand: a = blade angle in degrees on the canvas (0 = straight up, 90 = pointing right)
  sword(g, h, a, L = 270) { const d = [Math.sin(R(a)), -Math.cos(R(a))], n = [-d[1], d[0]], P = (k, w = 0) => [h[0] + d[0] * k + n[0] * w, h[1] + d[1] * k + n[1] * w];
    g.strokeStyle = INK; g.lineJoin = 'round'; g.lineWidth = 7; g.fillStyle = '#e4e8ee'; g.beginPath(); g.moveTo(...P(34, -13)); g.lineTo(...P(L - 30, -13)); g.lineTo(...P(L, 0)); g.lineTo(...P(L - 30, 13)); g.lineTo(...P(34, 13)); g.closePath(); g.fill(); g.stroke();
    g.lineWidth = 3.5; g.strokeStyle = '#9aa4b0'; g.beginPath(); g.moveTo(...P(44, 0)); g.lineTo(...P(L - 40, 0)); g.stroke(); g.strokeStyle = INK; g.lineWidth = 7;
    g.fillStyle = '#6e7480'; g.beginPath(); g.moveTo(...P(22, -44)); g.lineTo(...P(22, 44)); g.lineTo(...P(36, 44)); g.lineTo(...P(36, -44)); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#6a4228'; g.beginPath(); g.moveTo(...P(-26, -9)); g.lineTo(...P(-26, 9)); g.lineTo(...P(22, 9)); g.lineTo(...P(22, -9)); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#6e7480'; g.beginPath(); g.arc(...P(-32), 13, 0, 7); g.fill(); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(h[0], h[1], 16, 0, 7); g.fill(); }
  face(g, f, cx, cy, r) { const o = this.o, E = f.eye || 'dot', look = f.look || [0, 0], ex = r * 0.26, ey = cy + r * 0.02; g.strokeStyle = INK; g.fillStyle = INK; g.lineCap = 'round';
    for (const s of [-1, 1]) { const x = cx + s * ex + look[0] * 6, y = ey + look[1] * 5; g.lineWidth = 7;
      if (E === 'closed') { g.beginPath(); g.moveTo(x - 14, y); g.quadraticCurveTo(x, y + 8, x + 14, y); g.stroke(); }
      else if (E === 'happy') { g.beginPath(); g.moveTo(x - 15, y + 6); g.quadraticCurveTo(x, y - 12, x + 15, y + 6); g.stroke(); }
      else if (E === 'wide') { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, 21, 0, 7); g.fill(); g.lineWidth = 6; g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(x + look[0] * 6, y + look[1] * 6, 8, 0, 7); g.fill(); }
      else if (E === 'swirl') { g.lineWidth = 5; g.beginPath(); for (let k = 0; k < 40; k++) { const an = k * 0.45, rr = 2 + k * 0.5; g.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); } g.stroke(); }
      else if (E === 'x') { g.beginPath(); g.moveTo(x - 11, y - 11); g.lineTo(x + 11, y + 11); g.moveTo(x + 11, y - 11); g.lineTo(x - 11, y + 11); g.stroke(); }
      else { g.beginPath(); g.ellipse(x, y, 8, 9.5, 0, 0, 7); g.fill(); if (E === 'lid') { g.lineWidth = 6.5; g.beginPath(); g.moveTo(x - 18, y - 5 + s * 2); g.lineTo(x + 18, y - 5 - s * 2); g.stroke(); } } }
    const b = f.brow || 0; g.lineWidth = 6; for (const s of [-1, 1]) { const x = cx + s * ex, y = ey - 36 - b * 10; g.beginPath(); g.moveTo(x - s * 17, y + (b < 0 ? 10 * -b : -4 * b)); g.quadraticCurveTo(x, y - 6, x + s * 17, y); g.stroke(); }
    if (o.glasses) { g.lineWidth = 6; for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * ex, ey, 27, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(cx - ex + 27, ey); g.lineTo(cx + ex - 27, ey); g.stroke(); }
    const M = f.mouth || 'flat', my = cy + r * 0.42, mo = f.mo ?? 0.5; g.lineWidth = 6.5;
    if (o.stache) { const k = o.stache === 'big' ? 1.3 : 0.8; g.beginPath(); g.ellipse(cx - 22 * k, my - 18, 24 * k, 13 * k, 0.25, 0, 7); g.ellipse(cx + 22 * k, my - 18, 24 * k, 13 * k, -0.25, 0, 7); g.fill(); }
    if (M === 'flat') { g.beginPath(); g.moveTo(cx - 18, my); g.lineTo(cx + 18, my); g.stroke(); }
    else if (M === 'smile' || M === 'smirk') { g.beginPath(); g.moveTo(cx - 30, my - 6); g.quadraticCurveTo(cx, my + 16, cx + 32, my - (M === 'smirk' ? 14 : 6)); g.stroke(); }
    else if (M === 'frown') { g.beginPath(); g.moveTo(cx - 24, my + 8); g.quadraticCurveTo(cx, my - 8, cx + 24, my + 8); g.stroke(); }
    else if (M === 'o' || M === 'talk') { g.fillStyle = '#5a1e24'; g.beginPath(); g.ellipse(cx, my + 4, 12 + 6 * mo, 6 + 20 * mo, 0, 0, 7); g.fill(); g.stroke(); }
    else if (M === 'grin' || M === 'teeth') { const w = M === 'grin' ? 40 : 30, h2 = M === 'grin' ? 26 : 16; g.fillStyle = '#ffffff'; g.beginPath(); if (M === 'grin') { g.moveTo(cx - w, my - 8); g.quadraticCurveTo(cx, my - 2, cx + w, my - 8); g.quadraticCurveTo(cx + w * 0.7, my + h2, cx, my + h2); g.quadraticCurveTo(cx - w * 0.7, my + h2, cx - w, my - 8); } else g.roundRect(cx - w, my - 8, w * 2, h2, 6); g.fill(); g.stroke();
      g.lineWidth = 4; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(cx + k * w * 0.32, my - 6); g.lineTo(cx + k * w * 0.32, my + h2 - 4); g.stroke(); } }
    if (o.goatee) { g.fillStyle = INK; g.beginPath(); g.moveTo(cx - 13, my + 26); g.lineTo(cx + 13, my + 26); g.lineTo(cx, my + 72); g.closePath(); g.fill(); } }
  hat(g, cx, cy, r) { const o = this.o, H = o.hat; if (!H) return; const c = o.hatCol; g.strokeStyle = INK; g.lineWidth = 12; g.fillStyle = c;
    if (H === 'crown') { const y = cy - r * 0.72, w = r * 0.95; g.beginPath(); g.moveTo(cx - w, y); g.lineTo(cx - w, y - 30); for (let k = 0; k < 4; k++) { const x0 = cx - w + k * (2 * w / 4); g.lineTo(x0 + w / 4, y - 88); g.lineTo(x0 + w / 2, y - 30); } g.lineTo(cx + w, y); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = shade(c, 0.85); g.beginPath(); g.rect(cx - w, y - 30, 2 * w, 30); g.fill(); g.stroke(); g.fillStyle = c; for (let k = 0; k <= 4; k++) { g.beginPath(); g.arc(cx - w + k * (2 * w / 4) + (k ? 0 : 0), y - 112 + (k === 0 || k === 4 ? 999 : 0), 13, 0, 7); } for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(cx - w + w / 4 + k * (2 * w / 4), y - 94, 12, 0, 7); g.fill(); g.lineWidth = 7; g.stroke(); } return; }
    if (H === 'turban') { g.beginPath(); g.ellipse(cx + 6, cy - r * 0.6, r * 1.02, r * 0.62, -0.08, Math.PI * 0.98, Math.PI * 2.04); g.closePath(); g.fill(); g.stroke(); g.lineWidth = 6; g.strokeStyle = shade(c, 0.7); for (const k of [0.3, 0.6]) { g.beginPath(); g.ellipse(cx + 6, cy - r * 0.6, r * (1.02 - k * 0.3), r * (0.62 - k * 0.3), -0.3, Math.PI * 1.1, Math.PI * 1.85); g.stroke(); } return; }
    if (H === 'cap' || H === 'police' || H === 'flatcap') { g.beginPath(); g.moveTo(cx - r * 0.98, cy - r * 0.42); g.bezierCurveTo(cx - r * 1.0, cy - r * 1.32, cx + r * 1.0, cy - r * 1.32, cx + r * 0.98, cy - r * 0.42); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = shade(c, 0.8); g.beginPath(); if (H === 'cap') g.ellipse(cx - r * 0.7, cy - r * 0.42, r * 0.62, r * 0.16, 0.12, 0, 7); else g.ellipse(cx, cy - r * 0.42, r * 1.06, r * 0.17, 0, 0, Math.PI); g.fill(); g.stroke();
      if (H === 'police') { g.fillStyle = '#e8c050'; g.fillRect(cx - r * 0.9, cy - r * 0.62, r * 1.8, 14); g.beginPath(); g.arc(cx, cy - r * 0.86, 22, 0, 7); g.fill(); g.lineWidth = 6; g.stroke(); } return; }
    if (H === 'brim' || H === 'bowler') { const y = cy - r * 0.55; g.beginPath(); g.ellipse(cx, y, r * (H === 'brim' ? 1.45 : 1.15), r * 0.16, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(cx - r * 0.72, y); g.bezierCurveTo(cx - r * 0.78, y - r * 0.85, cx + r * 0.78, y - r * 0.85, cx + r * 0.72, y); g.closePath(); g.fill(); g.stroke();
      if (o.band) { g.fillStyle = o.band; g.beginPath(); g.rect(cx - r * 0.74, y - 34, r * 1.48, 30); g.fill(); g.lineWidth = 7; g.stroke(); } return; }
    if (H === 'hardhat' || H === 'helmet') { const y = cy - r * 0.45; if (o.plume) { g.fillStyle = o.plume; g.beginPath(); g.moveTo(cx - 8, y - r * 0.78); g.bezierCurveTo(cx - 70, y - r * 1.5, cx + 40, y - r * 1.9, cx + 70, y - r * 1.45); g.bezierCurveTo(cx + 40, y - r * 1.35, cx + 20, y - r * 1.0, cx + 14, y - r * 0.78); g.closePath(); g.fill(); g.lineWidth = 8; g.stroke(); g.lineWidth = 12; g.fillStyle = c; } g.beginPath(); g.moveTo(cx - r * 1.0, y); g.bezierCurveTo(cx - r * 1.02, y - r * 1.05, cx + r * 1.02, y - r * 1.05, cx + r * 1.0, y); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.ellipse(cx, y, r * 1.18, r * 0.12, 0, 0, 7); g.fill(); g.stroke();
      if (o.nasal && !this.back) { g.fillStyle = c; g.beginPath(); g.roundRect(cx - 11, y - 4, 22, r * 0.62, 8); g.fill(); g.lineWidth = 7; g.stroke(); }
      if (H === 'hardhat') { g.lineWidth = 7; g.beginPath(); g.moveTo(cx - 30, y - r * 0.78); g.lineTo(cx - 34, y); g.moveTo(cx + 30, y - r * 0.78); g.lineTo(cx + 34, y); g.stroke(); g.fillStyle = '#3a3440'; g.beginPath(); g.arc(cx + 2, y - r * 0.38, 26, 0, 7); g.fill(); g.fillStyle = '#f0e8d0'; g.beginPath(); g.arc(cx + 2, y - r * 0.38, 12, 0, 7); g.fill(); } return; }
    if (H === 'headband') { const y = cy - r * 0.5; g.fillStyle = c; g.beginPath(); g.moveTo(cx - r * 0.86, y - 20); g.quadraticCurveTo(cx, y - 46, cx + r * 0.88, y - 22); g.lineTo(cx + r * 0.92, y + 18); g.quadraticCurveTo(cx, y - 8, cx - r * 0.9, y + 18); g.closePath(); g.fill(); g.lineWidth = 7; g.stroke();
      g.beginPath(); g.moveTo(cx - r * 0.9, y); g.lineTo(cx - r * 1.35, y - 40); g.lineTo(cx - r * 1.25, y + 10); g.closePath(); g.fill(); g.stroke(); return; } }
}
