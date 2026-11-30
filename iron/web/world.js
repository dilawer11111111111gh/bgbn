// IRON BOAT — world: Saltmouth harbor (1890s, colourful painted-game look on the golf-v6 engine).
// Quay (stone wall + cobbles), wooden jetty, slipway, Tobias's smithy (glowing forge), Barnaby's boatyard ("KING OF WOOD"),
// harbour houses + hills + trees, lighthouse, moored boats, gulls, seabed for underwater shots, and the SCIENCE TANK set.
import * as THREE from 'three';
import { scene, V, pbr, std, mesh, place, water, rng, PT } from '../../web/realkit.js';
import { Batch, house, forest, lampPost, texMat, plain, boxUV } from '../../web/world3d.js';
export const DOCK = 1.2;

export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
export function banner(text, w, h, bg = '#f4ead8', fg = '#c8342a', sub = null, edge = '#3a2418') {
  const tx = canvasTex(1024, Math.round(1024 * h / w), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = edge; g.lineWidth = H * 0.08; g.strokeRect(H * 0.04, H * 0.04, W - H * 0.08, H - H * 0.08);
    let fs = H * (sub ? 0.46 : 0.62); g.font = `bold ${fs}px "DejaVu Serif", serif`; while (g.measureText(text).width > W * 0.9 && fs > 10) { fs -= 4; g.font = `bold ${fs}px "DejaVu Serif", serif`; }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg; g.fillText(text, W / 2, sub ? H * 0.4 : H / 2 + H * 0.02); if (sub) { g.font = `bold ${H * 0.2}px "DejaVu Sans", sans-serif`; g.fillText(sub, W / 2, H * 0.76); } });
  return mesh(new THREE.BoxGeometry(w, h, 0.08), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.75 }), 0, 0, 0, false); }

// hull shapes ------------------------------------------------------------------------------------------
export function hullGeo(len = 4.6, beam = 1.9, depth = 1.0, segL = 24, segC = 16) {   // boat hull: pointed bow (+z), rounded stern, open top
  const pos = [], idx = []; for (let i = 0; i <= segL; i++) { const u = i / segL, z = (u - 0.5) * len; const bw = beam / 2 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.05 + 0.02)), 0.55) * (u > 0.75 ? 1 - Math.pow((u - 0.75) / 0.25, 2) * 0.92 : 1);
    for (let j = 0; j <= segC; j++) { const a = Math.PI * j / segC; const x = -Math.cos(a) * bw, y = -Math.sin(a) * depth * (0.55 + 0.45 * Math.sin(Math.PI * u)) + depth * 0.15 * u * u; pos.push(x, y, z); } }
  for (let i = 0; i < segL; i++) for (let j = 0; j < segC; j++) { const a = i * (segC + 1) + j, b = a + segC + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const uv = []; for (let i = 0; i <= segL; i++) for (let j = 0; j <= segC; j++) uv.push(i / segL * 3, j / segC); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; }
