// snake.js : hand-drawn cartoon COBRA cards (same ink + flat colour look as the Flat2D people).
//   const s = new Cobra({ scene, col: '#6f9a3a' }); s.place(x, y, z); s.update({ rise: 1, hood: 1, sway: 0.3, eyes: 'round' }, camPos);
//   modes: coiled + raised (rise 0..1, hood 0..1), slither (low wave), hang (dead, held by the tail), egg (0 whole .. 1 hatched)
//   crowds: makeSnakeCrowd(scene) -> pre-drawn frames on InstancedMeshes (raised + slithering), set each frame with .draw(list, camPos, t)
import * as THREE from 'three';
const INK = '#2a1810';
const R = (d) => (d * Math.PI) / 180;
export const SNAKE_COLS = [['#6f9a3a', '#f2e6b8', '#4f7a26'], ['#b8923a', '#f6ecc8', '#8a6a22'], ['#4a7a6a', '#e6f0d8', '#2f5a4a'], ['#8a5a2e', '#f2dcb0', '#62401e']];

function strokeBody(g, path, w, col, hi) { g.lineCap = 'round'; g.lineJoin = 'round'; path(); g.strokeStyle = INK; g.lineWidth = w + 12; g.stroke(); path(); g.strokeStyle = col; g.lineWidth = w; g.stroke();
  if (hi) { g.save(); g.translate(-w * 0.18, -w * 0.18); path(); g.strokeStyle = hi; g.lineWidth = w * 0.22; g.globalAlpha = 0.55; g.stroke(); g.restore(); } }

