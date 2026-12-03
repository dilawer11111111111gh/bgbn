// THE COBRA EFFECT — sets. (1) a sunny old-town SQUARE: the governor's hall with a balcony + the reward poster, the clerk's payout table,
// houses with doors that open, backyards full of snake baskets behind the south row. (2) the snake farmer's HOUSE interior (at x = HX).
import * as THREE from 'three';
import { scene, V, std, mesh } from '../../web/realkit.js';
import { Kit2, facade, barrel, crate, lamp, TEX } from './town.js';
export const HX = 200;   // the house interior lives here
export const GOV = { x: 0, zf: -9 };   // governor's hall front
const cvTex = (w, h, fn, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
export const canvasTex = cvTex;
let _s = 11; const rnd = () => { _s = (_s * 16807) % 2147483647; return _s / 2147483647; };

export function buildWorld() {
  const W = {}; const before = new Set(scene.children);
  // ---------------- ground: warm painted cobbles ----------------
  const cob = cvTex(1024, 1024, (g, w, h) => { g.fillStyle = '#b89c7a'; g.fillRect(0, 0, w, h); for (let r = 0; r < 22; r++) for (let c = 0; c < 18; c++) { const x = c * 58 + (r % 2) * 29 + rnd() * 8, y = r * 48 + rnd() * 6, ww = 46 + rnd() * 10, hh = 36 + rnd() * 6;
      const k = 0.85 + rnd() * 0.3; g.fillStyle = `rgb(${Math.round(196 * k)},${Math.round(176 * k)},${Math.round(146 * k)})`; g.beginPath(); g.roundRect(x, y, ww, hh, 14); g.fill(); g.fillStyle = 'rgba(255,255,240,0.22)'; g.beginPath(); g.roundRect(x + 5, y + 4, ww - 14, 9, 5); g.fill();
      g.strokeStyle = 'rgba(80,60,40,0.35)'; g.lineWidth = 3; g.beginPath(); g.roundRect(x, y, ww, hh, 14); g.stroke(); } }, [14, 14]);
  const ground = mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshStandardMaterial({ map: cob, roughness: 0.92 }), 0, 0, 2, false); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  // ---------------- facades (oldtown kit, painted) ----------------
  const K = new Kit2(scene);
  [['brick', '#b65a34'], ['brick2', '#c98a52'], ['brick3', '#9a4a36'], ['brick4', '#d8b48a'], ['brick5', '#8f6a5a'], ['brick6', '#6a8aa8']].forEach(([k, c], i) => K.mat(k, { map: TEX.bricks(c, '#ecd6b0', 3 + i), uv: 1.15 }));
  K.mat('trim', { color: 0xf3ead6 }); K.mat('trim2', { color: 0xe9d29a }); K.mat('trim3', { color: 0xdfe6e8 }); K.mat('reveal', { color: 0xcfc2a6 }); K.mat('roof', { color: 0x8a3a2a });
  K.mat('shut', { map: TEX.slats('#2f6b3a'), local: true }); K.mat('shut2', { map: TEX.slats('#2c4f7a'), local: true }); K.mat('shut3', { map: TEX.slats('#8a2f2a'), local: true });
  K.mat('glassD', { map: TEX.glass(false), local: true }); K.mat('glassL', { map: TEX.glass(true), local: true, emis: 0.3 }); K.mat('curtain', { color: 0xc23a33 }); K.mat('curtain2', { color: 0xe2b34a });
  K.mat('doorDark', { color: 0x1e140e }); K.mat('door', { color: 0x1e140e }); K.mat('crate', { map: TEX.planks('#c08a4c', 4, 4), uv: 0.6 }); K.mat('crateEdge', { color: 0x8a5a2c }); K.mat('goods', { color: 0xd9b060 });
  K.mat('awning', { map: TEX.stripes('#c8342a', '#f3e6c8'), local: true }); K.mat('awning2', { map: TEX.stripes('#2d6a4a', '#f3e6c8'), local: true }); K.mat('awning3', { map: TEX.stripes('#2c4f7a', '#f3e6c8'), local: true });
  K.mat('pot', { color: 0x8a4a2a }); K.mat('flower', { color: 0xe8507a }); K.mat('barrel', { map: TEX.planks('#9a6434', 8, 8), local: true }); K.mat('hoop', { color: 0x3a3030 }); K.mat('barrelTop', { color: 0x8a5a2e });
  K.mat('iron', { color: 0x2a2a30 }); K.mat('lampGlass', { color: 0xffd98a, emis: 0.8 }); K.mat('tile', { map: TEX.planks('#8a3a26', 21, 10), uv: 1.2 });
  K.mat('signGov', { map: TEX.sign('GOVERNOR', '#26365e', '#f4d27a'), local: true }); K.mat('signBake', { map: TEX.sign('BAKERY', '#7a2a24', '#f6e2b0'), local: true }); K.mat('signPost', { map: TEX.sign('POST', '#2d5a34', '#f4d27a'), local: true });
  K.mat('signHotel', { map: TEX.sign('HOTEL', '#f2e8d2', '#8a2418'), local: true }); K.mat('signTail', { map: TEX.sign('TAILOR', '#5a3018', '#f4d27a'), local: true });
  const NORTH = [[-17.5, 8, 3, 'brick2', 'shut2', null, 'awning2'], [-8.6, 8.4, 3, 'brick', 'shut', 'signBake', 'awning'], [0, 9, 3, 'brick4', 'shut3', 'signGov', null], [9, 8.4, 3, 'brick3', 'shut', 'signPost', 'awning3'], [17.8, 8, 4, 'brick5', 'shut2', null, 'awning']];
  const SOUTH = [[-16.5, 8, 3, 'brick3', 'shut2', 'signTail', 'awning'], [-7.8, 8, 2, 'brick2', 'shut', null, 'awning2'], [1, 8.4, 3, 'brick6', 'shut3', 'signHotel', 'awning3'], [9.6, 7.6, 2, 'brick4', 'shut2', null, null], [18.2, 8.4, 3, 'brick5', 'shut', null, 'awning2']];
  W.doors = []; W.backyards = [];
  const houseBody = (x, zf, face, w, H, br) => { const d0 = 0.5, dep = 7.5; const zc = zf - face * (d0 + dep / 2); K.box(br, w - 0.05, H, dep, x, 0.25 + H / 2, zc);
    const sh = new THREE.Shape(); sh.moveTo(-w / 2 - 0.35, 0); sh.lineTo(w / 2 + 0.35, 0); sh.lineTo(0, 2.0); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: dep + 0.6, bevelEnabled: false }); g.translate(0, 0, -(dep + 0.6) / 2);
    K.add('tile', g, x, 0.25 + H, zc); };
  const door = (x, zf, face) => { const G = new THREE.Group(); G.position.set(x, 0.37, zf + face * 0.075); scene.add(G); const mat = new THREE.MeshStandardMaterial({ map: TEX.planks('#7a4a26', 9 + W.doors.length, 3), roughness: 0.8 });
    const leaves = [-1, 1].map((sd) => { const P = new THREE.Group(); P.position.set(sd * 0.5, 0, 0); G.add(P); const L = mesh(new THREE.BoxGeometry(0.5, 1.95, 0.06), mat, -sd * 0.25, 0.98, 0); P.add(L); P.add(mesh(new THREE.SphereGeometry(0.035, 8, 6), std(0xd8b04a, { m: 0.8, r: 0.3 }), -sd * 0.42, 1.0, face * 0.05)); return P; });
    W.doors.push({ G, leaves, x, zf, face }); };
  NORTH.forEach(([x, w, fl, br, sh, sg, aw], i) => { facade(K, { x, zf: -9, w, floors: fl, brick: br, shut: sh, sign: sg, seed: 10 + i, cols: Math.round(w / 3), trim: i % 2 ? 'trim2' : 'trim', curtain: i % 2 ? 'curtain2' : 'curtain', awning: aw, balcony: i === 2 }); houseBody(x, -9, 1, w, fl * 2.6 + 0.8, br); door(x, -9, 1); });
  SOUTH.forEach(([x, w, fl, br, sh, sg, aw], i) => { facade(K, { x, zf: 12, face: -1, w, floors: fl, brick: br, shut: sh, sign: sg, seed: 40 + i, cols: Math.round(w / 3), trim: i % 2 ? 'trim' : 'trim3', curtain: i % 2 ? 'curtain' : 'curtain2', awning: aw }); houseBody(x, 12, -1, w, fl * 2.6 + 0.8, br); door(x, 12, -1); });
  W.manDoor = W.doors.find((d) => d.x === 9.6);
  // far rooftops / hills for depth at both open ends
  for (const sx of [-1, 1]) for (let k = 0; k < 6; k++) { const x = sx * (28 + k * 5), z = -12 + k * 5.5, h = 6 + rnd() * 5; K.box(['brick2', 'brick4', 'brick6', 'brick'][k % 4], 5, h, 5, x, h / 2, z); const sh = new THREE.Shape(); sh.moveTo(-2.8, 0); sh.lineTo(2.8, 0); sh.lineTo(0, 1.8); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: 5.4, bevelEnabled: false }); g.translate(0, 0, -2.7); K.add('tile', g, x, h, z); }
  // props in the square
  barrel(K, -2.3, 0, 1.2, 1.0); barrel(K, -3.0, 0, 1.7, 1.0); barrel(K, 5.5, 0, -6.2, 1); crate(K, 6.2, 0, -6.6, 0.7, 0.3); crate(K, -6, 0, -6.8, 0.8, 0.2); crate(K, -6.7, 0, -6.4, 0.6, 0.6);
  for (const [x, z] of [[-11, 9.5], [11, -6.5], [-11, -6.5], [12, 9.5]]) lamp(K, x, 0, z);
  K.finish();
  // ---------------- the governor's balcony: the reward poster (unrolls / is stamped / torn in half) ----------------
  const posterTex = cvTex(768, 512, (g, w, h) => { g.fillStyle = '#f4e8c8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a4a22'; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#8a2418'; g.font = 'bold 74px serif'; g.textAlign = 'center'; g.fillText('REWARD!', w / 2, 100); g.fillStyle = '#2a1810'; g.font = 'bold 60px serif'; g.fillText('1 DEAD COBRA', w / 2, 210); g.font = 'bold 70px serif'; g.fillText('=', w / 2, 280);
    g.fillStyle = '#c8901a'; g.beginPath(); g.arc(w / 2 - 170, 380, 52, 0, 7); g.fill(); g.strokeStyle = '#7a5a10'; g.lineWidth = 8; g.stroke(); g.fillStyle = '#2a1810'; g.font = 'bold 60px serif'; g.fillText('1 GOLD COIN', w / 2 + 50, 400); });
  W.poster = new THREE.Group(); W.poster.position.set(0, 3.98, -7.93); scene.add(W.poster);
  const halves = [0, 1].map((k) => { const geo = new THREE.PlaneGeometry(1.2, 1.6); geo.translate(0, -0.8, 0); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, k * 0.5 + uv.getX(i) * 0.5);
    const P = new THREE.Group(); P.position.x = (k - 0.5) * 1.2; W.poster.add(P); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: posterTex, roughness: 0.9, side: THREE.DoubleSide })); P.add(m); return P; });
  W.posterHalves = halves;
  W.stamp = mesh(new THREE.PlaneGeometry(1.9, 0.6), new THREE.MeshBasicMaterial({ map: cvTex(512, 160, (g, w, h) => { g.strokeStyle = '#d8202a'; g.lineWidth = 14; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = '#d8202a'; g.font = 'bold 96px sans-serif'; g.textAlign = 'center'; g.fillText('CANCELLED', w / 2, 116); }), transparent: true, toneMapped: false }), 0, -0.85, 0.02, false);
  W.stamp.rotation.z = 0.2; W.poster.add(W.stamp);
  // the bills: a scroll that unrolls from the balcony down to the street and on toward the camera
  const billTex = cvTex(256, 1024, (g, w, h) => { g.fillStyle = '#fbf6e8'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a1810'; g.font = '22px serif'; for (let y = 40; y < h; y += 34) { g.fillText('cobra ......', 20, y); g.fillStyle = '#8a2418'; g.fillText((1 + Math.floor(rnd() * 9)) + ' coin', 160, y); g.fillStyle = '#2a1810'; } }, [1, 6]);
  W.billV = mesh(new THREE.PlaneGeometry(0.7, 1), new THREE.MeshStandardMaterial({ map: billTex, roughness: 0.9, side: THREE.DoubleSide }), 0.6, 0, -7.9, false); W.billV.geometry.translate(0, -0.5, 0); scene.add(W.billV);
  W.billH = mesh(new THREE.PlaneGeometry(0.7, 1), new THREE.MeshStandardMaterial({ map: billTex.clone(), roughness: 0.9, side: THREE.DoubleSide }), 0.6, 0.02, -7.9, false); W.billH.geometry.translate(0, 0.5, 0); W.billH.rotation.x = -Math.PI / 2; W.billH.material.map.needsUpdate = true; scene.add(W.billH);
  // ---------------- the clerk's payout table: coins, ledger, a calendar on an easel, and (at the end) the book ----------------
  const T = new THREE.Group(); T.position.set(0, 0, -5.0); scene.add(T); W.table = T; const wood = new THREE.MeshStandardMaterial({ map: TEX.planks('#a8743e', 6, 6), roughness: 0.8 });
  T.add(mesh(new THREE.BoxGeometry(2.6, 0.08, 1.0), wood, 0, 0.95, 0)); for (const [x, z] of [[-1.2, -0.42], [1.2, -0.42], [-1.2, 0.42], [1.2, 0.42]]) T.add(mesh(new THREE.BoxGeometry(0.08, 0.95, 0.08), wood, x, 0.47, z));
  T.add(mesh(new THREE.BoxGeometry(2.64, 0.5, 0.02), std(0x8a2418, { r: 0.9 }), 0, 0.72, 0.51));
  const gold = std(0xe8b83a, { m: 0.75, r: 0.3 }); W.coinStacks = []; for (const [x, n] of [[-0.9, 6], [-0.6, 9], [0.75, 4], [1.0, 7]]) { const S = new THREE.Group(); S.position.set(x, 0.99, 0.1); T.add(S); for (let k = 0; k < n; k++) S.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.025, 18), gold, (k % 2) * 0.004, k * 0.026, 0)); W.coinStacks.push(S); }
  T.add(mesh(new THREE.BoxGeometry(0.6, 0.05, 0.42), std(0xf4ecd4, { r: 0.9 }), 0.15, 1.0, 0.0)); T.add(mesh(new THREE.BoxGeometry(0.62, 0.03, 0.44), std(0x5a2a1a), 0.15, 0.98, 0.0));
  W.book = new THREE.Group(); W.book.position.set(-0.25, 0.99, 0.12); T.add(W.book); W.book.visible = false;
  W.book.add(mesh(new THREE.BoxGeometry(0.9, 0.12, 0.65), std(0xf4ecd4, { r: 0.9 }), 0, 0.06, 0));
  { const cov = mesh(new THREE.PlaneGeometry(0.92, 0.67), new THREE.MeshStandardMaterial({ map: cvTex(640, 480, (g, w, h) => { g.fillStyle = '#2a5a3a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8c860'; g.lineWidth = 10; g.strokeRect(20, 20, w - 40, h - 40); g.fillStyle = '#f4e6b8'; g.font = 'bold 64px serif'; g.textAlign = 'center'; g.fillText('THE', w / 2, 150); g.font = 'bold 92px serif'; g.fillText('COBRA', w / 2, 260); g.fillText('EFFECT', w / 2, 370); }), roughness: 0.7 }), 0, 0.125, 0, false); cov.rotation.x = -Math.PI / 2; W.book.add(cov); }
  W.easel = new THREE.Group(); W.easel.position.set(2.3, 0, -5.7); W.easel.rotation.y = -0.35; scene.add(W.easel); for (const sx of [-1, 1]) { const l = mesh(new THREE.BoxGeometry(0.06, 2.0, 0.06), wood, sx * 0.42, 1.0, 0); l.rotation.z = sx * 0.12; W.easel.add(l); }
  W.easel.add(mesh(new THREE.BoxGeometry(1.0, 1.0, 0.05), wood, 0, 1.55, 0.02));
  W.calPages = ['MON 1', 'MON 8', 'MON 15', 'MON 22', 'MON 29'].map((txt, i) => { const m = mesh(new THREE.PlaneGeometry(0.86, 0.86), new THREE.MeshStandardMaterial({ map: cvTex(256, 256, (g, w, h) => { g.fillStyle = '#fbf6e8'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8302a'; g.fillRect(0, 0, w, 60); g.fillStyle = '#fff'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.fillText('WEEK', w / 2, 44); g.fillStyle = '#2a1810'; g.font = 'bold 72px serif'; g.fillText(txt, w / 2, 170); }), roughness: 0.9, side: THREE.DoubleSide }), 0, 1.55, 0.06 + (4 - i) * 0.004, false); W.easel.add(m); return m; });
  // ---------------- props the story uses in the square ----------------
  W.basket = new THREE.Group(); W.basket.position.set(-0.9, 0, 0.8); scene.add(W.basket); { const bt = new THREE.MeshStandardMaterial({ map: TEX.planks('#c8a060', 31, 10), roughness: 0.9, side: THREE.DoubleSide }); W.basket.add(mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.5, 20, 1, true), bt, 0, 0.25, 0)); W.basket.add(mesh(new THREE.CircleGeometry(0.34, 20).rotateX(-Math.PI / 2), std(0x2a1a10), 0, 0.02, 0)); }
  W.pot = new THREE.Group(); W.pot.position.set(3.6, 0, -1.6); scene.add(W.pot); { const clay = std(0xa8522e, { r: 0.75 }); const prof = [[0.0, 0], [0.22, 0.02], [0.34, 0.16], [0.38, 0.34], [0.32, 0.52], [0.22, 0.62], [0.24, 0.68], [0.0, 0.68]].map(([r, y]) => new THREE.Vector2(r, y)); W.pot.add(mesh(new THREE.LatheGeometry(prof, 28), clay, 0, 0, 0)); W.pot.add(mesh(new THREE.TorusGeometry(0.235, 0.03, 8, 28).rotateX(Math.PI / 2), std(0x8a3e22, { r: 0.7 }), 0, 0.68, 0)); W.pot.add(mesh(new THREE.TorusGeometry(0.37, 0.018, 6, 28).rotateX(Math.PI / 2), std(0xe8c88a, { r: 0.7 }), 0, 0.36, 0)); }
  W.potLid = mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 24), std(0x7a3a1e), 0, 0.71, 0); W.pot.add(W.potLid); W.potLid.add(mesh(new THREE.SphereGeometry(0.05, 10, 8), std(0x7a3a1e), 0, 0.04, 0));
  W.coin = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.025, 24), gold, 0, -9, 0, false); W.coin.rotation.x = Math.PI / 2; scene.add(W.coin);
  W.coins = Array.from({ length: 14 }, () => { const c = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.022, 18), gold, 0, -9, 0, false); scene.add(c); return c; });
  W.sackDrop = new THREE.Group(); scene.add(W.sackDrop); W.sackDrop.visible = false; { const bur = std(0x5e3f1e, { r: 1 }); const sk = mesh(new THREE.SphereGeometry(0.27, 18, 14), bur, 0, 0.22, 0); sk.scale.set(1.1, 0.85, 0.95); W.sackDrop.add(sk); const nk = mesh(new THREE.CylinderGeometry(0.06, 0.11, 0.16, 12), bur, 0, 0.47, 0); W.sackDrop.add(nk); W.sackDrop.add(mesh(new THREE.TorusGeometry(0.065, 0.02, 6, 16).rotateX(Math.PI / 2), std(0x4a2a1a), 0, 0.45, 0)); }
  // backyards behind the south row: fences, sheds, snake baskets ("SNAKE FARM")
  { const yard = mesh(new THREE.PlaneGeometry(60, 16), new THREE.MeshStandardMaterial({ map: cvTex(512, 256, (g, w, h) => { g.fillStyle = '#8aa85a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(60,90,30,0.25)' : 'rgba(200,220,140,0.2)'; g.fillRect(rnd() * w, rnd() * h, 3, 6); } }, [6, 2]), roughness: 0.95 }), 0, 0.01, 27, false); yard.rotation.x = -Math.PI / 2; scene.add(yard);
    const fence = new THREE.MeshStandardMaterial({ map: TEX.planks('#b08050', 17, 4), roughness: 0.9 }), bask = new THREE.MeshStandardMaterial({ map: TEX.planks('#c8a060', 32, 10), roughness: 0.9, side: THREE.DoubleSide });
    const farmSign = cvTex(512, 160, (g, w, h) => { g.fillStyle = '#f4e8c8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#5a3018'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#2d5a34'; g.font = 'bold 66px serif'; g.textAlign = 'center'; g.fillText('SNAKE FARM', w / 2, 104); });
    for (const x of [-20, -12, -4, 4, 12, 20]) { for (let k = 0; k < 8; k++) scene.add(mesh(new THREE.BoxGeometry(0.12, 1.0, 0.04), fence, x - 3.6 + k * 1.0, 0.5, 21)); scene.add(mesh(new THREE.BoxGeometry(7.6, 0.08, 0.06), fence, x, 0.75, 21.02));
      const sg = mesh(new THREE.PlaneGeometry(1.6, 0.5), new THREE.MeshStandardMaterial({ map: farmSign, roughness: 0.9 }), x + 1.5, 1.2, 21.06, false); scene.add(sg);
      for (let k = 0; k < 5; k++) { const bx = x - 2.8 + k * 1.4, bz = 23 + (k % 2) * 2.2; const B = mesh(new THREE.CylinderGeometry(0.45, 0.38, 0.55, 18, 1, true), bask, bx, 0.28, bz); scene.add(B); W.backyards.push(V(bx, 0.2, bz)); } } }
  W.sky = null;
  // ---------------- THE HOUSE (interior) ----------------
  const H = new THREE.Group(); H.position.set(HX, 0, 0); scene.add(H); W.house = H;
  const plaster = new THREE.MeshStandardMaterial({ map: cvTex(512, 512, (g, w, h) => { g.fillStyle = '#e8d8b8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '160,130,90' : '255,250,235'},0.08)`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 20 + rnd() * 50, 10 + rnd() * 30, rnd() * 3, 0, 7); g.fill(); } }, [3, 1]), roughness: 0.95 });
  const floorW = new THREE.MeshStandardMaterial({ map: TEX.planks('#9a6a3a', 14, 8), roughness: 0.85 }); floorW.map.repeat.set(3, 3); floorW.map.wrapS = floorW.map.wrapT = THREE.RepeatWrapping;
  const wain = new THREE.MeshStandardMaterial({ map: TEX.planks('#7a4e2a', 13, 6), roughness: 0.85 }); wain.map.rotation = Math.PI / 2;
  { const f = mesh(new THREE.PlaneGeometry(8, 9.5), floorW, 0, 0, 0, false); f.rotation.x = -Math.PI / 2; H.add(f); }
  H.add(mesh(new THREE.BoxGeometry(8, 3.3, 0.2), plaster, 0, 1.65, -4.6)); H.add(mesh(new THREE.BoxGeometry(8, 1.0, 0.06), wain, 0, 0.5, -4.47));
  H.add(mesh(new THREE.BoxGeometry(0.2, 3.3, 9.5), plaster, -4, 1.65, 0)); H.add(mesh(new THREE.BoxGeometry(0.06, 1.0, 9.5), wain, -3.87, 0.5, 0));
  // right wall with a window opening (z -0.3 .. 0.9, y 1.05 .. 2.15)
  for (const [z0, z1] of [[-4.75, -0.3], [0.9, 4.75]]) H.add(mesh(new THREE.BoxGeometry(0.2, 3.3, z1 - z0), plaster, 4, 1.65, (z0 + z1) / 2));
  H.add(mesh(new THREE.BoxGeometry(0.2, 1.05, 1.2), plaster, 4, 0.525, 0.3)); H.add(mesh(new THREE.BoxGeometry(0.2, 1.15, 1.2), plaster, 4, 2.725, 0.3)); H.add(mesh(new THREE.BoxGeometry(0.06, 1.0, 9.5), wain, 3.87, 0.5, 0));
  for (const [y, h] of [[1.05, 0.08], [2.15, 0.08]]) H.add(mesh(new THREE.BoxGeometry(0.3, h, 1.32), std(0xf3ead6), 3.95, y, 0.3));
  // the neighbour's house across the alley + his window
  H.add(mesh(new THREE.BoxGeometry(0.4, 4, 8), new THREE.MeshStandardMaterial({ map: TEX.bricks('#c98a52', '#ecd6b0', 8), roughness: 0.9 }), 7.0, 2, 0.3)); H.children[H.children.length - 1].material.map.repeat.set(2, 1.2);
  H.add(mesh(new THREE.BoxGeometry(0.1, 1.15, 1.25), std(0x2a1e18), 6.8, 1.6, 0.3)); H.add(mesh(new THREE.BoxGeometry(0.14, 0.1, 1.45), std(0xf3ead6), 6.78, 1.0, 0.3)); H.add(mesh(new THREE.BoxGeometry(0.14, 0.1, 1.45), std(0xf3ead6), 6.78, 2.2, 0.3));
  W.neighbourSpot = V(HX + 6.7, 0.15, 0.3);
  // bed (with a dark gap underneath), kitchen hearth with pots, crate, door + shoes, table + coin jar
  const frame = new THREE.MeshStandardMaterial({ map: TEX.planks('#8a5a30', 19, 4), roughness: 0.8 });
  { const B = new THREE.Group(); B.position.set(-2.1, 0, -3.5); H.add(B); W.bed = B; for (const [x, z] of [[-1.1, -0.65], [1.1, -0.65], [-1.1, 0.65], [1.1, 0.65]]) B.add(mesh(new THREE.BoxGeometry(0.1, 0.42, 0.1), frame, x, 0.21, z));
    B.add(mesh(new THREE.BoxGeometry(2.3, 0.12, 1.45), frame, 0, 0.46, 0)); B.add(mesh(new THREE.BoxGeometry(2.2, 0.2, 1.38), std(0xf2ecdc, { r: 0.95 }), 0, 0.62, 0));
    B.add(mesh(new THREE.BoxGeometry(1.6, 0.06, 1.42), new THREE.MeshStandardMaterial({ map: cvTex(256, 256, (g, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = ['#c8402a', '#2c6a8a', '#e8b84a', '#4a8a4a'][(i + j * 2) % 4]; g.fillRect(i * 64, j * 64, 64, 64); g.strokeStyle = '#f6f0e0'; g.lineWidth = 4; g.setLineDash([8, 6]); g.strokeRect(i * 64 + 4, j * 64 + 4, 56, 56); } }), roughness: 0.95 }), 0.3, 0.74, 0));
    B.add(mesh(new THREE.BoxGeometry(0.5, 0.18, 1.0), std(0xfbf8f0, { r: 0.95 }), -0.82, 0.82, 0)); B.add(mesh(new THREE.BoxGeometry(0.1, 1.2, 1.5), frame, -1.18, 0.6, 0)); }
  { const brick = new THREE.MeshStandardMaterial({ map: TEX.bricks('#b65a34', '#ecd6b0', 5), roughness: 0.9 }); brick.map.repeat.set(1.2, 0.8); H.add(mesh(new THREE.BoxGeometry(1.6, 0.9, 1.0), brick, 2.6, 0.45, -3.9));
    H.add(mesh(new THREE.BoxGeometry(1.7, 0.06, 1.08), std(0x3a3030), 2.6, 0.92, -3.9)); W.kpots = [[2.2, 0.32, 0.26], [3.0, 0.26, 0.2]].map(([x, r, h]) => { const P = new THREE.Group(); P.position.set(x, 0.95, -3.85); H.add(P); P.add(mesh(new THREE.CylinderGeometry(r, r * 0.9, h, 20, 1, true), std(0x4a4a52, { m: 0.6, r: 0.4, side: THREE.DoubleSide }), 0, h / 2, 0)); P.add(mesh(new THREE.CircleGeometry(r * 0.95, 20).rotateX(-Math.PI / 2), std(0x1a1a1e), 0, h * 0.6, 0)); return P; });
    for (let k = 0; k < 2; k++) { H.add(mesh(new THREE.BoxGeometry(1.6, 0.05, 0.3), frame, 2.6, 1.6 + k * 0.5, -4.35)); for (let j = 0; j < 4; j++) H.add(mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.22, 12), std([0xb8643a, 0x4a7a9a, 0xe8d8a8, 0x8a4a2a][(j + k) % 4], { r: 0.7 }), 2.0 + j * 0.4, 1.74 + k * 0.5, -4.35)); } }
  { const C = new THREE.Group(); C.position.set(0.3, 0, -1.2); H.add(C); W.crate = C; const cw = new THREE.MeshStandardMaterial({ map: TEX.planks('#c08a4c', 4, 4), roughness: 0.85 }); C.add(mesh(new THREE.BoxGeometry(1.0, 0.8, 0.8), cw, 0, 0.4, 0));
    W.crateLid = new THREE.Group(); W.crateLid.position.set(0, 0.8, -0.4); C.add(W.crateLid); W.crateLid.add(mesh(new THREE.BoxGeometry(1.04, 0.06, 0.84), cw, 0, 0.03, 0.42)); C.add(mesh(new THREE.BoxGeometry(0.9, 0.02, 0.7), std(0x1a120c), 0, 0.79, 0)); }
  { H.add(mesh(new THREE.BoxGeometry(0.08, 2.2, 1.1), std(0x5a3a22), -3.86, 1.1, 2.4)); H.add(mesh(new THREE.BoxGeometry(0.12, 2.35, 1.3), std(0xf3ead6), -3.9, 1.17, 2.4));
    W.shoes = [0, 1].map((k) => { const S = new THREE.Group(); S.position.set(-3.2, 0, 3.15 + k * 0.32); H.add(S); const lea = std(0x4a2a16, { r: 0.45 }); const toe = mesh(new THREE.SphereGeometry(0.1, 14, 10), lea, 0.13, 0.07, 0); toe.scale.set(1.5, 0.75, 0.9); S.add(toe); S.add(mesh(new THREE.BoxGeometry(0.26, 0.12, 0.17), lea, -0.02, 0.06, 0)); S.add(mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.3, 14, 1, true), std(0x4a2a16, { r: 0.45, side: THREE.DoubleSide }), -0.1, 0.24, 0)); S.add(mesh(new THREE.CircleGeometry(0.08, 14).rotateX(-Math.PI / 2), std(0x120a06), -0.1, 0.36, 0)); S.add(mesh(new THREE.BoxGeometry(0.3, 0.025, 0.18), std(0x1a120c), 0.03, 0.012, 0)); return S; }); }
  { const Tb = new THREE.Group(); Tb.position.set(1.6, 0, 1.6); H.add(Tb); Tb.add(mesh(new THREE.BoxGeometry(1.2, 0.06, 0.8), frame, 0, 0.8, 0)); for (const [x, z] of [[-0.5, -0.32], [0.5, -0.32], [-0.5, 0.32], [0.5, 0.32]]) Tb.add(mesh(new THREE.BoxGeometry(0.06, 0.8, 0.06), frame, x, 0.4, z));
    W.jar = mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.34, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xcfe8f0, roughness: 0.1, transparent: true, opacity: 0.45, side: THREE.DoubleSide }), 0.1, 1.0, 0); Tb.add(W.jar); Tb.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 20), std(0x8a5a30), 0.1, 1.18, 0)); }
  W.houseLight = new THREE.PointLight(0xffd8a0, 18, 12, 1.6); W.houseLight.position.set(HX + 0.5, 2.8, 0.5); scene.add(W.houseLight);
  W.egg = null;
  // what Blender may bake (static) vs. what moves / lights / is glass (stays live in three.js)
  const DYN = new Set(); const addDyn = (o) => o && o.traverse((c) => DYN.add(c));
  W.doors.forEach((d) => addDyn(d.G)); [W.poster, W.billV, W.billH, W.coin, W.sackDrop, W.book, W.potLid, W.crateLid, W.jar, W.houseLight, ...W.coins, ...W.calPages].forEach(addDyn);
  W.bakeable = []; for (const o of scene.children) { if (before.has(o)) continue; o.traverse((c) => { if ((c.isMesh && !c.isInstancedMesh) && !DYN.has(c)) W.bakeable.push(c); }); }
  return W;
}
