// THE BRIDGE (Grumbleton) — world: a storybook medieval kingdom in vivid colour on the golf-v6 PBR engine.
// River gorge (x -15..15, river along z), the king's grand chain-suspension bridge (deck can bounce: setDeck),
// Grumbleton town + castle on the west bank, meadow with the swing oak + forest + snowy mountains on the east bank.
import * as THREE from 'three';
import { scene, V, pbr, std, mesh, place, water, rng } from '../../web/realkit.js';
import { Batch, house, forest, plain } from '../../web/world3d.js';
export const RIVER = -10, HALF = 15;   // river surface height, half gorge width (cliff edges at x = ±15)

export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
export function banner(text, w, h, bg = '#f4ead8', fg = '#c8342a', sub = null, edge = '#3a2418') {
  const tx = canvasTex(1024, Math.round(1024 * h / w), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = edge; g.lineWidth = H * 0.08; g.strokeRect(H * 0.04, H * 0.04, W - H * 0.08, H - H * 0.08);
    let fs = H * (sub ? 0.46 : 0.62); g.font = `bold ${fs}px "DejaVu Serif", serif`; while (g.measureText(text).width > W * 0.9 && fs > 10) { fs -= 4; g.font = `bold ${fs}px "DejaVu Serif", serif`; }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg; g.fillText(text, W / 2, sub ? H * 0.4 : H / 2 + H * 0.02); if (sub) { g.font = `bold ${H * 0.2}px "DejaVu Sans", sans-serif`; g.fillText(sub, W / 2, H * 0.76); } });
  return mesh(new THREE.BoxGeometry(w, h, 0.08), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.75 }), 0, 0, 0, false); }
// hanging cloth banner (vertical): colour field + white emblem (a bridge arch)
function clothBanner(col, w = 1.2, h = 3.2) { const tx = canvasTex(256, 640, (g, W, H) => { g.fillStyle = col; g.fillRect(0, 0, W, H); g.fillStyle = '#f6f0e0'; g.fillRect(0, 0, W, 26); g.lineWidth = 16; g.strokeStyle = '#f6f0e0';
  g.beginPath(); g.arc(W / 2, H * 0.52, 70, Math.PI, 0); g.stroke(); g.fillRect(W / 2 - 88, H * 0.52, 176, 14); for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(0, H - 60 + (i % 2) * 0); } g.fillStyle = col;
  g.beginPath(); g.moveTo(0, H); g.lineTo(W / 2, H - 70); g.lineTo(W, H); g.closePath(); g.globalCompositeOperation = 'destination-out'; g.fill(); });
  const m = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.85, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }); return mesh(new THREE.PlaneGeometry(w, h), m, 0, 0, 0, false); }
function pennantRow(B, a, b, n, sag, cols) { for (let i = 0; i <= n; i++) { const u = i / n, p = a.clone().lerp(b, u); p.y -= Math.sin(u * Math.PI) * sag; const f = mesh(new THREE.ConeGeometry(0.16, 0.42, 3), std(cols[i % cols.length], { side: THREE.DoubleSide }), p.x, p.y - 0.22, p.z, false); f.rotation.x = Math.PI; scene.add(f); B.push(f); } }

export function haycart() { const G = new THREE.Group(); const wood = pbr('wood_planks_dirt', [1, 0.6], { tint: '#b07a48' });
  G.add(mesh(new THREE.BoxGeometry(2.0, 0.5, 1.3), wood, 0, 0.75, 0)); for (const s of [-1, 1]) G.add(mesh(new THREE.BoxGeometry(2.0, 0.35, 0.06), wood, 0, 1.1, s * 0.64));
  const wm = std(0x5a3a22, { r: 0.8 }); for (const x of [-0.65, 0.65]) for (const s of [-1, 1]) { const w = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 18), wm, x, 0.42, s * 0.72); w.rotation.x = Math.PI / 2; G.add(w); G.userData.wheels = (G.userData.wheels || []).concat(w); }
  const hay = mesh(new THREE.SphereGeometry(1, 20, 12), new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (g) => { g.fillStyle = '#e8c04a'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { g.strokeStyle = ['#f6dc7a', '#c89a2a', '#fff0a0'][i % 3]; g.lineWidth = 2; const x = (i * 97) % 256, y = (i * 53) % 256, a = (i % 7) * 0.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 18, y + Math.sin(a) * 18); g.stroke(); } }), roughness: 1 }), 0, 1.35, 0);
  hay.scale.set(1.05, 0.62, 0.72); G.add(hay); for (const s of [-1, 1]) G.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 6), wood, -1.5, 0.95, s * 0.45).rotateZ(Math.PI / 2)); return G; }