export function ironBoat() { const G = new THREE.Group(); const iron = pbr('rusty_metal_02', [3, 1], { tint: '#8a929e', ns: 1.6 }); iron.side = THREE.DoubleSide; const hull = mesh(hullGeo(4.6, 2.0, 1.05), iron); G.add(hull);
  const rimC = new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => { const u = i / 24, z = (u - 0.5) * 4.6, bw = 1.0 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.05 + 0.02)), 0.55) * (u > 0.75 ? 1 - Math.pow((u - 0.75) / 0.25, 2) * 0.92 : 1); return V(bw, 0.15 * u * u, z); }));
  for (const s of [1, -1]) { const g = new THREE.TubeGeometry(rimC, 40, 0.07, 8); const m = mesh(g, std(0x4a4f58, { m: 0.8, r: 0.35 })); m.scale.x = s; G.add(m); }
  const rv = new THREE.SphereGeometry(0.035, 6, 4), rvm = std(0x3a3e46, { m: 0.9, r: 0.3 }); for (let i = 0; i < 16; i++) for (const s of [1, -1]) for (const yy of [-0.25, -0.6]) { const u = 0.08 + i / 17 * 0.84, z = (u - 0.5) * 4.6, bw = 1.0 * Math.pow(Math.sin(Math.PI * u), 0.55) * (u > 0.75 ? 1 - Math.pow((u - 0.75) / 0.25, 2) * 0.92 : 1); G.add(mesh(rv, rvm, s * bw * (yy < -0.4 ? 0.86 : 0.98), yy, z, false)); }
  for (const z of [-1.2, 0.2]) G.add(mesh(new THREE.BoxGeometry(1.6, 0.08, 0.36), pbr('wood_planks_dirt', [1, 0.3], { tint: '#9a6a3a' }), 0, -0.15, z));
  const pl = banner('TOBIAS No.1', 1.1, 0.26, '#2a2e36', '#f2c63a', null, '#f2c63a'); pl.position.set(0.0, -0.05, 2.0); pl.rotation.y = 0; G.add(pl); return G; }
export function woodBoat(col = '#c8402a', len = 4.4) { const G = new THREE.Group(); const wood = pbr('wood_planks_dirt', [3, 1], { tint: '#b07a48', ns: 1.3 }); wood.side = THREE.DoubleSide; G.add(mesh(hullGeo(len, 1.8, 0.85), wood));
  const band = mesh(hullGeo(len * 1.002, 1.81, 0.3), std(col, { r: 0.6, side: THREE.DoubleSide })); band.position.y = 0.0; G.add(band);
  G.add(mesh(new THREE.CylinderGeometry(0.06, 0.07, 3.4, 8), std(0x7a5a3a), 0, 1.5, 0.6)); const fl = mesh(new THREE.ConeGeometry(0.3, 0.9, 3), std(col, { side: THREE.DoubleSide }), 0.42, 3.0, 0.6); fl.rotation.z = -Math.PI / 2; G.add(fl);
  for (const z of [-1.0, 0.4]) G.add(mesh(new THREE.BoxGeometry(1.4, 0.07, 0.32), pbr('wood_planks_dirt', [1, 0.3], { tint: '#d8a870' }), 0, -0.15, z)); return G; }

