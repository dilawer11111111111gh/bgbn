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
  const hull = mesh(hullGeo(5.4, 2.2, 1.0), wood); hull.rotation.y = Math.PI / 2; G.add(hull); const band = mesh(hullGeo(5.41, 2.21, 0.28), std(0x1e5a5a, { r: 0.5, side: THREE.DoubleSide })); band.rotation.y = Math.PI / 2; G.add(band);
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
    W.towers = []; const towerStone = pbr('red_sandstone_wall', [1.6, 3.2], { tint: '#9a8a80', ns: 1.5 }); for (const x of [-44, -22, 0, 22, 44]) { const T = mesh(new THREE.BoxGeometry(5, 10, 5), towerStone, x, 7 + 5, FORT_Z - 2.5); scene.add(T); for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) scene.add(mesh(new THREE.BoxGeometry(0.8, 0.9, 0.8), stone, x + dx, 17.45, FORT_Z - 2.5 + dz));
      const roof = mesh(new THREE.ConeGeometry(4.2, 4, 4), std(0x24443a, { r: 0.6 }), x, 20.5, FORT_Z - 2.5); roof.rotation.y = Math.PI / 4; scene.add(roof); W.towers.push(T);
      const bn = mesh(new THREE.PlaneGeometry(1.8, 4.2), std(0x8a1a0a, { side: THREE.DoubleSide }), x, 13, FORT_Z + 0.02, false); scene.add(bn);
      for (const [dx, wy] of [[-1.7, 14.6], [1.7, 14.6], [-1.7, 10.4], [1.7, 10.4]]) { const wnd = mesh(new THREE.PlaneGeometry(0.55, 0.95), std(0xffb04a, { e: 0xff9a3a, ei: 2.2 }), x + dx, wy, FORT_Z + 0.03, false); scene.add(wnd); const arch = mesh(new THREE.CircleGeometry(0.275, 16, 0, Math.PI), std(0xffb04a, { e: 0xff9a3a, ei: 2.2 }), x + dx, wy + 0.475, FORT_Z + 0.03, false); scene.add(arch); } }
    scene.add(mesh(new THREE.BoxGeometry(6, 5, 0.6), pbr('wood_planks_dirt', [2, 1.6], { tint: '#4a3020' }), 0, 9.5, FORT_Z + 0.2));
    { const red = std(0x8a1a0a, { side: THREE.DoubleSide }), gold = std(0xf2c63a, { m: 0.6, r: 0.4 }), wood = pbr('wood_planks_dirt', [0.5, 1], { tint: '#5a3a22' }), iron = std(0x2a2a30, { m: 0.8, r: 0.4 });
      for (const x of [-33, -11, 11, 33]) { const bn = mesh(new THREE.PlaneGeometry(1.4, 2.8), red, x, 7.7, FORT_Z + 0.06, false); scene.add(bn); scene.add(mesh(new THREE.CircleGeometry(0.38, 20), gold, x, 8.3, FORT_Z + 0.08, false)); scene.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.7, 6), wood, x, 9.1, FORT_Z + 0.1, false).rotateZ(Math.PI / 2)); }
      const gx = -8; scene.add(mesh(new THREE.BoxGeometry(4.4, 4.6, 0.6), std(0x0e0a0c, { r: 1 }), gx, 1.8, FORT_Z - 1.75, false));
      for (let k = -4; k <= 4; k++) scene.add(mesh(new THREE.BoxGeometry(0.12, 4.4, 0.12), iron, gx + k * 0.48, 2.0, FORT_Z - 1.4)); for (let k = 0; k < 5; k++) scene.add(mesh(new THREE.BoxGeometry(4.2, 0.12, 0.12), iron, gx, 0.2 + k * 0.9, FORT_Z - 1.38));
      scene.add(mesh(new THREE.BoxGeometry(5.2, 0.6, 0.9), pbr('red_sandstone_wall', [2, 0.3], { tint: '#9a8a80' }), gx, 4.3, FORT_Z - 1.2));
      W.gateTorches = [-1, 1].map((sd) => { const T = torch(); T.position.set(gx + sd * 2.9, 1.2, FORT_Z - 1.0); scene.add(T); return T; });
      for (const x of [-44, -22, 0, 22, 44]) { scene.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 3, 6), iron, x, 23.7, FORT_Z - 2.5)); const fl = mesh(new THREE.PlaneGeometry(1.8, 1.0), red, x + 0.9, 24.6, FORT_Z - 2.5, false); scene.add(fl); W.flags = (W.flags || []).concat(fl); }
      for (const x of [-37, -26, -15, 6.5, 15, 27, 38]) { place('wooden_crate_01', x, FORT_Y, FORT_Z - 3.4, 1.0, x); scene.add(mesh(new THREE.CylinderGeometry(0.4, 0.36, 0.95, 14), pbr('wood_planks_dirt', [1, 1], { tint: '#8a5a32' }), x + 1.3, FORT_Y + 0.48, FORT_Z - 3.2)); } }
    W.torches = []; for (let x = -42; x <= 42; x += 6) { const T = torch(); T.position.set(x + 3, FORT_Y, FORT_Z + 0.2); scene.add(T); W.torches.push(T); }
    W.fortLights = [-30, -10, 10, 30].map((x) => { const L = new THREE.PointLight(0xff8a3a, 0, 28, 1.6); L.position.set(x, FORT_Y + 2, FORT_Z + 2); scene.add(L); return L; }); }
  // ---------- THE DARBAR (throne hall, z = 140): polished stone floor, patterned carpet, marble dais with gold edges, carved throne with a
  //            sun roundel, a painted folding screen, red lacquer pillars with gold bands + bracket capitals, painted beams, coffered
  //            ceiling, lattice windows with light shafts, bronze incense burners, hanging lanterns ----------
  { const C = new THREE.Group(); C.position.copy(PAL); scene.add(C); W.palace = C;
    const lac = new THREE.MeshStandardMaterial({ color: 0x5a1406, roughness: 0.55, metalness: 0.05, envMapIntensity: 0.5 }), gold = std(0xf2c63a, { r: 0.28, m: 0.85 }), bronze = std(0x8a6a3a, { r: 0.35, m: 0.8 }), dark = std(0x2a1a14, { r: 0.6 });
    const marble = new THREE.MeshStandardMaterial({ map: canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#efe6d6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(150,130,110,${0.08 + (i % 5) * 0.03})`; g.lineWidth = 1 + (i % 3); g.beginPath(); let x = (i * 97) % w, y = (i * 61) % h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += 30 + (k * 13 % 40); y += ((i + k) % 2 ? 1 : -1) * 18; g.lineTo(x, y); } g.stroke(); } }), roughness: 0.3, metalness: 0.05 });
    const floorTex = canvasTex(1024, 1024, (g, w, h) => { const n = 8, c = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? '#d8c8a8' : '#b89870'; g.fillRect(i * c, j * c, c, c); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(i * c + 6, j * c + 6, c - 12, c - 12); }
      g.strokeStyle = '#c8a040'; g.lineWidth = 6; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * c, 0); g.lineTo(i * c, h); g.stroke(); g.beginPath(); g.moveTo(0, i * c); g.lineTo(w, i * c); g.stroke(); }
      g.fillStyle = '#c8a040'; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { g.save(); g.translate(i * c, j * c); g.rotate(Math.PI / 4); g.fillRect(-10, -10, 20, 20); g.restore(); } });
    floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(5, 5);
    const floor = mesh(new THREE.BoxGeometry(40, 0.4, 40), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.18, metalness: 0.08 }), 0, 0.0, 0); C.add(floor);
    const carpetTex = canvasTex(256, 1536, (g, w, h) => { g.fillStyle = '#5a0a12'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8a83a'; g.fillRect(0, 0, 22, h); g.fillRect(w - 22, 0, 22, h); g.fillStyle = '#1e3a6a'; g.fillRect(26, 0, 10, h); g.fillRect(w - 36, 0, 10, h);
      for (let y = 60; y < h; y += 150) { g.fillStyle = '#f2c63a'; g.beginPath(); g.moveTo(w / 2, y - 50); g.lineTo(w / 2 + 50, y); g.lineTo(w / 2, y + 50); g.lineTo(w / 2 - 50, y); g.closePath(); g.fill(); g.fillStyle = '#5a0a12'; g.beginPath(); g.arc(w / 2, y, 22, 0, 7); g.fill(); g.fillStyle = '#f2c63a'; g.beginPath(); g.arc(w / 2, y, 9, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 4000; i++) g.fillRect((i * 37) % w, (i * 91) % h, 2, 2); });
    C.add(mesh(new THREE.BoxGeometry(3.4, 0.05, 22), new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.95 }), 0, 0.23, 2, false));
    // dais: three marble tiers with gold nosings, gold-capped balustrades on the top tier
    for (let k = 0; k < 3; k++) { const w = 9 - k * 1.6, d = 5 - k * 0.9, y = 0.4 + k * 0.4, z = -8 + k * 0.3; C.add(mesh(new THREE.BoxGeometry(w, 0.4, d), marble, 0, y, z)); C.add(mesh(new THREE.BoxGeometry(w + 0.04, 0.07, 0.08), gold, 0, y + 0.18, z + d / 2)); }
    for (const sx of [-1, 1]) { for (let i = 0; i < 6; i++) { C.add(mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.62, 8), marble, sx * 2.6, 1.71 + 0.31, -9.7 + i * 0.5)); } C.add(mesh(new THREE.BoxGeometry(0.16, 0.1, 2.8), gold, sx * 2.6, 2.36, -8.45)); C.add(mesh(new THREE.SphereGeometry(0.13, 12, 10), gold, sx * 2.6, 2.46, -7.05)); }
    // carved throne: lacquer body, gold frame, sun roundel on the back, scrolled armrests, dragon-head finials, cushion
    const th = new THREE.Group(); th.position.set(0, 1.6, -8.6); C.add(th); W.throne = th;
    th.add(mesh(new THREE.BoxGeometry(2.6, 0.6, 1.6), lac, 0, 0.3, 0)); th.add(mesh(new THREE.BoxGeometry(2.66, 0.08, 1.66), gold, 0, 0.62, 0));
    const backTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#5e0810'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f2c63a'; g.lineWidth = 18; g.strokeRect(14, 14, w - 28, h - 28); g.lineWidth = 6; g.strokeRect(40, 40, w - 80, h - 80);
      g.fillStyle = '#f2c63a'; g.beginPath(); g.arc(w / 2, h / 2, 120, 0, 7); g.fill(); g.fillStyle = '#c8901a'; for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; g.save(); g.translate(w / 2, h / 2); g.rotate(a); g.beginPath(); g.moveTo(-14, -128); g.lineTo(0, -190); g.lineTo(14, -128); g.closePath(); g.fill(); g.restore(); }
      g.strokeStyle = '#5e0810'; g.lineWidth = 8; g.beginPath(); for (let k = 0; k <= 60; k++) { const a = k / 60 * Math.PI * 4, r = 10 + k * 1.6; g.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } g.stroke();
      for (const [x, y] of [[70, 70], [w - 70, 70], [70, h - 70], [w - 70, h - 70]]) { g.fillStyle = '#f2c63a'; g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); } });
    th.add(mesh(new THREE.BoxGeometry(2.8, 2.8, 0.3), [lac, lac, lac, lac, new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.35, metalness: 0.2 }), lac], 0, 1.6, -0.75));
    const crest = new THREE.Shape(); crest.moveTo(-1.5, 0); crest.quadraticCurveTo(-1.4, 0.7, -0.6, 0.75); crest.quadraticCurveTo(0, 1.25, 0.6, 0.75); crest.quadraticCurveTo(1.4, 0.7, 1.5, 0); crest.lineTo(-1.5, 0);
    const cm = mesh(new THREE.ExtrudeGeometry(crest, { depth: 0.22, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 }), std(0xe0b030, { r: 0.5, m: 0.6 }), 0, 2.95, -0.86); th.add(cm);
    for (const sx of [-1, 1]) { th.add(mesh(new THREE.BoxGeometry(0.32, 0.9, 1.4), lac, sx * 1.35, 0.95, 0)); const sc = mesh(new THREE.TorusGeometry(0.22, 0.09, 10, 20, Math.PI * 1.5), gold, sx * 1.35, 1.42, 0.62); sc.rotation.y = Math.PI / 2; th.add(sc);
      const fin = new THREE.Group(); fin.add(mesh(new THREE.ConeGeometry(0.16, 0.5, 10), gold, 0, 0.25, 0)); fin.add(mesh(new THREE.SphereGeometry(0.17, 12, 10), gold, 0, 0.6, 0)); fin.position.set(sx * 1.45, 3.0, -0.75); th.add(fin); }
    th.add(mesh(new THREE.BoxGeometry(2.0, 0.22, 1.1), std(0xf2b02a, { r: 0.7 }), 0, 0.74, 0.1));
    // painted folding screen behind the throne (mountains, sun, clouds on gold)
    const scrTex = canvasTex(1024, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f6dc8a'); gr.addColorStop(1, '#e8b850'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = '#d8402a'; g.beginPath(); g.arc(w * 0.5, h * 0.3, 70, 0, 7); g.fill();
      const mtn = (c, base, amp, ph) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, base - amp * Math.abs(Math.sin(x / 140 + ph)) - 20 * Math.sin(x / 37 + ph)); g.lineTo(w, h); g.closePath(); g.fill(); };
      mtn('#2a7a6a', h * 0.72, 150, 0.3); mtn('#1e5a8a', h * 0.86, 110, 1.7); mtn('#1a3a5a', h * 0.98, 60, 2.9);
      g.fillStyle = '#ffffff'; for (const [x, y] of [[180, 120], [760, 90], [520, 210]]) { for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + k * 26, y + (k % 2) * 6, 20, 0, 7); g.fill(); } } });
    for (let i = 0; i < 5; i++) { const u0 = i / 5, pnl = new THREE.PlaneGeometry(1.5, 3.2); const uv = pnl.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, u0 + uv.getX(k) / 5); const pm = mesh(pnl, new THREE.MeshStandardMaterial({ map: scrTex, roughness: 0.6 }), -3.0 + i * 1.5, 3.4, -10.85 + (i % 2) * 0.18, false);
      pm.rotation.y = (i % 2 ? 0.18 : -0.18); C.add(pm); const fr = mesh(new THREE.BoxGeometry(1.56, 3.3, 0.06), dark, -3.0 + i * 1.5, 3.4, -10.9 + (i % 2) * 0.18); fr.rotation.y = pm.rotation.y; C.add(fr); }
    // pillars: lacquer, three gold bands, stone base, stacked bracket capital
    for (const x of [-7, -3.5, 3.5, 7]) for (const z of [-11, -4, 3, 10]) { if (Math.abs(x) < 4 && z > -5) continue; C.add(mesh(new THREE.CylinderGeometry(0.42, 0.46, 7, 24), lac, x, 3.7, z));
      for (const y of [1.0, 4.2, 6.6]) C.add(mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.16, 24), gold, x, y, z)); C.add(mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.5, 24), marble, x, 0.45, z)); C.add(mesh(new THREE.BoxGeometry(1.0, 0.36, 1.0), marble, x, 0.38, z));
      for (let k = 0; k < 3; k++) C.add(mesh(new THREE.BoxGeometry(0.9 + k * 0.4, 0.2, 0.9 + k * 0.4), k % 2 ? std(0x1e6a5a, { r: 0.5 }) : lac, x, 7.25 + k * 0.2, z)); }
    // painted beams + coffered ceiling
    const beamTex = canvasTex(1024, 128, (g, w, h) => { g.fillStyle = '#1e5a7a'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a8a6a'; for (let x = 0; x < w; x += 128) { g.beginPath(); g.ellipse(x + 64, h / 2, 54, 40, 0, 0, 7); g.fill(); } g.fillStyle = '#f2c63a'; for (let x = 0; x < w; x += 128) { g.beginPath(); g.arc(x + 64, h / 2, 16, 0, 7); g.fill(); } g.fillStyle = '#c8302a'; g.fillRect(0, 0, w, 12); g.fillRect(0, h - 12, w, 12); });
    for (const x of [-7, -3.5, 3.5, 7]) C.add(mesh(new THREE.BoxGeometry(0.5, 0.6, 24), new THREE.MeshStandardMaterial({ map: beamTex, roughness: 0.6 }), x, 7.9, -0.5));
    for (const z of [-11, -4, 3, 10]) C.add(mesh(new THREE.BoxGeometry(15, 0.55, 0.5), new THREE.MeshStandardMaterial({ map: beamTex, roughness: 0.6 }), 0, 7.95, z));
    const coffer = canvasTex(512, 512, (g, w, h) => { const n = 4, c = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = '#4a0a10'; g.fillRect(i * c, j * c, c, c); g.fillStyle = '#1e5a7a'; g.fillRect(i * c + 12, j * c + 12, c - 24, c - 24); g.fillStyle = '#f2c63a'; g.beginPath(); g.arc(i * c + c / 2, j * c + c / 2, c * 0.22, 0, 7); g.fill(); g.fillStyle = '#c8302a'; g.beginPath(); g.arc(i * c + c / 2, j * c + c / 2, c * 0.1, 0, 7); g.fill(); } });
    coffer.wrapS = coffer.wrapT = THREE.RepeatWrapping; coffer.repeat.set(4, 6); const ceil = mesh(new THREE.PlaneGeometry(16, 24), new THREE.MeshStandardMaterial({ map: coffer, roughness: 0.7, side: THREE.DoubleSide }), 0, 8.3, -0.5, false); ceil.rotation.x = Math.PI / 2; C.add(ceil);
    const hall = curvedRoof(20, 11, 3.2, '#2a8a5a'); hall.position.set(0, 8.4, -7.5); C.add(hall);
    // back wall with lattice windows + light shafts; side halls
    C.add(mesh(new THREE.BoxGeometry(18, 8.3, 0.6), marble, 0, 4.15, -12.4));
    const lattice = canvasTex(256, 384, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#5a1a14'; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12); g.lineWidth = 7; for (let x = 32; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 32; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });
    for (const x of [-6.2, 6.2]) { const win = mesh(new THREE.PlaneGeometry(2.2, 3.3), new THREE.MeshBasicMaterial({ color: 0xfff2c8, toneMapped: false }), x, 4.2, -12.08, false); C.add(win); const lt = mesh(new THREE.PlaneGeometry(2.2, 3.3), new THREE.MeshStandardMaterial({ map: lattice, transparent: true, alphaTest: 0.4, roughness: 0.6 }), x, 4.2, -12.05, false); C.add(lt); }
    const shaftTex = canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,236,190,0.55)'); gr.addColorStop(1, 'rgba(255,236,190,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    W.shafts = []; for (const x of [-6.2, 6.2]) for (let k = 0; k < 2; k++) { const sh = mesh(new THREE.PlaneGeometry(2.0, 9), new THREE.MeshBasicMaterial({ map: shaftTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0.55 }), x * 0.92, 2.6, -8.5, false); sh.rotation.set(-0.85, k ? 0.9 : 0, 0); C.add(sh); W.shafts.push(sh); }
    for (const s of [-1, 1]) { const g2 = curvedRoof(10, 7, 2.2, '#2a8a5a'); g2.position.set(s * 13, 6.5, 4); g2.rotation.y = Math.PI / 2; C.add(g2); C.add(mesh(new THREE.BoxGeometry(6.5, 6.2, 14), marble, s * 13.5, 3.3, 4)); }
    // bronze incense burners on tripods at the foot of the dais
    W.incense = []; for (const sx of [-1, 1]) { const B2 = new THREE.Group(); B2.position.set(sx * 4.4, 0.2, -4.6); C.add(B2); B2.add(mesh(new THREE.SphereGeometry(0.42, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), bronze, 0, 1.0, 0));
      B2.add(mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.08, 18), bronze, 0, 1.05, 0)); for (let k = 0; k < 3; k++) { const a = k / 3 * 6.283, lg = mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.9, 6), bronze, Math.cos(a) * 0.3, 0.45, Math.sin(a) * 0.3); lg.rotation.z = Math.cos(a) * 0.25; lg.rotation.x = -Math.sin(a) * 0.25; B2.add(lg); }
      for (const ry of [0, Math.PI]) { const hd = mesh(new THREE.TorusGeometry(0.12, 0.03, 6, 12, Math.PI), bronze, 0, 1.2, 0); hd.rotation.y = ry + Math.PI / 2; hd.position.x = ry ? -0.44 : 0.44; B2.add(hd); } W.incense.push(B2); }
    W.palLanterns = []; for (const x of [-5.2, 5.2]) for (const z of [-2, 4, 10]) { const L = lantern(0xff3a1a, 0.85); L.position.set(x, 5.6, z); C.add(L); W.palLanterns.push(L); C.add(mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.2, 4), dark, x, 7.0, z)); }
    for (const s of [-1, 1]) { const bn = mesh(new THREE.PlaneGeometry(1.6, 5), new THREE.MeshStandardMaterial({ map: canvasTex(128, 400, (g, w, h) => { g.fillStyle = '#7a1408'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2c63a'; g.beginPath(); g.arc(w / 2, h * 0.4, 40, 0, 7); g.fill(); g.fillStyle = '#7a1408'; g.beginPath(); g.arc(w / 2, h * 0.4, 30, 0, 7); g.fill(); g.strokeStyle = '#f2c63a'; g.lineWidth = 5; g.beginPath(); for (let k = 0; k <= 40; k++) { const a = k / 40 * Math.PI * 3, r = 3 + k * 0.6; g.lineTo(w / 2 + Math.cos(a) * r, h * 0.4 + Math.sin(a) * r); } g.stroke(); g.fillStyle = '#f2c63a'; g.fillRect(0, h - 22, w, 22); }), side: THREE.DoubleSide, roughness: 0.8 }), s * 4.5, 3.6, -11.9, false); C.add(bn); }
    // ceremonial round fans on poles behind the throne, bronze cranes on turtles beside the dais
    for (const sx of [-1, 1]) { const F = new THREE.Group(); F.position.set(sx * 2.25, 1.4, -10.0); C.add(F); F.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.6, 8), dark, 0, 1.8, 0));
      const fanTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d8a83a'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = '#5e0810'; g.beginPath(); g.arc(128, 128, 108, 0, 7); g.fill(); g.fillStyle = '#d8a83a'; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.beginPath(); g.ellipse(128 + Math.cos(a) * 70, 128 + Math.sin(a) * 70, 16, 8, a, 0, 7); g.fill(); } g.beginPath(); g.arc(128, 128, 34, 0, 7); g.fill(); g.fillStyle = '#5e0810'; g.beginPath(); g.arc(128, 128, 18, 0, 7); g.fill(); });
      const fan = mesh(new THREE.CircleGeometry(0.75, 40), new THREE.MeshStandardMaterial({ map: fanTex, roughness: 0.6, side: THREE.DoubleSide }), 0, 3.8, 0.04, false); F.add(fan); F.add(mesh(new THREE.TorusGeometry(0.76, 0.04, 8, 40), dark, 0, 3.8, 0.04));
      const Cr = new THREE.Group(); Cr.position.set(sx * 5.2, 0.2, -6.8); C.add(Cr); Cr.add(mesh(new THREE.SphereGeometry(0.42, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), bronze, 0, 0.0, 0)); Cr.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), bronze, 0.05, 0.75, 0));
      const body = mesh(new THREE.SphereGeometry(0.28, 14, 10), bronze, 0, 1.25, 0); body.scale.set(1, 0.75, 1.5); Cr.add(body); const nk = mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.9, 8), bronze, 0, 1.7, 0.28); nk.rotation.x = -0.35; Cr.add(nk); Cr.add(mesh(new THREE.SphereGeometry(0.08, 10, 8), bronze, 0, 2.12, 0.44)); const bk = mesh(new THREE.ConeGeometry(0.03, 0.26, 6), std(0x2a2a2a), 0, 2.1, 0.6); bk.rotation.x = Math.PI / 2; Cr.add(bk); }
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