export function buildWorld() {
  const W = {}; const B = new Batch(); const r = rng(5);
  // ---------- land: two grassy plateaus at y = 0, rock cliffs down to the river, riverbed ----------
  const grass = pbr('aerial_grass_rock', [60, 60], { tint: '#9ad86a' });
  for (const s of [-1, 1]) { const g = mesh(new THREE.PlaneGeometry(300, 400), grass, s * (HALF + 150), 0, 0, false); g.rotation.x = -Math.PI / 2; scene.add(g);
    const cliff = mesh(new THREE.BoxGeometry(8, 13, 400), pbr('rock_face', [60, 2.4], { tint: '#c8b8a0', ns: 1.8 }), s * (HALF + 4), -6.5, 0); scene.add(cliff); }
  const bed = mesh(new THREE.PlaneGeometry(2 * HALF, 400), std(0x2a5a62, { r: 0.9 }), 0, RIVER - 2.6, 0, false); bed.rotation.x = -Math.PI / 2; scene.add(bed);
  W.water = water(2 * HALF + 2, 400, { color: 0x2a9ab8 }); W.water.position.y = RIVER; scene.add(W.water); W.water.material.normalMap.repeat.set(10, 120); W.water.material.clearcoatNormalMap.repeat.set(6, 70); W.water.material.clearcoatNormalScale = new THREE.Vector2(0.25, 0.25); W.water.material.normalScale.set(0.3, 0.3); W.water.material.opacity = 0.94; W.water.material.color.setHex(0x1e82b0);
  for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, z = -120 + r() * 240; if (Math.abs(z) < 5) continue; place(i % 3 ? 'boulder_01' : 'rock_moss_set_01', s * (HALF - 0.6 - r() * 1.5), RIVER - 1 + r() * 5, z, 1.2 + r() * 2.2, r() * 6); }
  // rocky cladding: big boulders stacked up both cliff faces so the gorge reads as natural rock, not a wall
  for (let i = 0; i < 150; i++) { const s = i % 2 ? 1 : -1, z = -90 + (i >> 1) * 2.4 + r() * 1.6, y = RIVER - 1.5 + ((i * 7) % 4) * 2.0 + r() * 1.0, sc = 2.0 + r() * 1.8, ry = r() * 6; if (Math.abs(z) < 7) continue; place(i % 4 ? 'boulder_01' : 'rock_moss_set_01', s * (HALF + 0.6 - r() * 0.6), y, z, sc, ry); }
  // the road: west through town to the castle, east to the meadow
  const road = pbr('dry_ground_01', [3, 40], { tint: '#d8b888' }); for (const s of [-1, 1]) { const rd = mesh(new THREE.PlaneGeometry(90, 5.2), road, s * (HALF + 45), 0.012, 0, false); rd.rotation.x = -Math.PI / 2; scene.add(rd); }
  // ---------- the king's bridge: stone towers, iron chains, hangers, plank deck, rails ----------
  const stone = pbr('red_sandstone_wall', [1, 4], { tint: '#f2e8d8', ns: 1.5 }), iron = std(0x2a2c32, { m: 0.85, r: 0.35 }), wood = pbr('wood_planks_dirt', [1, 1], { tint: '#c08a50' });
  const TX = HALF + 1.5, TOP = 11, MID = 1.5, ZC = 2.55;
  for (const sx of [-1, 1]) { for (const sz of [-1, 1]) { scene.add(mesh(new THREE.BoxGeometry(1.6, TOP + 1, 1.6), stone, sx * TX, (TOP + 1) / 2 - 0.5, sz * 2.9)); scene.add(mesh(new THREE.ConeGeometry(1.25, 2.2, 4), std(sx < 0 ? 0xc8302a : 0x2a5ab8, { r: 0.6 }), sx * TX, TOP + 1.6, sz * 2.9).rotateY(Math.PI / 4)); }
    const arch = mesh(new THREE.BoxGeometry(1.4, 1.2, 7.4), stone, sx * TX, TOP - 1.2, 0); scene.add(arch); for (let k = -3; k <= 3; k++) scene.add(mesh(new THREE.BoxGeometry(1.5, 0.5, 0.6), stone, sx * TX, TOP - 0.35, k * 1.05));
    for (const sz of [-1, 1]) { const bn = clothBanner(sx < 0 ? '#c8202a' : '#2a5ab8', 1.1, 3.0); bn.position.set(sx * (TX - 0.82), TOP - 3.6, sz * 2.9); bn.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(bn); }
    for (const sz of [-1, 1]) { const back = new THREE.CatmullRomCurve3([V(sx * TX, TOP - 0.6, sz * ZC), V(sx * (TX + 4), 5, sz * ZC), V(sx * (TX + 8.5), 0.3, sz * ZC)]); scene.add(mesh(new THREE.TubeGeometry(back, 20, 0.09, 8), iron)); } }
  { const s = banner('GRUMBLETON', 6.4, 1.1, '#f6ead0', '#c8202a', null, '#8a5a20'); s.position.set(-TX - 0.75, TOP - 1.2, 0); s.rotation.y = -Math.PI / 2; scene.add(s); const s2 = s.clone(); s2.position.x = -TX + 0.75; s2.rotation.y = Math.PI / 2; scene.add(s2); }
  // deck pieces (instanced, re-posed every frame by setDeck)
  const NP = 64, PX = (i) => -HALF - 0.75 + (i + 0.5) * (2 * HALF + 1.5) / NP, plankGeo = new THREE.BoxGeometry((2 * HALF + 1.5) / NP - 0.03, 0.14, 4.5);
  const planks = new THREE.InstancedMesh(plankGeo, pbr('wood_planks_dirt', [0.3, 2], { tint: '#d8a060' }), NP); planks.castShadow = planks.receiveShadow = true; scene.add(planks);
  const rails = new THREE.InstancedMesh(new THREE.BoxGeometry((2 * HALF + 1.5) / NP, 0.12, 0.12), wood, NP * 2); rails.castShadow = true; scene.add(rails);
  const NPOST = 32, posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 1.05, 0.12), wood, NPOST * 2); posts.castShadow = true; scene.add(posts);
  const NCH = 40, chains = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.1, 1, 8), iron, NCH * 2), hangers = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 6), iron, NPOST * 2); chains.castShadow = true; scene.add(chains); scene.add(hangers);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = V(), P = V(), UP = V(0, 1, 0);
  const seg = (im, i, a, b, rad = 1) => { P.copy(a).add(b).multiplyScalar(0.5); const d = V().subVectors(b, a); Q.setFromUnitVectors(UP, d.clone().normalize()); S.set(rad, d.length(), rad); M.compose(P, Q, S); im.setMatrixAt(i, M); };
  const chainY = (x) => MID + (TOP - 0.6 - MID) * (x / TX) ** 2;
  W.deck = (x) => 0;            // vertical deck displacement at x (set by the story)
  W.roll = (x) => 0;            // sideways roll of the deck at x (radians)
  W.deckY = (x, z = 0) => (Math.abs(x) <= HALF + 0.75 ? W.deck(x) * Math.sin(Math.PI * (x + HALF + 0.75) / (2 * HALF + 1.5)) + z * Math.sin(W.roll(x)) : 0);
  W.updateBridge = () => {
    for (let i = 0; i < NP; i++) { const x = PX(i), y = W.deckY(x) - 0.07; P.set(x, y, 0); Q.setFromEuler(new THREE.Euler(W.roll(x), 0, 0)); S.set(1, 1, 1); M.compose(P, Q, S); planks.setMatrixAt(i, M);
      for (const [k, z] of [[0, -2.2], [1, 2.2]]) { P.set(x, W.deckY(x, z) + 1.0, z); M.compose(P, Q, S); rails.setMatrixAt(i * 2 + k, M); } }
    for (let i = 0; i < NPOST; i++) { const x = -HALF - 0.5 + (i + 0.5) * (2 * HALF + 1) / NPOST; for (const [k, z] of [[0, -2.2], [1, 2.2]]) { P.set(x, W.deckY(x, z) + 0.5, z); Q.setFromEuler(new THREE.Euler(W.roll(x), 0, 0)); S.set(1, 1, 1); M.compose(P, Q, S); posts.setMatrixAt(i * 2 + k, M);
      const cy = chainY(x) + 0.85 * W.deckY(x, z * 1.16); seg(hangers, i * 2 + k, V(x, W.deckY(x, z) + 1.0, z * 1.16), V(x, cy, z * 1.16)); } }
    for (let i = 0; i < NCH; i++) { const x0 = -TX + i * (2 * TX) / NCH, x1 = x0 + (2 * TX) / NCH; for (const [k, z] of [[0, -ZC], [1, ZC]]) seg(chains, i * 2 + k, V(x0, chainY(x0) + 0.85 * W.deckY(x0, z), z), V(x1, chainY(x1) + 0.85 * W.deckY(x1, z), z)); }
    for (const im of [planks, rails, posts, chains, hangers]) im.instanceMatrix.needsUpdate = true; };
  W.updateBridge();
  // parade dressing (shown from "So he throws a parade"): bunting along both rails, flags on the towers
  W.parade = []; for (const z of [-2.25, 2.25]) for (let k = 0; k < 4; k++) pennantRow(W.parade, V(-HALF + k * 7.5, 2.0, z), V(-HALF + (k + 1) * 7.5, 2.0, z), 10, 0.35, ['#e8302a', '#f2c63a', '#2a7ae8', '#4ab84a', '#ffffff']);
  // ---------- Grumbleton (west bank): colourful houses along the road, castle on the hill ----------
  const walls = ['#f2c45a', '#f29ac0', '#7ac06a', '#9ad0e8', '#f4e6cc', '#e8865a', '#c8a0e8'], roofs = ['#c8302a', '#2a5ab8', '#2a7a4a', '#8a3a2a', '#e8762a'];
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const x = -24 - i * 9.5; house(B, x, s * (9 + (i % 2) * 1.5), s < 0 ? 0 : Math.PI, { w: 7 + (i % 3), d: 6, h: 4.2 + (i % 3) * 1.2, wall: walls[(i + (s > 0 ? 3 : 0)) % 7], roof: roofs[(i + (s > 0 ? 2 : 0)) % 5], kind: ['plaster', 'siding', 'plaster', 'brick'][i % 4], shutter: ['#2a5ab8', '#c8302a', '#2a8a4a'][i % 3], seed: 10 + i * 2 + (s > 0 ? 1 : 0) }); }
  { const C = new THREE.Group(); C.position.set(-118, 0, -6); scene.add(C); W.castle = C; const cs = pbr('red_sandstone_wall', [5, 4], { tint: '#f0e6d6', ns: 1.5 });
    C.add(mesh(new THREE.CylinderGeometry(26, 32, 6, 28), grass, 0, 3, 0)); const keep = mesh(new THREE.BoxGeometry(14, 22, 14), cs, 0, 17, 0); C.add(keep);
    for (const [x, z] of [[-14, -14], [14, -14], [-14, 14], [14, 14]]) { C.add(mesh(new THREE.CylinderGeometry(3.4, 3.8, 20, 20), cs, x, 16, z)); C.add(mesh(new THREE.ConeGeometry(4.2, 7, 20), std((x + z) % 2 === 0 ? 0x2a5ab8 : 0xc8302a, { r: 0.55 }), x, 29.5, z));
      const fl = mesh(new THREE.PlaneGeometry(2.4, 1.3), std(0xe8302a, { side: THREE.DoubleSide }), x + 1.2, 34.5, z, false); C.add(fl); C.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 3, 6), iron, x, 34, z)); }
    for (const [x, z, w, d] of [[0, -14, 28, 2], [0, 14, 28, 2], [-14, 0, 2, 28], [14, 0, 2, 28]]) C.add(mesh(new THREE.BoxGeometry(w, 11, d), cs, x, 11.5, z));
    for (let k = -6; k <= 6; k++) for (const [ax, az] of [[k * 2, -14], [k * 2, 14]]) C.add(mesh(new THREE.BoxGeometry(1, 1.2, 2.2), cs, ax, 17.6, az));
    C.add(mesh(new THREE.ConeGeometry(10.5, 9, 4), std(0xc8302a, { r: 0.55 }), 0, 32.5, 0).rotateY(Math.PI / 4));
    for (const z of [-4, 4]) { const bn = clothBanner(z < 0 ? '#c8202a' : '#2a5ab8', 2.4, 6.5); bn.position.set(14 + 0.02 + 7.05 - 7, 15, z); bn.rotation.y = Math.PI / 2; C.add(bn); } }
  // ---------- east bank: meadow, the swing oak, a windmill, forest, snowy mountains ----------
  { const T = new THREE.Group(); T.position.set(34, 0, 14); scene.add(T); W.oak = T; const bark = pbr('wood_planks_dirt', [0.6, 2], { tint: '#6a4a2a' });
    T.add(mesh(new THREE.CylinderGeometry(0.8, 1.2, 7, 14), bark, 0, 3.5, 0)); const br = mesh(new THREE.CylinderGeometry(0.26, 0.45, 7.6, 10), bark, 3.6, 6.45, 0); br.rotation.z = Math.PI / 2 - 0.06; T.add(br);
    const leaf = std(0x4aa83a, { r: 0.8 }); for (const [x, y, z, s] of [[0, 9.5, 0, 4.4], [3.2, 8.6, 1.4, 3.2], [-2.8, 8.4, -1, 3.2], [1.2, 10.8, -2.2, 3], [4.6, 7.6, -1.2, 2.6], [-1, 8, 2.6, 2.8]]) T.add(mesh(new THREE.SphereGeometry(s, 16, 12), leaf, x, y, z));
    const SW = new THREE.Group(); SW.position.set(5.8, 6.15, 0); T.add(SW); W.swing = SW; for (const x of [-0.45, 0.45]) SW.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 4.6, 6), std(0xd8c08a), x, -2.3, 0)); SW.add(mesh(new THREE.BoxGeometry(1.1, 0.08, 0.5), bark, 0, -4.6, 0)); }
  { const Wm = new THREE.Group(); Wm.position.set(58, 0, -26); scene.add(Wm); Wm.add(mesh(new THREE.CylinderGeometry(2.2, 3.2, 10, 16), std(0xf4ecd8, { r: 0.7 }), 0, 5, 0)); Wm.add(mesh(new THREE.ConeGeometry(3.0, 3.4, 16), std(0xc8302a), 0, 11.7, 0));
    const sails = new THREE.Group(); sails.position.set(0, 10, 3.2); Wm.add(sails); W.sails = sails; for (let k = 0; k < 4; k++) { const a = mesh(new THREE.BoxGeometry(0.5, 6.5, 0.1), std(0xf6f0e0, { side: THREE.DoubleSide }), 0, 3.3, 0); const h = new THREE.Group(); h.rotation.z = k * Math.PI / 2; h.add(a); sails.add(h); } }
  forest(Array.from({ length: 70 }, (_, i) => { const e = i % 2; return [e ? 40 + r() * 90 : -60 - r() * 80, e ? -30 - r() * 90 : (r() > 0.5 ? 1 : -1) * (40 + r() * 60), 1.4 + r() * 1.2, i % 4, i, 0]; }));
  for (const [x, z, h, rr] of [[-160, -760, 170, 240], [190, -800, 210, 260], [560, -560, 160, 220], [-600, -600, 180, 240], [760, 80, 140, 200], [-760, 160, 130, 180]]) { scene.add(mesh(new THREE.ConeGeometry(rr, h, 22), pbr('aerial_rocks_02', [6, 4], { tint: '#9aa8b8' }), x, h / 2 - 2, z, false)); scene.add(mesh(new THREE.ConeGeometry(rr * 0.3, h * 0.3, 22), std(0xf6f8fc, { r: 0.5 }), x, h - h * 0.15 - 2, z, false)); }
  // ---------- props: haycarts, water bucket, ferry, BREAK STEP sign ----------
  W.carts = Array.from({ length: 10 }, () => { const c = haycart(); scene.add(c); return c; });
  W.bucket = new THREE.Group(); { { const bm = pbr('wood_planks_dirt', [1, 0.4], { tint: '#9a6a3a' }); bm.side = THREE.DoubleSide; W.bucket.add(mesh(new THREE.CylinderGeometry(0.26, 0.21, 0.42, 18, 1, true), bm, 0, 0.21, 0)); W.bucket.add(mesh(new THREE.TorusGeometry(0.26, 0.02, 6, 24), std(0x3a3e46, { m: 0.8 }), 0, 0.4, 0).rotateX(Math.PI / 2)); } const wat = mesh(new THREE.CircleGeometry(0.24, 24), new THREE.MeshStandardMaterial({ color: 0x5ab8e8, roughness: 0.05, metalness: 0.1 }), 0, 0.38, 0, false); wat.rotation.x = -Math.PI / 2; W.bucket.add(wat); W.bucketWater = wat;
    const ring = mesh(new THREE.RingGeometry(0.06, 0.08, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }), 0, 0.385, 0, false); ring.rotation.x = -Math.PI / 2; W.bucket.add(ring); W.ripple = ring; } scene.add(W.bucket);
  W.ferry = new THREE.Group(); { const hull = mesh(new THREE.BoxGeometry(3.6, 0.5, 1.8), pbr('wood_planks_dirt', [2, 1], { tint: '#a87a48' }), 0, 0.05, 0); W.ferry.add(hull); for (const s of [-1, 1]) W.ferry.add(mesh(new THREE.BoxGeometry(3.6, 0.3, 0.1), pbr('wood_planks_dirt', [2, 0.3], { tint: '#c8302a' }), 0, 0.4, s * 0.9));
    const roof = mesh(new THREE.BoxGeometry(1.6, 0.06, 1.9), std(0xf4e6c8, { side: THREE.DoubleSide }), 0.6, 1.9, 0); W.ferry.add(roof); for (const [x, z] of [[-0.1, -0.85], [-0.1, 0.85], [1.3, -0.85], [1.3, 0.85]]) W.ferry.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6), std(0x6a4a2a), x, 1.1, z));
    const sg = banner('FERRY', 1.2, 0.34, '#f6ead0', '#2a5ab8', null, '#2a5ab8'); sg.position.set(0.6, 2.15, 0); W.ferry.add(sg); } scene.add(W.ferry);
  W.breakSign = new THREE.Group(); { const s = banner('BREAK STEP!', 2.4, 0.8, '#f6d84a', '#2a1810', 'ON THE BRIDGE', '#2a1810'); s.position.y = 2.2; W.breakSign.add(s); W.breakSign.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.2, 8), std(0x6a4a2a), 0, 1.1, -0.05)); } W.breakSign.position.set(-HALF - 4.4, 0.4, -3.4); scene.add(W.breakSign);
  B.flush(scene); return W;
}