// harbour build ----------------------------------------------------------------------------------------
export function buildHarbor() {
  const W = {}; const B = new Batch(); const r = rng(11);
  W.water = water(900, 900); scene.add(W.water);
  const bed = mesh(new THREE.PlaneGeometry(240, 240), pbr('dry_ground_01', [40, 40], { tint: '#d8c098' }), 0, -7, 60, false); bed.rotation.x = -Math.PI / 2; scene.add(bed);
  for (let i = 0; i < 26; i++) { const x = -20 + r() * 40, z = 4 + r() * 30, sc = 0.8 + r() * 1.6, ry = r() * 6; if (Math.hypot(x + 1.4, z - 6.6) < 9 || Math.hypot(x - 11.8, z - 7.4) < 6) continue; place(i % 2 ? 'boulder_01' : 'rock_moss_set_01', x, -7.2, z, sc, ry); }
  W.weeds = []; for (let i = 0; i < 70; i++) { const w = mesh(new THREE.ConeGeometry(0.12, 1.2 + r() * 1.6, 5), std(i % 3 ? 0x3a9a5a : 0x6ac06a, { r: 0.8 }), -12 + r() * 24, -6.4, 3 + r() * 22, false); w.userData.ph = r() * 6; scene.add(w); W.weeds.push(w); }
  // land + quay wall + cobbles
  scene.add(mesh(new THREE.BoxGeometry(300, 4, 120), pbr('dry_ground_01', [60, 24], { tint: '#c8b898' }), 0, DOCK - 2.02, -60));
  const wall = mesh(new THREE.BoxGeometry(300, DOCK + 7, 1.2), pbr('rock_face', [80, 3], { tint: '#b8a890', ns: 1.6 }), 0, (DOCK - 7) / 2 + 0.0, -0.6); scene.add(wall);
  const cob = mesh(new THREE.PlaneGeometry(300, 34), pbr('gravel_floor_02', [100, 12], { tint: '#c8b8a0', ns: 1.4 }), 0, DOCK + 0.012, -17, false); cob.rotation.x = -Math.PI / 2; scene.add(cob);
  for (let x = -60; x <= 60; x += 4) if (x < -9 || x > -1) B.add(new THREE.BoxGeometry(0.5, 0.35, 0.6), plain('#9a8a78', { r: 0.9 }), x, DOCK + 0.17, -0.5);   // kerb stones
  // jetty (x = 6) out to sea
  const deckM = pbr('wood_planks_dirt', [2, 8], { tint: '#c49a6a' }), postM = pbr('wood_planks_dirt', [0.3, 2], { tint: '#6a4a2a' });
  scene.add(mesh(new THREE.BoxGeometry(3.2, 0.28, 18), deckM, 6, DOCK - 0.14, 9)); for (let z = 1; z <= 18; z += 2.4) for (const s of [-1.5, 1.5]) { scene.add(mesh(new THREE.CylinderGeometry(0.17, 0.2, 10, 10), postM, 6 + s, DOCK - 5, z)); }
  for (let z = 2; z <= 18; z += 4) { scene.add(mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.8, 12), std(0x3a3a40, { m: 0.6, r: 0.5 }), 7.3, DOCK + 0.4, z)); }
  // slipway (x = -6): wooden ramp from the quay into the water
  W.slip = { x: -6, top: V(-6, DOCK, 0.05), bot: V(-6, -1.6, 9.5) }; scene.add(mesh(new THREE.BoxGeometry(1.2, 0.13, 0.7), pbr('wood_planks_dirt', [0.5, 0.3], { tint: '#8a5a32' }), -6, DOCK + 0.065, -3.2)); { const L = W.slip.top.distanceTo(W.slip.bot), ang = Math.atan2(W.slip.top.y - W.slip.bot.y, W.slip.bot.z - W.slip.top.z); const ramp = mesh(new THREE.BoxGeometry(3.0, 0.3, L), deckM); ramp.position.copy(W.slip.top).lerp(W.slip.bot, 0.5).add(V(0, -0.16, 0)); ramp.rotation.x = ang; scene.add(ramp);
    for (const s of [-0.9, 0.9]) { const rl = mesh(new THREE.BoxGeometry(0.18, 0.18, L), std(0x5a3a22)); rl.position.copy(ramp.position).add(V(s, 0.2, 0)); rl.rotation.x = ang; scene.add(rl); } }
  // harbour houses (golf-quality houses, harbour palette) along the back of the quay
  const walls = ['#f2c45a', '#5aa0d8', '#e86a4a', '#7ac06a', '#f29ac0', '#f4e6cc', '#d88a3a', '#9ad0e8'], roofs = ['#3a5a8a', '#8a3a2a', '#2a6a4a', '#6a3a2a', '#c8442a', '#3a3a4a'], kinds = ['siding', 'plaster', 'siding', 'brick'];
  for (let i = 0; i < 14; i++) { const x = -58 + i * 8.6; if (Math.abs(x + 14) < 5 || Math.abs(x - 16) < 6) continue; house(B, x, -22 - (i % 2) * 1.5, 0, { w: 7.2 + (i % 3), d: 6.5, h: 3.6 + (i % 4) * 1.1, wall: walls[i % 8], roof: roofs[i % 6], kind: kinds[i % 4], shutter: ['#2a6ab8', '#c8342a', '#2a8a4a', '#f2c63a'][i % 4], door: ['#c8342a', '#2a6ab8', '#2a6a3a'][i % 3], seed: 40 + i, steep: i % 3 === 0 }); }
  for (let i = 0; i < 10; i++) house(B, -48 + i * 11, -34 - (i % 3) * 2, 0, { w: 8, d: 6.5, h: 4.4 + (i % 3), wall: walls[(i + 3) % 8], roof: roofs[(i + 2) % 6], kind: kinds[(i + 1) % 4], seed: 80 + i });
  // smithy (x = -14): brick back + timber posts + slate roof, forge with glowing coals, chimney, anvil, tools, iron plates
  { const S = new THREE.Group(); S.position.set(-14, DOCK, -9); scene.add(S); W.smithy = S; const br = pbr('red_sandstone_wall', [3, 1.5], { tint: '#c8705a', ns: 1.4 }), tim = pbr('wood_planks_dirt', [0.4, 2], { tint: '#5a3a22' });
    S.add(mesh(new THREE.BoxGeometry(9, 5, 0.5), br, 0, 2.5, -3.2)); S.add(mesh(new THREE.BoxGeometry(0.5, 5, 6.6), br, -4.5, 2.5, 0)); S.add(mesh(new THREE.BoxGeometry(0.5, 5, 6.6), br, 4.5, 2.5, 0));
    for (const x of [-4.4, 4.4]) S.add(mesh(new THREE.BoxGeometry(0.4, 5, 0.4), tim, x, 2.5, 3.1)); S.add(mesh(new THREE.BoxGeometry(9.6, 0.5, 0.6), tim, 0, 5.0, 3.1));
    const rf = mesh(new THREE.BoxGeometry(10, 0.3, 7.6), texMat('tiles', '#4a4a5a', { r: 0.7 })); rf.position.set(0, 5.5, 0); rf.rotation.x = -0.12; S.add(rf);
    const fg = mesh(new THREE.BoxGeometry(2.2, 1.3, 1.6), br, -2.6, 0.65, -2.0); S.add(fg); S.add(mesh(new THREE.BoxGeometry(1.0, 3.6, 0.9), br, -2.6, 3.0, -2.4)); S.add(mesh(new THREE.BoxGeometry(1.2, 2.4, 1.1), br, -2.6, 6.2, -2.4));
    const coals = mesh(new THREE.BoxGeometry(1.6, 0.12, 1.0), std(0xff6a1a, { e: 0xff5010, ei: 5 }), -2.6, 1.34, -1.9, false); S.add(coals); W.coals = coals;
    W.forgeL = new THREE.PointLight(0xff8030, 22, 12, 1.6); W.forgeL.position.set(-14 - 2.6, DOCK + 2.0, -9 - 1.0); scene.add(W.forgeL);
    const anvil = new THREE.Group(); const am = std(0x2a2c32, { m: 0.85, r: 0.32 }); anvil.add(mesh(new THREE.BoxGeometry(0.5, 0.5, 0.4), am, 0, 0.25, 0)); anvil.add(mesh(new THREE.BoxGeometry(1.1, 0.26, 0.42), am, 0, 0.63, 0)); const horn = mesh(new THREE.ConeGeometry(0.2, 0.5, 12), am, 0.75, 0.63, 0); horn.rotation.z = -Math.PI / 2; anvil.add(horn);
    anvil.add(mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.42, 12), tim, 0, -0.2, 0)); anvil.position.set(0.6, 0.42, 0.2); S.add(anvil); W.anvil = anvil;
    for (let i = 0; i < 8; i++) S.add(mesh(new THREE.BoxGeometry(1.5, 0.05, 1.0), pbr('rusty_metal_02', [1, 1], { tint: '#8a8f98' }), 3.0, 0.03 + i * 0.055, -1.8, false));   // stack of iron plates
    for (let i = 0; i < 6; i++) { const t = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), std(0x2a2a30, { m: 0.8 }), -0.6 + i * 0.3, 2.6, -2.85, false); t.rotation.z = 0.2; S.add(t); }
    S.add(mesh(new THREE.CylinderGeometry(0.42, 0.4, 0.9, 16), pbr('wood_planks_dirt', [1, 1], { tint: '#7a5a3a' }), 3.4, 0.45, 1.6)); S.add(mesh(new THREE.CircleGeometry(0.38, 16), std(0x2a5a7a, { r: 0.1 }), 3.4, 0.91, 1.6, false).rotateX(-Math.PI / 2));
    const sg = banner('T. ASHFORD - BLACKSMITH', 6, 0.9, '#2a2420', '#f2c63a', null, '#f2c63a'); sg.position.set(0, 4.4, 3.35); S.add(sg); }
  // Barnaby's boatyard (x = +16): wooden boat on trestles, planks, sign with a carved wooden crown
  { const Y = new THREE.Group(); Y.position.set(16, DOCK, -8); scene.add(Y); W.yard = Y; const wb = woodBoat('#2a6ab8', 4.8); wb.position.set(0, 1.25, 0.4); wb.rotation.y = Math.PI / 2; Y.add(wb);
    for (const x of [-1.4, 1.4]) Y.add(mesh(new THREE.BoxGeometry(0.2, 0.9, 1.6), pbr('wood_planks_dirt', [0.3, 1], { tint: '#8a5a32' }), x, 0.45, 0.4));
    for (let i = 0; i < 7; i++) Y.add(mesh(new THREE.BoxGeometry(3.6, 0.1, 0.32), pbr('wood_planks_dirt', [2, 0.3], { tint: '#d8a870' }), -3.6, 0.06 + i * 0.11, 2.2 + (i % 2) * 0.05));
    const sg = banner("BARNABY'S BOATS", 4.4, 1.3, '#f4e2b8', '#8a3a1a', 'KING OF WOOD', '#6a3a1a'); sg.position.set(0, 4.2, -2.4); Y.add(sg);
    const cr = new THREE.Group(); const cm = pbr('wood_planks_dirt', [0.5, 0.5], { tint: '#c89a5a' }); cr.add(mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.5, 16, 1, true), cm)); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; cr.add(mesh(new THREE.ConeGeometry(0.18, 0.5, 6), cm, Math.cos(a) * 0.72, 0.45, Math.sin(a) * 0.72)); }
    cr.position.set(0, 5.4, -2.4); cr.scale.setScalar(0.8); W.yardSign = sg; Y.add(cr); W.yardCrown = cr; for (const x of [-2.3, 2.3]) Y.add(mesh(new THREE.BoxGeometry(0.3, 5, 0.3), pbr('wood_planks_dirt', [0.3, 2], { tint: '#6a4a2a' }), x, 2.5, -2.4)); }
  // moored boats, barrels, crates, nets, lamp posts with bunting, SALTMOUTH banner
  W.moored = []; for (const [x, z, c] of [[11, 6.5, '#e86a4a'], [14.6, 6.9, '#f2c45a'], [18.2, 6.4, '#7ac06a'], [21.8, 6.9, '#5aa0d8'], [-17, 7, '#f29ac0'], [-23, 8.5, '#e8e0c8']]) { const b = woodBoat(c, 3.6 + r()); b.position.set(x, 0.32, z); b.rotation.y = r() * 0.24 - 0.12; scene.add(b); W.moored.push(b); }
  for (const [x, z] of [[-21, -3.5], [-22, -4.5], [1.2, -3.4], [12, -3], [24, -4], [-24, -3.5]]) place('wooden_crate_01', x, DOCK, z, 1.0, x);
  for (let i = 0; i < 8; i++) if (i !== 2 && i !== 3 && i !== 6) scene.add(mesh(new THREE.CylinderGeometry(0.42, 0.38, 1.0, 14), pbr('wood_planks_dirt', [1, 1], { tint: '#9a6a3a' }), -30 + i * 8.4, DOCK + 0.5, -5 - (i % 2)));
  for (const x of [-26, -18, 2, 10, 24, 32]) lampPost(B, x, -1.6, 3.8);
  { const cols = ['#e8402a', '#f2c63a', '#3a8ad8', '#4ab84a', '#ffffff']; for (let k = 0; k < 2; k++) for (let i = 0; i < 24; i++) { const x = (k ? 4 : -26) + i * 0.92, sag = Math.sin(i / 23 * Math.PI) * 0.6; const f = mesh(new THREE.ConeGeometry(0.22, 0.5, 3), std(cols[i % 5], { side: THREE.DoubleSide }), x, DOCK + 3.4 - sag, -1.6, false); f.rotation.z = Math.PI; scene.add(f); } }
  { const s = banner('SALTMOUTH', 10, 1.6, '#f4ead8', '#2a5a9a', 'EST. 1781', '#2a5a9a'); s.position.set(-36, DOCK + 4.6, -12); scene.add(s); for (const x of [-41, -31]) scene.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 5, 8), std(0x6a4a2a), x, DOCK + 2.5, -12.1)); }
  // lighthouse on the breakwater + rocks; green hills with trees behind the town
  scene.add(mesh(new THREE.CylinderGeometry(1.5, 2.3, 15, 24), std(0xf6f2ea, { r: 0.6 }), 34, 7.5, 46)); for (let k = 0; k < 3; k++) scene.add(mesh(new THREE.CylinderGeometry(1.72 - k * 0.22, 1.9 - k * 0.22, 2.1, 24), std(0xd8342a, { r: 0.55 }), 34, 2.8 + k * 4.2, 46));
  scene.add(mesh(new THREE.CylinderGeometry(1.35, 1.35, 1.5, 16), std(0xfff2b0, { e: 0xfff2b0, ei: 2 }), 34, 15.8, 46)); scene.add(mesh(new THREE.ConeGeometry(1.8, 1.7, 16), std(0x2a2a30), 34, 17.4, 46));
  for (let i = 0; i < 12; i++) place(i % 2 ? 'boulder_01' : 'rock_moss_set_01', 30 + Math.cos(i) * 6, -0.6, 44 + Math.sin(i) * 6, 2.4 + (i % 3), i);
  const hill = mesh(new THREE.SphereGeometry(80, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), pbr('aerial_grass_rock', [30, 12], { tint: '#9ad06a' }), 0, -40, -140, false); hill.scale.set(2.4, 0.9, 1); scene.add(hill);
  forest(Array.from({ length: 60 }, (_, i) => [-110 + (i % 20) * 11 + r() * 6, -60 - Math.floor(i / 20) * 14 - r() * 6, 1.4 + r() * 0.8, i % 4, i, Math.max(0, 6 + Math.floor(i / 20) * 9)]));
  // gulls (sprites) circling the harbour
  const gt = canvasTex(64, 32, (g) => { g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(4, 12); g.quadraticCurveTo(18, 2, 32, 16); g.quadraticCurveTo(46, 2, 60, 12); g.stroke(); g.strokeStyle = '#2a2a30'; g.lineWidth = 1.5; g.stroke(); });
  W.gulls = Array.from({ length: 9 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, transparent: true, depthWrite: false })); s.scale.set(1.2, 0.6, 1); s.userData = { c: V(-10 + i * 4, 9 + (i % 3) * 3, 4 + (i % 4) * 4), r: 5 + (i % 3) * 2, sp: 0.4 + (i % 4) * 0.1, ph: i }; scene.add(s); return s; });
  B.flush(scene); return W;
}

