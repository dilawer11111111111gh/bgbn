// THE SCARECROW FLEET — world: a fantasy river kingdom on the golf-v6 PBR engine.
// River along x (water y = 0). Our dock + town on the south bank (z > 12). The enemy fortress on a cliff on the north bank (z < -34).
// The palace courtyard sits inland at z = 140 (its own set). Boats: wooden hulls with straw bales; scarecrows/rowers are Flat2D cards.
import * as THREE from 'three';
import { scene, V, pbr, std, mesh, place, water, rng } from '../../web/realkit.js';
import { Batch, house, forest, texMat, plain } from '../../web/world3d.js';
import { hullGeo } from '../../iron/web/world.js';
export const PAL = V(0, 0.6, 140);   // palace courtyard centre
export const FORT_Z = -38, FORT_Y = 9;   // fortress wall line and wall-top height

export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
export function banner(text, w, h, bg = '#f4ead8', fg = '#c8342a', sub = null, edge = '#3a2418') {
  const tx = canvasTex(1024, Math.round(1024 * h / w), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = edge; g.lineWidth = H * 0.08; g.strokeRect(H * 0.04, H * 0.04, W - H * 0.08, H - H * 0.08);
    let fs = H * (sub ? 0.46 : 0.62); g.font = `bold ${fs}px "DejaVu Serif", serif`; while (g.measureText(text).width > W * 0.9 && fs > 10) { fs -= 4; g.font = `bold ${fs}px "DejaVu Serif", serif`; }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg; g.fillText(text, W / 2, sub ? H * 0.4 : H / 2 + H * 0.02); if (sub) { g.font = `bold ${H * 0.2}px "DejaVu Sans", sans-serif`; g.fillText(sub, W / 2, H * 0.76); } });
  return mesh(new THREE.BoxGeometry(w, h, 0.08), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.75 }), 0, 0, 0, false); }