export function drawCobra(g, p, t = 0) {
  const W = 512, H = 640; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  const [col, belly, dark] = p.cols || SNAKE_COLS[0], hi = 'rgba(255,255,240,0.9)';
  const look = p.look || [0, 0], eyes = p.eyes || 'round', tg = p.tongue ?? (Math.sin(t * 9 + (p.seed || 0)) > 0.55 ? 1 : 0);
  if (p.flip) { g.translate(W, 0); g.scale(-1, 1); }
  // ---------- DEAD, held by the tail: hangs straight down, X eyes, tongue out ----------
  if (p.hang) { const sw = p.sway || 0; const path = () => { g.beginPath(); g.moveTo(256, 30); g.bezierCurveTo(256 + 40 * sw + 30, 200, 256 - 40 * sw - 30, 380, 256 + 10 * sw, 500); };
    strokeBody(g, path, 40, col, hi); head(g, 256 + 10 * sw, 548, 1, 180, { ...p, eyes: 'x', mouth: 'o', tongue: 1 }, belly, dark, t); return; }
  // ---------- SLITHER: a low wave along the ground, head a little up, moving to the right ----------
  if (p.slither !== undefined) { const ph = p.slither; const path = () => { g.beginPath(); for (let i = 0; i <= 40; i++) { const x = 40 + i * 9, y = 600 - Math.sin(i * 0.38 - ph) * 22 * Math.min(1, i / 8); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.quadraticCurveTo(410, 600, 430, 560); };
    strokeBody(g, path, 34, col, hi); head(g, 440, 530, 0.85, 10, p, belly, dark, t); return; }
  // ---------- EGG: whole, cracking, then the baby pops out ----------
  if (p.egg !== undefined && p.egg < 0.55) { const k = p.egg / 0.55; g.save(); g.translate(256, 470); g.rotate(R(Math.sin(t * 30) * 8 * k)); g.fillStyle = '#f8f2e2'; g.strokeStyle = INK; g.lineWidth = 10;
    g.beginPath(); g.ellipse(0, 0, 105, 135, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.fillStyle = 'rgba(200,180,140,0.35)'; for (const [x, y, r] of [[-40, -50, 12], [30, -10, 9], [-10, 50, 14], [50, 60, 8]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    if (k > 0.25) { g.lineWidth = 7; g.beginPath(); g.moveTo(-90, -10); const n = Math.floor(2 + k * 8); for (let i = 1; i <= n; i++) g.lineTo(-90 + i * 22, -10 + (i % 2 ? -18 : 14)); g.stroke(); } g.restore(); return; }
  // ---------- COILED + RAISED cobra ----------
  const baby = p.egg !== undefined, sc = baby ? 0.7 : 1; g.save(); if (baby) { g.translate(256, 600); g.scale(sc, sc); g.translate(-256, -600); }
  const rise = p.rise ?? 1, hood = p.hood ?? 1, sw = p.sway || 0, lean = p.lean || 0;
  // coil on the ground
  const coil = () => { g.beginPath(); g.ellipse(256, 586, 150, 36, 0, R(200), R(200 + 340)); }, coil2 = () => { g.beginPath(); g.ellipse(250, 566, 112, 28, 0, R(10), R(330)); };
  strokeBody(g, coil, 40, dark, null); strokeBody(g, coil2, 38, col, hi);
  { g.lineCap = 'round'; g.beginPath(); g.moveTo(106, 590); g.quadraticCurveTo(70, 600, 64, 570); g.strokeStyle = INK; g.lineWidth = 26; g.stroke(); g.strokeStyle = dark; g.lineWidth = 16; g.stroke(); }   // tail tip
  const hx = 256 + sw * 70 + lean * 40, hy = 590 - (130 + 330 * rise);
  const neck = () => { g.beginPath(); g.moveTo(300, 560); g.bezierCurveTo(340, 470, 256 + sw * 90 + 40, hy + 210, hx, hy + 40); };
  strokeBody(g, neck, 40, col, hi);
  // the hood: two lobes behind the head, front panel with belly scales
  if (hood > 0.05) { const hw = 26 + 70 * hood, hh = 70 + 80 * hood, cy = hy + 70; g.save(); g.translate(hx, cy); g.rotate(R(sw * 10));
    g.beginPath(); g.moveTo(0, -hh * 0.75); g.bezierCurveTo(hw * 1.15, -hh * 0.7, hw * 1.05, hh * 0.35, 0, hh * 0.75); g.bezierCurveTo(-hw * 1.05, hh * 0.35, -hw * 1.15, -hh * 0.7, 0, -hh * 0.75); g.closePath();
    g.fillStyle = col; g.fill(); g.strokeStyle = INK; g.lineWidth = 10; g.stroke();
    g.fillStyle = dark; g.globalAlpha = 0.45; g.beginPath(); g.ellipse(-hw * 0.55, 0, hw * 0.28, hh * 0.45, 0, 0, 7); g.ellipse(hw * 0.55, 0, hw * 0.28, hh * 0.45, 0, 0, 7); g.fill(); g.globalAlpha = 1;
    g.fillStyle = belly; g.beginPath(); g.ellipse(0, hh * 0.05, hw * 0.34, hh * 0.62, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(80,60,30,0.45)'; g.lineWidth = 3;
    for (let k = -4; k <= 4; k++) { const y = k * hh * 0.12; const w2 = hw * 0.3 * Math.sqrt(Math.max(0, 1 - (y / (hh * 0.62)) ** 2)); g.beginPath(); g.moveTo(-w2, y); g.lineTo(w2, y); g.stroke(); } g.restore(); }
  head(g, hx, hy, 1, sw * 8, p, belly, dark, t, tg);
  if (p.lid) { g.fillStyle = '#9aa0aa'; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.ellipse(hx, hy - 52, 70, 18, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.ellipse(hx, hy - 68, 16, 12, 0, 0, 7); g.fill(); g.stroke(); }
  g.restore();
  if (baby && p.egg < 1) { const k = (p.egg - 0.55) / 0.45; g.fillStyle = '#f8f2e2'; g.strokeStyle = INK; g.lineWidth = 9;   // shell bottom half + the top flying off
    g.beginPath(); g.moveTo(170, 520); g.lineTo(200, 500); g.lineTo(226, 524); g.lineTo(256, 498); g.lineTo(286, 524); g.lineTo(312, 500); g.lineTo(342, 520); g.bezierCurveTo(350, 600, 162, 600, 170, 520); g.fill(); g.stroke();
    g.save(); g.translate(256 + k * 120, 380 - k * 260); g.rotate(R(k * 160)); g.beginPath(); g.moveTo(-86, 40); g.lineTo(-56, 20); g.lineTo(-30, 44); g.lineTo(0, 18); g.lineTo(30, 44); g.lineTo(56, 20); g.lineTo(86, 40); g.bezierCurveTo(90, -80, -90, -80, -86, 40); g.fill(); g.stroke(); g.restore(); }
}
function head(g, x, y, s, rot, p, belly, dark, t, tgIn) {
  const look = p.look || [0, 0], eyes = p.eyes || 'round', [col] = p.cols || ['#6f9a3a'];
  g.save(); g.translate(x, y); g.rotate(R(rot)); g.scale(s, s);
  g.fillStyle = col; g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.ellipse(0, 0, 58, 46, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = 'rgba(255,255,240,0.35)'; g.beginPath(); g.ellipse(-16, -20, 26, 12, -0.3, 0, 7); g.fill();
  g.fillStyle = INK; for (const sx of [-1, 1]) { g.beginPath(); g.arc(sx * 12, 22, 3.5, 0, 7); g.fill(); }   // nostrils
  for (const sx of [-1, 1]) { const ex = sx * 24, ey = -10;
    if (eyes === 'x') { g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(ex - 10, ey - 10); g.lineTo(ex + 10, ey + 10); g.moveTo(ex + 10, ey - 10); g.lineTo(ex - 10, ey + 10); g.stroke(); continue; }
    if (eyes === 'happy') { g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.arc(ex, ey + 6, 12, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); continue; }
    const r = eyes === 'big' ? 21 : 17; g.fillStyle = '#ffffff'; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.arc(ex, ey, r, 0, 7); g.fill(); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(ex + look[0] * 6, ey + look[1] * 6, eyes === 'tiny' ? 4 : 8, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + look[0] * 6 - 3, ey + look[1] * 6 - 3, 2.5, 0, 7); g.fill();
    if (eyes === 'sleepy' || eyes === 'sly') { g.fillStyle = col; g.beginPath(); g.rect(ex - r - 2, ey - r - 2, 2 * r + 4, r * (eyes === 'sly' ? 1.0 : 1.2)); g.fill(); g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(ex - r, ey - r * (eyes === 'sly' ? 0.0 : -0.2)); g.lineTo(ex + r, ey - r * (eyes === 'sly' ? 0.0 : -0.2)); g.stroke(); }
    if (eyes === 'angry') { g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.moveTo(ex - sx * 18, ey - 26); g.lineTo(ex + sx * 14, ey - 16); g.stroke(); } }
  if (p.glasses) { g.strokeStyle = INK; g.lineWidth = 6; for (const sx of [-1, 1]) { g.beginPath(); g.arc(sx * 24, -10, 22, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(-3, -12); g.lineTo(3, -12); g.stroke(); }
  // mouth + forked tongue
  const m = p.mouth || 'smile'; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath();
  if (m === 'o') { g.fillStyle = '#5a1a14'; g.ellipse(0, 30, 9, 8, 0, 0, 7); g.fill(); g.stroke(); }
  else if (m === 'grin') { g.moveTo(-30, 24); g.quadraticCurveTo(0, 46, 30, 24); g.stroke(); }
  else { g.moveTo(-22, 28); g.quadraticCurveTo(0, 38, 22, 28); g.stroke(); }
  if ((tgIn ?? p.tongue) > 0.5) { g.strokeStyle = '#d8302a'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 34); g.lineTo(0, 62); g.lineTo(-8, 72); g.moveTo(0, 62); g.lineTo(8, 72); g.stroke(); }
  g.restore();
}

// ---------- one hero cobra (redrawn every frame) ----------
export class Cobra {
  constructor(o = {}) { this.o = { size: 1.1, ...o }; this.cv = document.createElement('canvas'); this.cv.width = 512; this.cv.height = 640; this.g = this.cv.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const w = this.o.size, h = this.o.size * 1.25; this.geo = new THREE.PlaneGeometry(w, h); this.geo.translate(0, h / 2, 0);
    this.mesh = new THREE.Mesh(this.geo, new THREE.MeshBasicMaterial({ map: this.tex, color: 0xeeeae4, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, toneMapped: false }));
    this.mesh.frustumCulled = false; this.o.scene.add(this.mesh); this.pos = new THREE.Vector3(); this.mesh.visible = false; }
  place(x, y, z) { this.pos.set(x, y, z); return this; }
  update(p, camPos, t = 0) { drawCobra(this.g, { cols: SNAKE_COLS[this.o.col || 0], seed: this.o.seed || 0, ...p }, t); this.tex.needsUpdate = true;
    this.mesh.position.copy(this.pos); if (p.hang) this.mesh.position.y -= this.o.size * 1.25 * (1 - 30 / 640);   // held by the tail: the card hangs below the hand
    this.mesh.rotation.set(0, Math.atan2(camPos.x - this.pos.x, camPos.z - this.pos.z), -(p.rz || 0) * Math.PI / 180); this.mesh.scale.setScalar(p.scale || 1); this.mesh.visible = !p.hide; }
  hide() { this.mesh.visible = false; }
}

// ---------- crowds: many cobras from a few pre-drawn frames (raised: 4 colours x 4 sway frames; slithering: 4 colours x 4 wave frames) ----------
export function makeSnakeCrowd(scene, N = 700) {
  const sets = [];
  const mk = (p) => { const c = document.createElement('canvas'); c.width = 512; c.height = 640; drawCobra(c.getContext('2d'), p, 0); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    const geo = new THREE.PlaneGeometry(1, 1.25).translate(0, 0.625, 0); const im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map: tx, color: 0xeeeae4, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, toneMapped: false }), N);
    im.frustumCulled = false; im.count = 0; scene.add(im); return im; };
  for (let c = 0; c < 4; c++) for (let f = 0; f < 4; f++) sets.push({ kind: 'up', c, f, im: mk({ cols: SNAKE_COLS[c], rise: 0.9, hood: 0.85, sway: [-0.55, -0.18, 0.18, 0.55][f], look: [[0.5, 0.3], [-0.4, 0.2], [0.2, 0.5], [-0.6, -0.1]][(c + f) % 4], tongue: f % 2, eyes: c === 3 ? 'sly' : 'round', mouth: f === 2 ? 'grin' : 'smile', seed: c * 4 + f }) });
  for (let c = 0; c < 4; c++) for (let f = 0; f < 4; f++) sets.push({ kind: 'sl', c, f, im: mk({ cols: SNAKE_COLS[c], slither: f * Math.PI / 2, look: [0.6, 0], tongue: f % 2, eyes: 'round', mouth: 'smile', seed: 40 + c * 4 + f }) });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), S = new THREE.Vector3();
  return {
    // list: [{ x, y, z, s (size), kind: 'up'|'sl', c (colour 0-3), ph (phase), dir (world x/z of motion for slitherers) }]
    draw(list, camPos, t) { for (const st of sets) st.im.count = 0;
      for (const o of list) { const f = Math.floor((t * (o.kind === 'sl' ? 8 : 2.2) + (o.ph || 0) * 4)) & 3; const st = sets[(o.kind === 'sl' ? 16 : 0) + (o.c & 3) * 4 + f]; if (st.im.count >= N) continue;
        const yaw = Math.atan2(camPos.x - o.x, camPos.z - o.z); let flip = 1;
        if (o.kind === 'sl' && o.dir) { const rx = Math.cos(yaw), rz = -Math.sin(yaw); flip = o.dir[0] * rx + o.dir[1] * rz < 0 ? -1 : 1; }
        E.set(0, yaw, 0); Q.setFromEuler(E); P.set(o.x, o.y, o.z); S.set((o.s || 1) * flip, o.s || 1, 1); M.compose(P, Q, S); st.im.setMatrixAt(st.im.count++, M); }
      for (const st of sets) st.im.instanceMatrix.needsUpdate = true; },
    clear() { for (const st of sets) st.im.count = 0; } };
}