// SCIENCE TANK (stylised set, golf-style explainer): glass tank of water hanging in a soft sky
export function buildTank(at) {
  const T = new THREE.Group(); T.position.copy(at); scene.add(T); const Wd = 7.5, Hd = 4.6, Dd = 3.2;
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0, side: THREE.DoubleSide, depthWrite: false });
  for (const [w, h, d, x, y, z] of [[Wd, Hd, 0.06, 0, Hd / 2, -Dd / 2], [0.06, Hd, Dd, -Wd / 2, Hd / 2, 0], [0.06, Hd, Dd, Wd / 2, Hd / 2, 0]]) T.add(mesh(new THREE.BoxGeometry(w, h, d), glass, x, y, z, false));
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(Wd, Hd, Dd)), new THREE.LineBasicMaterial({ color: 0x2a3a4a })); edges.position.y = Hd / 2; T.add(edges);
  T.add(mesh(new THREE.BoxGeometry(Wd + 0.4, 0.3, Dd + 0.4), pbr('wood_planks_dirt', [3, 1], { tint: '#9a6a3a' }), 0, -0.15, 0)); T.add(mesh(new THREE.BoxGeometry(Wd, 0.12, Dd), pbr('dry_ground_01', [3, 1], { tint: '#e8d0a8' }), 0, 0.06, 0));
  const wm = new THREE.MeshPhysicalMaterial({ color: 0x3aa8e8, transparent: true, opacity: 0.38, roughness: 0.1, depthWrite: false }); const water = mesh(new THREE.BoxGeometry(Wd - 0.1, 1, Dd - 0.1), wm, 0, 0, 0, false); water.renderOrder = 3; T.add(water);
  const surf = mesh(new THREE.PlaneGeometry(Wd - 0.1, Dd - 0.1), new THREE.MeshPhysicalMaterial({ color: 0x8ad8ff, transparent: true, opacity: 0.55, roughness: 0.05, depthWrite: false }), 0, 0, 0, false); surf.rotation.x = -Math.PI / 2; surf.renderOrder = 4; T.add(surf);
  T.userData.level = (h) => { water.scale.y = h; water.position.y = 0.12 + h / 2; surf.position.y = 0.12 + h; };
  T.userData.level(2.6); T.userData.W = Wd; T.userData.H = Hd; return T; }