// flip-counter board: setValue(text) redraws the number panel
export function counterBoard(title, w = 2.6, h = 1.5, col = '#c8302a') {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d'); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const B = new THREE.Group(); B.add(mesh(new THREE.BoxGeometry(w, h, 0.12), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.7 }), 0, 0, 0)); B.add(mesh(new THREE.BoxGeometry(w + 0.16, h + 0.16, 0.08), pbr('wood_planks_dirt', [1, 1], { tint: '#7a4a22' }), 0, 0, -0.06));
  for (const s of [-1, 1]) B.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.6, 8), pbr('wood_planks_dirt', [0.3, 1], { tint: '#6a4a2a' }), s * (w / 2 - 0.2), -h / 2 - 1.1, -0.08));
  B.userData.set = (val) => { if (B.userData.v === val) return; B.userData.v = val; const W = c.width, H = c.height; g.fillStyle = '#f4ead0'; g.fillRect(0, 0, W, H); g.fillStyle = col; g.fillRect(0, 0, W, H * 0.34);
    g.fillStyle = '#ffffff'; g.font = `bold ${H * 0.2}px "DejaVu Serif", serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(title, W / 2, H * 0.18);
    const s = String(val), cw = Math.min(W * 0.9 / s.length, H * 0.5); for (let i = 0; i < s.length; i++) { const x = W / 2 + (i - (s.length - 1) / 2) * cw; if (s[i] !== ',' && s[i] !== ' ') { g.fillStyle = '#2a2420'; g.fillRect(x - cw * 0.44, H * 0.42, cw * 0.88, H * 0.5); } g.fillStyle = s[i] === ',' ? '#2a2420' : '#f6f0e0'; g.font = `bold ${H * 0.4}px "DejaVu Sans Mono", monospace`; g.fillText(s[i], x, H * 0.68); }
    g.strokeStyle = '#2a1810'; g.lineWidth = H * 0.05; g.strokeRect(0, 0, W, H); tx.needsUpdate = true; };
  B.userData.set('0'); return B; }

// a curved, upturned-eave roof (one ridge along x) — glazed tiles
function curvedRoof(w, d, h, col) { const geo = new THREE.BufferGeometry(), pos = [], uv = [], idx = [], NX = 24, NZ = 12;
  for (let i = 0; i <= NX; i++) for (let j = 0; j <= NZ; j++) { const u = i / NX, v = j / NZ, x = (u - 0.5) * w * (1 + 0.08 * Math.abs(v - 0.5) * 2), zz = (v - 0.5) * d, a = Math.abs(v - 0.5) * 2;
    const y = h * (1 - a) - h * 0.22 * a * (1 - a) + h * 0.3 * Math.max(0, (a - 0.78) / 0.22) ** 2 + 0.4 * h * Math.pow(Math.abs(u - 0.5) * 2, 3) * a; pos.push(x, y, zz); uv.push(u * w / 2, v * d / 2); }
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const a = i * (NZ + 1) + j, b = a + NZ + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = texMat('tiles', col, { r: 0.45, ns: 1.6 }); const mm = m.clone(); mm.side = THREE.DoubleSide; return mesh(geo, mm); }
function lantern(col = 0xff8a2a, s = 1) { const G = new THREE.Group(); G.add(mesh(new THREE.SphereGeometry(0.32 * s, 16, 12), std(col, { e: col, ei: 2.2, r: 0.6 }), 0, 0, 0, false)); G.children[0].scale.y = 1.25; G.add(mesh(new THREE.CylinderGeometry(0.16 * s, 0.16 * s, 0.08, 12), std(0x2a1810), 0, 0.42 * s, 0)); G.add(mesh(new THREE.CylinderGeometry(0.16 * s, 0.16 * s, 0.08, 12), std(0x2a1810), 0, -0.42 * s, 0)); G.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 6), std(0xf2c63a), 0, -0.62 * s, 0)); return G; }
function torch() { const G = new THREE.Group(); G.add(mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.0, 8), std(0x4a2a1a), 0, 0.5, 0)); G.add(mesh(new THREE.CylinderGeometry(0.12, 0.08, 0.2, 10), std(0x2a2a30, { m: 0.7 }), 0, 1.05, 0));
  const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: FLAME(), color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); fl.position.y = 1.45; fl.scale.set(0.55, 0.85, 1); G.add(fl); G.userData.flame = fl; return G; }
let _flame = null; function FLAME() { if (_flame) return _flame; _flame = canvasTex(64, 96, (g) => { const gr = g.createRadialGradient(32, 64, 2, 32, 56, 40); gr.addColorStop(0, 'rgba(255,250,200,1)'); gr.addColorStop(0.35, 'rgba(255,170,50,0.95)'); gr.addColorStop(1, 'rgba(255,60,0,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(8, 70); g.quadraticCurveTo(10, 20, 32, 2); g.quadraticCurveTo(54, 20, 56, 70); g.quadraticCurveTo(32, 100, 8, 70); g.fill(); }); return _flame; }
export function fogTex() { return canvasTex(512, 256, (g, W, H) => { const r = rng(7); for (let i = 0; i < 90; i++) { const x = r() * W, y = H * (0.3 + r() * 0.5), rr = 40 + r() * 90; const gr = g.createRadialGradient(x, y, 2, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); } }); }

// a war boat: wooden hull, red rail band, straw bales + a straw canopy, a drum at the bow
export function warBoat() { const G = new THREE.Group(); const wood = pbr('wood_planks_dirt', [3, 1], { tint: '#a87040', ns: 1.3 }); wood.side = THREE.DoubleSide;
  const hull = mesh(hullGeo(5.4, 2.2, 1.0), wood); hull.rotation.y = Math.PI / 2; G.add(hull); const band = mesh(hullGeo(5.41, 2.21, 0.28), std(0xb8282a, { r: 0.5, side: THREE.DoubleSide })); band.rotation.y = Math.PI / 2; G.add(band);
  const straw = new THREE.MeshStandardMaterial({ map: STRAW(), roughness: 1 });
  for (const [x, z] of [[-1.7, -0.45], [-1.7, 0.45], [1.6, 0], [0.2, -0.6], [0.2, 0.6]]) { const b = mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.7, 14), straw, x, -0.15, z); b.rotation.x = Math.PI / 2; G.add(b); }
  G.add(mesh(new THREE.BoxGeometry(5.2, 0.08, 0.5), pbr('wood_planks_dirt', [2, 0.3], { tint: '#c8945a' }), 0, -0.25, 0)); G.userData.straw = straw; return G; }
let _straw = null; export function STRAW() { if (_straw) return _straw; _straw = canvasTex(256, 256, (g) => { g.fillStyle = '#e2b848'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 1400; i++) { g.strokeStyle = ['#f6dc7a', '#c89a2a', '#fff0a0', '#b8862a'][i % 4]; g.lineWidth = 2; const x = (i * 97) % 256, y = (i * 53) % 256, a = 1.2 + (i % 5) * 0.12; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 22, y + Math.sin(a) * 22); g.stroke(); } }); _straw.wrapS = _straw.wrapT = THREE.RepeatWrapping; return _straw; }

export function buildWorld() {
  const W = {}; const B = new Batch(); const r = rng(9);
  // ---------- river + banks ----------
  W.water = water(700, 700, { color: 0x1e7aa0, opacity: 0.9 }); W.water.material.normalMap.repeat.set(40, 40); W.water.material.normalScale.set(0.4, 0.4); scene.add(W.water);
  const bed = mesh(new THREE.PlaneGeometry(700, 700), std(0x1a4a5a, { r: 1 }), 0, -6, 0, false); bed.rotation.x = -Math.PI / 2; scene.add(bed);
  const grass = pbr('aerial_grass_rock', [40, 20], { tint: '#8ad060' });
  const south = mesh(new THREE.BoxGeometry(400, 3, 220), grass, 0, -0.9, 12 + 110); scene.add(south);
  const shore = mesh(new THREE.BoxGeometry(400, 2.2, 3), pbr('rock_face', [80, 1], { tint: '#b8a890' }), 0, -0.6, 12.5); scene.add(shore);
  for (let i = 0; i < 40; i++) place(i % 2 ? 'boulder_01' : 'rock_moss_set_01', -60 + i * 3 + r() * 2, -0.4, 12 + r() * 1.2, 0.8 + r() * 1.2, r() * 6);
  // reeds along the south bank
  { const reedM = std(0x5a8a3a, { r: 0.8, side: THREE.DoubleSide }); for (let i = 0; i < 160; i++) { const x = -50 + r() * 100, z = 10.5 + r() * 2; if (Math.abs(x) < 4) continue; const h = 0.8 + r() * 1.0; const rd = mesh(new THREE.ConeGeometry(0.04, h, 4), reedM, x, h / 2 - 0.1, z, false); rd.rotation.z = (r() - 0.5) * 0.3; scene.add(rd); } }
  // ---------- our dock (x = 0) ----------
  { const deck = pbr('wood_planks_dirt', [1.5, 8], { tint: '#c8945a' }), post = pbr('wood_planks_dirt', [0.3, 1.5], { tint: '#6a4a2a' });
    scene.add(mesh(new THREE.BoxGeometry(3.4, 0.25, 16), deck, 0, 1.0, 6)); for (let z = -1.5; z <= 13; z += 2.4) for (const s of [-1.6, 1.6]) scene.add(mesh(new THREE.CylinderGeometry(0.15, 0.18, 3.4, 10), post, s, -0.6, z));
    scene.add(mesh(new THREE.BoxGeometry(12, 0.25, 4), deck, 0, 1.0, 14.5));
    for (const z of [-1.2, 4, 9]) { const L = lantern(0xffa040, 0.6); L.position.set(1.75, 2.6, z); scene.add(L); scene.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.0, 6), post, 1.75, 1.95, z)); }
    W.daySign = counterBoard('DAYS LEFT', 1.8, 1.05, '#c8302a'); W.daySign.position.set(-1.3, 3.0, 9.5); W.daySign.rotation.y = 0.5; scene.add(W.daySign); }
  // ---------- south bank town: houses with curved roofs, lanterns ----------
  const walls = ['#f4e6cc', '#f2c45a', '#e8865a', '#f4e6cc', '#c8a0e8', '#9ad0e8'], roofs = ['#2a8a5a', '#c8302a', '#2a5ab8', '#2a8a5a'];
  for (let i = 0; i < 12; i++) { const x = -44 + i * 8, z = 24 + (i % 2) * 2.5; if (Math.abs(x) < 6) continue; house(B, x, z, Math.PI, { w: 6.4, d: 5.5, h: 3.8 + (i % 3) * 0.8, wall: walls[i % 6], roof: roofs[i % 4], kind: ['plaster', 'siding'][i % 2], shutter: '#c8302a', seed: 30 + i }); }
  forest(Array.from({ length: 50 }, (_, i) => [-80 + (i % 25) * 6.4 + r() * 3, 40 + Math.floor(i / 25) * 10 + r() * 4, 1.3 + r() * 0.8, i % 4, i, 0]));
  // ---------- the enemy fortress on the north cliff ----------
  { const cliff = pbr('rock_face', [30, 3], { tint: '#8a8070', ns: 1.8 }), stone = pbr('red_sandstone_wall', [12, 2], { tint: '#9a8a80', ns: 1.5 }), dark = std(0x2a2226, { r: 0.8 });
    scene.add(mesh(new THREE.BoxGeometry(220, 14, 60), cliff, 0, 0, FORT_Z - 30 - 2)); for (let i = 0; i < 30; i++) place('boulder_01', -70 + i * 4.8 + r() * 2, -0.3, FORT_Z + 0.5 + r() * 2.5, 1.6 + r() * 2.2, r() * 6);
    const wallH = FORT_Y - 7; W.wall = mesh(new THREE.BoxGeometry(90, wallH, 2.2), stone, 0, 7 + wallH / 2, FORT_Z - 1.1); scene.add(W.wall);
    { const mer = pbr('red_sandstone_wall', [0.6, 0.6], { tint: '#9a8a80', ns: 1.5 }); for (let x = -44; x <= 44; x += 1.6) scene.add(mesh(new THREE.BoxGeometry(0.9, 0.9, 2.2), mer, x, FORT_Y + 0.45, FORT_Z - 1.1)); scene.add(mesh(new THREE.BoxGeometry(90, 0.25, 2.4), std(0x4a3a34, { r: 0.9 }), 0, FORT_Y - 0.05, FORT_Z - 1.1)); }
    scene.add(mesh(new THREE.BoxGeometry(90, 0.3, 4), pbr('wood_planks_dirt', [20, 1], { tint: '#6a4a32' }), 0, FORT_Y - 0.15, FORT_Z - 3));
    W.towers = []; for (const x of [-44, -22, 0, 22, 44]) { const T = mesh(new THREE.BoxGeometry(5, 10, 5), stone, x, 7 + 5, FORT_Z - 2.5); scene.add(T); for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) scene.add(mesh(new THREE.BoxGeometry(0.8, 0.9, 0.8), stone, x + dx, 17.45, FORT_Z - 2.5 + dz));
      const roof = mesh(new THREE.ConeGeometry(4.2, 4, 4), std(0x6a1a20, { r: 0.6 }), x, 20.5, FORT_Z - 2.5); roof.rotation.y = Math.PI / 4; scene.add(roof); W.towers.push(T);
      const bn = mesh(new THREE.PlaneGeometry(1.8, 4.2), std(0xa81e28, { side: THREE.DoubleSide }), x, 13, FORT_Z + 0.02, false); scene.add(bn);
      for (const [dx, wy] of [[-1.7, 14.6], [1.7, 14.6], [-1.7, 10.4], [1.7, 10.4]]) { const wnd = mesh(new THREE.PlaneGeometry(0.55, 0.95), std(0xffb04a, { e: 0xff9a3a, ei: 2.2 }), x + dx, wy, FORT_Z + 0.03, false); scene.add(wnd); const arch = mesh(new THREE.CircleGeometry(0.275, 16, 0, Math.PI), std(0xffb04a, { e: 0xff9a3a, ei: 2.2 }), x + dx, wy + 0.475, FORT_Z + 0.03, false); scene.add(arch); } }
    scene.add(mesh(new THREE.BoxGeometry(6, 5, 0.6), dark, 0, 9.5, FORT_Z + 0.2));
    { const red = std(0xa81e28, { side: THREE.DoubleSide }), gold = std(0xf2c63a, { m: 0.6, r: 0.4 }), wood = pbr('wood_planks_dirt', [0.5, 1], { tint: '#5a3a22' }), iron = std(0x2a2a30, { m: 0.8, r: 0.4 });
      for (const x of [-33, -11, 11, 33]) { const bn = mesh(new THREE.PlaneGeometry(1.4, 2.8), red, x, 7.7, FORT_Z + 0.06, false); scene.add(bn); scene.add(mesh(new THREE.CircleGeometry(0.38, 20), gold, x, 8.3, FORT_Z + 0.08, false)); scene.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.7, 6), wood, x, 9.1, FORT_Z + 0.1, false).rotateZ(Math.PI / 2)); }
      const gx = -8; scene.add(mesh(new THREE.BoxGeometry(4.4, 4.6, 0.6), std(0x0e0a0c, { r: 1 }), gx, 1.8, FORT_Z - 1.75, false));
      for (let k = -4; k <= 4; k++) scene.add(mesh(new THREE.BoxGeometry(0.12, 4.4, 0.12), iron, gx + k * 0.48, 2.0, FORT_Z - 1.4)); for (let k = 0; k < 5; k++) scene.add(mesh(new THREE.BoxGeometry(4.2, 0.12, 0.12), iron, gx, 0.2 + k * 0.9, FORT_Z - 1.38));
      scene.add(mesh(new THREE.BoxGeometry(5.2, 0.6, 0.9), pbr('red_sandstone_wall', [2, 0.3], { tint: '#9a8a80' }), gx, 4.3, FORT_Z - 1.2));
      W.gateTorches = [-1, 1].map((sd) => { const T = torch(); T.position.set(gx + sd * 2.9, 1.2, FORT_Z - 1.0); scene.add(T); return T; });
      for (const x of [-44, -22, 0, 22, 44]) { scene.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 3, 6), iron, x, 23.7, FORT_Z - 2.5)); const fl = mesh(new THREE.PlaneGeometry(1.8, 1.0), red, x + 0.9, 24.6, FORT_Z - 2.5, false); scene.add(fl); W.flags = (W.flags || []).concat(fl); }
      for (const x of [-37, -26, -15, 6.5, 15, 27, 38]) { place('wooden_crate_01', x, FORT_Y, FORT_Z - 3.4, 1.0, x); scene.add(mesh(new THREE.CylinderGeometry(0.4, 0.36, 0.95, 14), pbr('wood_planks_dirt', [1, 1], { tint: '#8a5a32' }), x + 1.3, FORT_Y + 0.48, FORT_Z - 3.2)); } }
    W.torches = []; for (let x = -42; x <= 42; x += 6) { const T = torch(); T.position.set(x + 3, FORT_Y, FORT_Z + 0.2); scene.add(T); W.torches.push(T); }
    W.fortLights = [-30, -10, 10, 30].map((x) => { const L = new THREE.PointLight(0xff8a3a, 0, 28, 1.6); L.position.set(x, FORT_Y + 2, FORT_Z + 2); scene.add(L); return L; }); }
  // ---------- the palace courtyard (z = 140) ----------
  { const C = new THREE.Group(); C.position.copy(PAL); scene.add(C); W.palace = C; const lac = std(0x8a1018, { r: 0.35, m: 0.1 }), gold = std(0xf2c63a, { r: 0.3, m: 0.8 }), stone = texMat('cobble', '#d8c8b0', { r: 0.9, ns: 1.2 });
    const floor = mesh(new THREE.BoxGeometry(40, 0.4, 40), stone, 0, 0.0, 0); C.add(floor); const carpet = mesh(new THREE.BoxGeometry(3.2, 0.05, 22), std(0x7a1020, { r: 0.9 }), 0, 0.23, 2); C.add(carpet);
    for (let k = 0; k < 3; k++) C.add(mesh(new THREE.BoxGeometry(9 - k * 1.6, 0.4, 5 - k * 0.9), texMat('plaster', '#f4ead8'), 0, 0.4 + k * 0.4, -8 + k * 0.3));
    const th = new THREE.Group(); th.position.set(0, 1.6, -8.6); C.add(th); W.throne = th; th.add(mesh(new THREE.BoxGeometry(2.6, 0.6, 1.6), lac, 0, 0.3, 0)); th.add(mesh(new THREE.BoxGeometry(2.8, 2.8, 0.3), lac, 0, 1.6, -0.75)); th.add(mesh(new THREE.BoxGeometry(2.9, 0.2, 0.36), gold, 0, 3.05, -0.75));
    for (const s of [-1, 1]) th.add(mesh(new THREE.BoxGeometry(0.3, 1.0, 1.4), lac, s * 1.35, 0.8, 0)); th.add(mesh(new THREE.SphereGeometry(0.25, 12, 10), gold, 0, 3.3, -0.75));
    for (const x of [-7, -3.5, 3.5, 7]) for (const z of [-11, -4, 3, 10]) { if (Math.abs(x) < 4 && z > -5) continue; C.add(mesh(new THREE.CylinderGeometry(0.42, 0.48, 7, 18), lac, x, 3.7, z)); C.add(mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.35, 18), gold, x, 7.1, z)); }
    const hall = curvedRoof(20, 11, 3.2, '#2a8a5a'); hall.position.set(0, 7.3, -7.5); C.add(hall); C.add(mesh(new THREE.BoxGeometry(18, 0.6, 9), lac, 0, 7.3, -7.5));
    C.add(mesh(new THREE.BoxGeometry(18, 7, 0.6), texMat('plaster', '#f4e6cc'), 0, 3.7, -12.4));
    for (const s of [-1, 1]) { const g2 = curvedRoof(10, 7, 2.2, '#2a8a5a'); g2.position.set(s * 13, 6.5, 4); g2.rotation.y = Math.PI / 2; C.add(g2); C.add(mesh(new THREE.BoxGeometry(6.5, 6.2, 14), texMat('plaster', '#f4e6cc'), s * 13.5, 3.3, 4)); }
    W.palLanterns = []; for (const x of [-5.2, 5.2]) for (const z of [-2, 4, 10]) { const L = lantern(0xff5a2a, 0.75); L.position.set(x, 5.4, z); C.add(L); W.palLanterns.push(L); }
    for (const s of [-1, 1]) { const bn = mesh(new THREE.PlaneGeometry(1.6, 5), new THREE.MeshStandardMaterial({ map: canvasTex(128, 400, (g, w, h) => { g.fillStyle = '#c8202a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2c63a'; g.beginPath(); g.arc(w / 2, h * 0.4, 36, 0, 7); g.fill(); g.fillStyle = '#c8202a'; g.beginPath(); g.arc(w / 2 + 10, h * 0.38, 28, 0, 7); g.fill(); g.fillStyle = '#f2c63a'; g.fillRect(0, h - 22, w, 22); }), side: THREE.DoubleSide, roughness: 0.8 }), s * 4.5, 3.6, -11.9, false); C.add(bn); }
    W.decree = new THREE.Group(); { const sc = banner('100,000 ARROWS', 2.4, 1.0, '#f4e6c8', '#a8201a', 'IN 3 DAYS', '#6a4a22'); W.decree.add(sc); for (const y of [-0.55, 0.55]) W.decree.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.7, 12), std(0x8a5a2a), 0, y, 0.04).rotateZ(Math.PI / 2)); } C.add(W.decree);
    forest(Array.from({ length: 16 }, (_, i) => [PAL.x - 24 + (i % 8) * 6.5, PAL.z - 22 - Math.floor(i / 8) * 7, 1.6 + (i % 3) * 0.3, i % 4, 200 + i, 0])); }
  // ---------- the fleet: 20 war boats ----------
  W.boats = Array.from({ length: 20 }, (_, i) => { const b = warBoat(); scene.add(b); return b; });
  W.boatHome = W.boats.map((b, i) => V(-20 + (i % 10) * 4.4 + (Math.floor(i / 10) ? 2.2 : 0), 0.35, 4 + Math.floor(i / 10) * 5));
  // ---------- a small fishing spot on the dock end, the hammock/stool ----------
  W.stool = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.45, 12), pbr('wood_planks_dirt', [0.5, 0.5], { tint: '#8a5a32' }), 0.4, 1.35, -1.3); scene.add(W.stool);
  W.fogLayers = []; const ft = fogTex(); for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(70, 9), new THREE.MeshBasicMaterial({ map: ft, color: 0x9fb2bf, transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide })); m.position.set((r() - 0.5) * 30, 1.2 + r() * 2.5, 14 - i * 2.2); m.renderOrder = 5; m.userData.ph = r() * 6; scene.add(m); W.fogLayers.push(m); }
  B.flush(scene); return W;
}