export function arrow(col, label) { const g = new THREE.Group(); const m = std(col, { e: col, ei: 0.7 }); g.add(mesh(new THREE.CylinderGeometry(0.13, 0.13, 1, 12), m, 0, 0.5, 0, false)); g.add(mesh(new THREE.ConeGeometry(0.34, 0.6, 16), m, 0, 1.3, 0, false));
  if (label) { const tag = banner(label, 1.5, 0.4, '#ffffff', '#' + new THREE.Color(col).getHexString(), null, '#' + new THREE.Color(col).getHexString()); tag.position.set(0, 0.5, 0.2); tag.userData.tag = true; g.add(tag); g.userData.tag = tag; }
  g.userData.set = (len) => { g.children[0].scale.y = Math.max(0.01, len); g.children[0].position.y = len / 2; g.children[1].position.y = len + 0.3; if (g.userData.tag) g.userData.tag.position.y = len * 0.5; g.visible = len > 0.02; }; scene.add(g); return g; }
export function bathtub() { const G = new THREE.Group(); const pts = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI / 2; pts.push(new THREE.Vector2(0.05 + Math.sin(a) * 1.0, -Math.cos(a) * 0.7 + 0.7)); } pts.push(new THREE.Vector2(1.08, 0.72)); pts.push(new THREE.Vector2(1.0, 0.74));
  const tub = mesh(new THREE.LatheGeometry(pts, 40), std(0xf6f2ea, { r: 0.25, side: THREE.DoubleSide })); tub.scale.set(1.35, 1, 0.75); G.add(tub);
  const fill = mesh(new THREE.CylinderGeometry(1.0, 0.75, 0.62, 40), new THREE.MeshStandardMaterial({ color: 0x5ad8ff, emissive: 0x2a8aff, emissiveIntensity: 0.9, transparent: true, opacity: 0.8 }), 0, 0.38, 0, false); fill.scale.set(1.35, 1, 0.75); G.add(fill); G.userData.fill = fill;
  for (const [x, z] of [[-1.1, -0.45], [1.1, -0.45], [-1.1, 0.45], [1.1, 0.45]]) G.add(mesh(new THREE.SphereGeometry(0.14, 10, 8), std(0xd8a83a, { m: 0.8, r: 0.3 }), x, -0.05, z)); scene.add(G); return G; }
