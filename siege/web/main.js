// SIEGE — 20 s clip (user's own voice, first 18.5 s of the trebuchet story), built the kit's way:
// SET SHEET -> wire / clay / material / light -> 15 movers -> one gag per sentence -> 3-beat acting -> slow camera (>=16 f moves, <=2 deg/frame).
// Set sheet:  A field + dirt road + grass   B Grimhold Castle on its hill (walls, 4 towers, keep, gate, 5 waving flags, guards)
//             C King Bramblewick's camp (striped tents, king's red tent, campfire + smoke, barrels, hay, weapon rack, banners, fence)
//             D the giant traction catapult (frame, wheels, arm, sling, 3 ropes)   E the carpenter's corner (bench, planks, strange frame, box of rocks)
//             Light: warm sun 35 deg + blue sky fill + contact shadows, haze; sky = real photo HDRI (Poly Haven) drifting.
//             Movers: flags x5, banners x4, pennants, campfire, smoke, birds x8, grass, butterflies, clouds, guards, dust, sawdust, wheels, ropes, rock.
import * as THREE from 'three';
import { R as REN, scene, cam, sun, hemi, V, std, mesh, sky, ready, makeComposer, Burst, pbr, loadModels, place } from '../../web/realkit.js';
import { makeRenderer } from '../../web/studio.js';
import { CharRig, keys, faceAt, EASE } from '../../web/crig.js';
import { Card, CARD, inkHulls, makeLip } from '../../web/cardlit.js';
import { ENERGY } from './energy.js';
import WORDS from './words.js';
export const T0 = 0, DURATION = 20.0;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k, sstep = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const decay = (t, t0, k = 6) => (t > t0 ? Math.exp(-(t - t0) * k) : 0);
const pop = (t, list) => { let tilt = 0, nod = 0; for (const [t0, d = 1, k = 1] of list) { const u = t - t0; if (u < 0 || u > 0.8) continue; const s = Math.exp(-u * 7) * Math.sin(u * 18 + 0.3) * k; tilt += d * 9 * s; nod -= 10 * s; } return { headTilt: tilt, headNod: nod }; };
const lip = makeLip(WORDS, ENERGY);
const UT = { value: 0 };   // shared time uniform (flags, grass)
let s0 = 11; const rnd = () => { s0 = (s0 * 16807) % 2147483647; return s0 / 2147483647; };
const cvTex = (w, h, fn, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
const stoneTex = (base, rows, cols, rep) => cvTex(1024, 1024, (g, w, h) => { g.fillStyle = '#5a554e'; g.fillRect(0, 0, w, h); const bh = h / rows, bw = w / cols;
  for (let r = 0; r < rows; r++) for (let c = -1; c <= cols; c++) { const x = c * bw + (r % 2) * bw / 2 + rnd() * 6, y = r * bh; const col = new THREE.Color(base).multiplyScalar(0.82 + rnd() * 0.3);
    g.fillStyle = '#' + col.getHexString(); g.beginPath(); g.roundRect(x + 5, y + 5, bw - 10, bh - 10, 14); g.fill(); g.fillStyle = 'rgba(255,252,240,0.16)'; g.beginPath(); g.roundRect(x + 10, y + 8, bw - 26, 10, 5); g.fill(); g.fillStyle = 'rgba(40,30,60,0.12)'; g.fillRect(x + 8, y + bh - 22, bw - 18, 12); } }, rep);
const stripes = (a, b, n = 12) => cvTex(512, 256, (g, w, h) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect((i * w) / n, 0, w / n + 1, h); } g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, h - 26, w, 26); });
const flameTex = cvTex(128, 256, (g) => { const gr = g.createRadialGradient(64, 170, 4, 64, 150, 90); gr.addColorStop(0, 'rgba(255,250,210,1)'); gr.addColorStop(0.35, 'rgba(255,190,70,0.95)'); gr.addColorStop(0.7, 'rgba(230,90,20,0.6)'); gr.addColorStop(1, 'rgba(200,40,0,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(64, 10); g.bezierCurveTo(120, 120, 110, 230, 64, 240); g.bezierCurveTo(18, 230, 8, 120, 64, 10); g.fill(); });
// a beam between two points (box), used for frames, legs, ropes
const UP = V(0, 1, 0);
function beam(a, b, w, mat, parent, d = w) { const L = a.distanceTo(b); const m = mesh(new THREE.BoxGeometry(w, L, d), mat); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize()); parent.add(m); return m; }
function setBeam(m, a, b) { const L = a.distanceTo(b); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize()); m.scale.set(1, L / m.geometry.parameters.height, 1); }
// waving cloth (flags / banners / pennants): plane hinged at x = 0, the wave grows toward the free edge
function cloth(w, h, tex, vertical = false) { const geo = new THREE.PlaneGeometry(w, h, 16, 8); geo.translate(w / 2, -h / 2, 0); const mat = new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.85 });
  const ph = rnd() * 6; mat.onBeforeCompile = (sh) => { sh.uniforms.uT = UT; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    float k = ${vertical ? '(-position.y) / ' + h.toFixed(2) : 'position.x / ' + w.toFixed(2)}; transformed.z += sin(${vertical ? '-position.y' : 'position.x'} * 4.0 - uT * 5.5 + ${ph.toFixed(2)}) * 0.16 * k * ${Math.max(w, h).toFixed(2)} * 0.5 + sin(position.y * 3.0 + uT * 3.1) * 0.04 * k;`); };
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; return m; }
const flagTex = (bg, fg, shape = 'tower') => cvTex(256, 160, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; if (shape === 'tower') { g.fillRect(100, 50, 56, 80); for (let i = 0; i < 3; i++) g.fillRect(96 + i * 24, 34, 14, 18); } else { g.beginPath(); g.moveTo(w / 2, 26); g.lineTo(w / 2 + 40, h / 2); g.lineTo(w / 2, h - 26); g.lineTo(w / 2 - 40, h / 2); g.closePath(); g.fill(); } g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(0, h - 10, w, 10); });

// ================= SET =================
const hgt = (x, z) => { let y = 0; const dc = Math.hypot(x - 8, z + 75); y += 9.2 * (dc < 34 ? 0.5 + 0.5 * Math.cos(Math.PI * dc / 34) : 0);
  const far = sstep(40, 90, Math.hypot(x * 1.2, z - 5)) * sstep(30, 46, dc); y += far * (3 * Math.sin(x * 0.045 + 1) * Math.cos(z * 0.05) + 2.5 * Math.sin(x * 0.11 + z * 0.07)); return Math.max(y, -0.5); };
const CASTLE = V(8, 9.15, -75);
let CAT, ARM, WHEELS = [], ROPES = [], SLING, ROCK, KTENT, KPENN, FRAMEB = [], FIRE = [], BIRDS = [], BUTTER = [], CRATE, CROCKS = [], FIELD_ROCK;
const DUST = {}, CAT_Z0 = -2;
function buildSet() {
  // A — ground with gentle hills, the castle hill, a dirt road
  const gg = new THREE.PlaneGeometry(520, 520, 220, 220); gg.rotateX(-Math.PI / 2); const pa = gg.attributes.position; for (let i = 0; i < pa.count; i++) pa.setY(i, hgt(pa.getX(i), pa.getZ(i))); gg.computeVertexNormals();
  const gm = pbr('aerial_grass_rock', [90, 90], { tint: 0xb8d890 }); const ground = new THREE.Mesh(gg, gm); ground.receiveShadow = true; scene.add(ground);
  const road = new THREE.PlaneGeometry(4.2, 130, 4, 130); road.rotateX(-Math.PI / 2); const ra = road.attributes.position; for (let i = 0; i < ra.count; i++) { const z = ra.getZ(i) - 35, x = ra.getX(i) + 1.0 + Math.sin(z * 0.06) * 1.6 + (z < -45 ? (z + 45) * -0.16 : 0); ra.setX(i, x); ra.setZ(i, z); ra.setY(i, hgt(x, z) + 0.03); }
  const rd = new THREE.Mesh(road, pbr('dry_ground_01', [2, 40], { tint: 0xe0c8a0 })); rd.receiveShadow = true; scene.add(rd);
  // grass tufts that sway (instanced)
  { const N = 9000, geo = new THREE.ConeGeometry(0.03, 0.34, 3); geo.translate(0, 0.21, 0); const mat = new THREE.MeshStandardMaterial({ color: 0x6aa84a, roughness: 0.9 });
    mat.onBeforeCompile = (sh) => { sh.uniforms.uT = UT; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vec4 ip = instanceMatrix[3]; transformed.x += sin(uT * 2.2 + ip.x * 0.7 + ip.z * 0.5) * 0.07 * position.y * 2.4; transformed.z += cos(uT * 1.7 + ip.x * 0.4) * 0.04 * position.y * 2.4;'); };
    const im = new THREE.InstancedMesh(geo, mat, N); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), C = new THREE.Color(); let n = 0;
    while (n < N) { const x = (rnd() - 0.5) * 50, z = (rnd() - 0.5) * 56 + 4; if (Math.abs(x - 1 - Math.sin((z - 0) * 0.06) * 1.6) < 2.6) continue; if (Math.abs(x) < 3 && z < 6 && z > -17) continue;
      const s = 0.6 + rnd() * 0.9; q.setFromAxisAngle(V(rnd() - 0.5, 0, rnd() - 0.5).normalize(), (rnd() - 0.5) * 0.5); M.compose(V(x, hgt(x, z), z), q, V(s, s * (0.7 + rnd() * 0.8), s)); im.setMatrixAt(n, M); im.setColorAt(n, C.setHSL(0.24 + rnd() * 0.07, 0.5, 0.32 + rnd() * 0.18)); n++; }
    im.castShadow = false; im.receiveShadow = true; scene.add(im); }
  // trees + boulders around the field
  const leaf = [std(0x4f9a3c, { r: 0.85 }), std(0x67b24a, { r: 0.85 }), std(0x3c7e34, { r: 0.85 })], bark = std(0x6a4a30, { r: 0.9 });
  const tree = (x, z, s) => { const y = hgt(x, z), g = new THREE.Group(); g.position.set(x, y, z); scene.add(g); g.add(mesh(new THREE.CylinderGeometry(0.16 * s, 0.26 * s, 2.6 * s, 8), bark, 0, 1.3 * s, 0));
    for (let i = 0; i < 7; i++) { const a = i * 2.1, r = (0.9 + rnd() * 0.6) * s; g.add(mesh(new THREE.IcosahedronGeometry(r, 1), leaf[i % 3], Math.cos(a) * 0.75 * s, (2.9 + rnd() * 1.3) * s, Math.sin(a) * 0.75 * s)); } };
  for (let i = 0; i < 70; i++) { const a = rnd() * Math.PI * 2, d = 28 + rnd() * 60, x = Math.cos(a) * d, z = Math.sin(a) * d + 5; if (Math.abs(x - 6) < 22 && z < -40) continue; if (Math.abs(x) < 9 && z > 20) continue; tree(x, z, 0.8 + rnd() * 0.7); }
  for (const [x, z] of [[-16, 16], [-19, 7], [14, 18], [17, -8], [-15, -14], [12, -30], [-11, -36]]) tree(x, z, 1.1 + rnd() * 0.3);
  for (let i = 0; i < 18; i++) { const x = (rnd() - 0.5) * 60, z = (rnd() - 0.5) * 70 - 5; if (Math.abs(x) < 6 && z > -20 && z < 20) continue; place(rnd() < 0.5 ? 'boulder_01' : 'rock_moss_set_01', x, hgt(x, z) - 0.1, z, 0.8 + rnd() * 1.2, rnd() * 6); }
  // B — Grimhold Castle
  const C = new THREE.Group(); C.position.copy(CASTLE); scene.add(C); const st = new THREE.MeshStandardMaterial({ map: stoneTex('#b2aca2', 8, 4, [3, 1.6]), roughness: 0.92 }), stT = new THREE.MeshStandardMaterial({ map: stoneTex('#b2aca2', 10, 4, [3, 2.5]), roughness: 0.92 });
  const roof = std(0x3a5a9a, { r: 0.7 }), dark = std(0x241c22, { r: 1 });
  const S = 9; for (const [x, z, w, d] of [[0, S, 2 * S, 1.3], [0, -S, 2 * S, 1.3], [S, 0, 1.3, 2 * S], [-S, 0, 1.3, 2 * S]]) { C.add(mesh(new THREE.BoxGeometry(w, 6, d), st, x, 2.4, z)); const n = Math.round(Math.max(w, d) / 1.25); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n - 0.5; if (i % 2) continue; C.add(mesh(new THREE.BoxGeometry(w > d ? 0.7 : 1.4, 0.8, w > d ? 1.4 : 0.7), st, x + (w > d ? u * w : 0), 5.8, z + (w > d ? 0 : u * d))); } }
  const fl = flagTex('#4a2f6a', '#1c1424'); const TFL = [];
  for (const [x, z] of [[S, S], [-S, S], [S, -S], [-S, -S]]) { C.add(mesh(new THREE.CylinderGeometry(2.1, 2.4, 10, 28), stT, x, 3.4, z)); for (let i = 0; i < 12; i += 2) { const a = (i / 12) * Math.PI * 2; C.add(mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), st, x + Math.cos(a) * 1.9, 8.8, z + Math.sin(a) * 1.9)); }
    C.add(mesh(new THREE.ConeGeometry(2.7, 3.6, 28), roof, x, 10.6, z)); for (const a of [0.6, 2.4]) { const w = mesh(new THREE.BoxGeometry(0.25, 0.9, 0.2), dark, x + Math.cos(a) * 2.25, 5.6, z + Math.sin(a) * 2.25, false); w.lookAt(C.localToWorld(V(x * 3, 5.6, z * 3))); C.add(w); }
    C.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6), std(0x5a4030), x, 13.4, z)); const f = cloth(1.7, 1.05, fl); f.position.set(x + 0.05, 14.4, z); f.rotation.y = -0.3; C.add(f); TFL.push(f); }
  C.add(mesh(new THREE.BoxGeometry(7, 13, 7), st, 0, 6, -2)); for (let i = 0; i < 8; i++) { const a = i / 8; C.add(mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), st, -3.2 + (i % 4) * 2.15, 12.9, i < 4 ? 1.3 : -5.3)); }
  { const r = mesh(new THREE.ConeGeometry(5.3, 4.5, 4), roof, 0, 15.6, -2); r.rotation.y = Math.PI / 4; C.add(r); C.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), std(0x5a4030), 0, 18.8, -2)); const f = cloth(2.2, 1.3, fl); f.position.set(0.06, 20, -2); f.rotation.y = -0.4; C.add(f); }
  C.add(mesh(new THREE.BoxGeometry(3.2, 4.0, 0.5), dark, 0, 1.4, S + 0.5, false)); for (let i = 0; i < 6; i++) C.add(mesh(new THREE.BoxGeometry(0.09, 3.6, 0.09), std(0x3a3a40, { m: 0.6, r: 0.5 }), -1.3 + i * 0.52, 1.5, S + 0.78));
  for (let i = 0; i < 4; i++) C.add(mesh(new THREE.BoxGeometry(2.8, 0.09, 0.09), std(0x3a3a40, { m: 0.6, r: 0.5 }), 0, 0.2 + i * 0.95, S + 0.8));
  // C — the camp
  const camp = new THREE.Group(); scene.add(camp);
  const tent = (x, z, r, h, a, b, king = false) => { const g = new THREE.Group(); g.position.set(x, 0, z); camp.add(g); const tx = stripes(a, b, king ? 16 : 12);
    g.add(mesh(new THREE.CylinderGeometry(r, r * 1.04, 1.7, 24), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.85 }), 0, 0.85, 0)); const tr = tx.clone(); tr.needsUpdate = true;
    g.add(mesh(new THREE.ConeGeometry(r * 1.18, h, 24), new THREE.MeshStandardMaterial({ map: tr, roughness: 0.85 }), 0, 1.7 + h / 2, 0));
    const door = mesh(new THREE.PlaneGeometry(r * 0.7, 1.5), std(0x2a1c18, { r: 1 }), 0, 0.75, r * 1.02 + 0.02, false); g.add(door);
    const pole = mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6), std(0x5a4030), 0, 1.7 + h + 0.6, 0); g.add(pole); const pen = cloth(0.9, 0.36, flagTex(king ? '#b8262e' : a, '#f4efe4', 'crest')); pen.position.set(0.04, 1.7 + h + 1.35, 0); g.add(pen);
    if (king) g.add(mesh(new THREE.SphereGeometry(0.13, 12, 8), std(0xe0a632, { m: 0.8, r: 0.3 }), 0, 1.7 + h + 1.45, 0)); return { g, pen }; };
  tent(-8, 2.5, 2.0, 2.0, '#3a68b0', '#f2ead8'); tent(-12, -4, 1.8, 1.8, '#4a8a4a', '#f2ead8'); tent(10.5, -2, 1.9, 1.9, '#3a68b0', '#f2ead8'); tent(-4.5, 21, 1.7, 1.7, '#c8a040', '#f2ead8'); tent(13, 13, 1.8, 1.8, '#4a8a4a', '#f2ead8');
  { const k = tent(5.2, 8.6, 2.5, 2.6, '#b8262e', '#f6efe2', true); KTENT = k.g; KPENN = k.pen; }
  const wood = std(0x8a5a34, { r: 0.85 }), woodD = std(0x5a3a22, { r: 0.9 });
  const barrel = (x, z) => { camp.add(mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.9, 16), wood, x, 0.45, z)); for (const y of [0.18, 0.72]) camp.add(mesh(new THREE.TorusGeometry(0.385, 0.025, 6, 20).rotateX(Math.PI / 2), std(0x3a3a3a, { m: 0.6 }), x, y, z)); };
  for (const [x, z] of [[-6.2, 6.0], [-5.5, 6.6], [7.8, 4.6], [8.4, 5.2], [-3.4, -6.5]]) barrel(x, z);
  const hay = (x, z, r = 0) => { const m = mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.0, 18), std(0xe0be62, { r: 0.95 }), x, 0.55, z); m.rotation.z = Math.PI / 2; m.rotation.y = r; camp.add(m); };
  hay(-10.5, 8.5, 0.3); hay(-10.2, 9.8, 0.1); hay(11.5, 4.0, 1.2); hay(-2.6, 17.2, 0.6);
  // weapon rack with spears + shields
  { const g = new THREE.Group(); g.position.set(-3.2, 0, 4.6); g.rotation.y = 0.5; camp.add(g); g.add(mesh(new THREE.BoxGeometry(2.4, 0.1, 0.1), woodD, 0, 1.3, 0)); for (const x of [-1.15, 1.15]) g.add(mesh(new THREE.BoxGeometry(0.1, 1.4, 0.1), woodD, x, 0.7, 0));
    for (let i = 0; i < 6; i++) { const s = mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.4, 6), wood, -1 + i * 0.4, 1.2, 0.12); s.rotation.x = 0.12; g.add(s); g.add(mesh(new THREE.ConeGeometry(0.06, 0.25, 6), std(0xc8ccd4, { m: 0.8, r: 0.3 }), -1 + i * 0.4, 2.48, 0.27)); }
    for (let i = 0; i < 2; i++) { const sh = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 20), std([0xb8262e, 0x3a68b0][i]), -0.6 + i * 1.2, 0.5, 0.35); sh.rotation.x = Math.PI / 2 - 0.25; g.add(sh); } }
  // banners on poles (the king's red)
  const ban = flagTex('#b8262e', '#f4efe4', 'crest'); const BAN = [];
  for (const [x, z] of [[-2.2, 9.5], [3.0, 3.0], [-6.5, -1.0], [7.5, 11.5]]) { camp.add(mesh(new THREE.CylinderGeometry(0.05, 0.06, 4, 8), woodD, x, 2, z)); const f = cloth(1.3, 0.85, ban); f.position.set(x + 0.05, 3.9, z); f.rotation.y = 0.4; camp.add(f); BAN.push(f); }
  // campfire + cooking pot
  { const x = -5.0, z = 0.8; for (let i = 0; i < 5; i++) { const l = mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.9, 8), woodD, x, 0.08, z); l.rotation.z = Math.PI / 2; l.rotation.y = i * 1.25; camp.add(l); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28; camp.add(mesh(new THREE.DodecahedronGeometry(0.16, 0), std(0x8a8580), x + Math.cos(a) * 0.55, 0.08, z + Math.sin(a) * 0.55)); }
    for (let i = 0; i < 3; i++) { const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); f.position.set(x + (i - 1) * 0.15, 0.4, z); camp.add(f); FIRE.push(f); }
    const L = new THREE.PointLight(0xffa040, 4, 6, 1.6); L.position.set(x, 0.8, z); camp.add(L); FIRE.L = L; }
  // fence along the road
  for (let i = 0; i < 14; i++) { const z = 30 - i * 2.2, x = 1 + Math.sin(z * 0.06) * 1.6 + 2.8; camp.add(mesh(new THREE.BoxGeometry(0.12, 1.0, 0.12), woodD, x, 0.5, z)); if (i) camp.add(mesh(new THREE.BoxGeometry(0.06, 0.08, 2.2), wood, x, 0.75, z + 1.1)); }
  // D — the giant traction catapult
  CAT = new THREE.Group(); CAT.position.set(0, 0, CAT_Z0); scene.add(CAT); const tw = new THREE.MeshStandardMaterial({ map: pbr('wood_planks_dirt', [1, 3]).map, color: 0xd8a878, roughness: 0.85 });
  for (const x of [-1.15, 1.15]) { beam(V(x, 0.55, -2.3), V(x, 0.55, 2.3), 0.3, tw, CAT); beam(V(x, 0.6, -1.9), V(x, 4.6, 0), 0.26, tw, CAT); beam(V(x, 0.6, 1.9), V(x, 4.6, 0), 0.26, tw, CAT); beam(V(x, 0.6, 0), V(x, 4.4, 0), 0.22, tw, CAT); beam(V(x, 2.2, -1.1), V(x, 2.2, 1.1), 0.16, tw, CAT); }
  for (const z of [-2.1, 0, 2.1]) beam(V(-1.3, 0.55, z), V(1.3, 0.55, z), 0.24, tw, CAT);
  { const ax = mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.8, 12), std(0x5a5a62, { m: 0.6, r: 0.4 }), 0, 4.6, 0); ax.rotation.z = Math.PI / 2; CAT.add(ax); }
  for (const [x, z] of [[-1.45, -1.6], [1.45, -1.6], [-1.45, 1.6], [1.45, 1.6]]) { const w = new THREE.Group(); w.position.set(x, 0.58, z); CAT.add(w); const tire = mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.18, 20), woodD); tire.rotation.z = Math.PI / 2; w.add(tire);
    for (let k = 0; k < 4; k++) { const sp = mesh(new THREE.BoxGeometry(0.2, 1.0, 0.1), tw); sp.rotation.x = (k * Math.PI) / 4; w.add(sp); } { const rim = mesh(new THREE.TorusGeometry(0.56, 0.035, 6, 24), std(0x3a3a3a, { m: 0.6 })); rim.rotation.y = Math.PI / 2; w.add(rim); } WHEELS.push(w); }
  ARM = new THREE.Group(); ARM.position.set(0, 4.6, 0); CAT.add(ARM); beam(V(0, 0, -2.4), V(0, 0, 6.6), 0.34, tw, ARM, 0.34); ARM.children[0].rotation.x += 0; for (const z of [-2.0, 0.6, 3.2]) ARM.add(mesh(new THREE.BoxGeometry(0.42, 0.42, 0.12), std(0x4a4a52, { m: 0.6, r: 0.4 }), 0, 0, z));
  SLING = mesh(new THREE.SphereGeometry(0.42, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), std(0x7a5a3a, { r: 0.9, side: THREE.DoubleSide }), 0, 0, 0); scene.add(SLING);
  SLING.userData.rope = mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 6), std(0xc8b088, { r: 0.9 })); scene.add(SLING.userData.rope);
  ROCK = mesh(new THREE.DodecahedronGeometry(0.42, 1), std(0x7c776f, { r: 0.95 })); scene.add(ROCK);
  FIELD_ROCK = mesh(new THREE.DodecahedronGeometry(0.42, 1), ROCK.material); scene.add(FIELD_ROCK);
  for (let i = 0; i < 3; i++) { const r = mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 6), std(0xd8c098, { r: 0.9 })); scene.add(r); ROPES.push(r); }
  // E — the carpenter's corner + the box of rocks
  const E = new THREE.Group(); scene.add(E);
  E.add(mesh(new THREE.BoxGeometry(2.0, 0.12, 0.8), tw, -9.3, 0.9, 10.6)); for (const [x, z] of [[-10.1, 10.3], [-8.5, 10.3], [-10.1, 10.9], [-8.5, 10.9]]) E.add(mesh(new THREE.BoxGeometry(0.1, 0.9, 0.1), woodD, x, 0.45, z));
  for (let i = 0; i < 5; i++) E.add(mesh(new THREE.BoxGeometry(2.4, 0.08, 0.28), tw, -12.0, 0.06 + i * 0.09, 12.0 + (i % 2) * 0.05));
  for (let i = 0; i < 6; i++) { const b = new THREE.Group(); E.add(b); FRAMEB.push(b); }
  const fb = (i, a, c, w = 0.24) => beam(a, c, w, tw, FRAMEB[i]);
  fb(0, V(-11.8, 0.1, 8.3), V(-11.8, 3.2, 8.3)); fb(0, V(-10.0, 0.1, 8.3), V(-10.0, 3.2, 8.3)); fb(1, V(-12.2, 0.12, 8.3), V(-9.6, 0.12, 8.3)); fb(2, V(-11.9, 3.2, 8.3), V(-9.9, 3.2, 8.3), 0.2);
  fb(3, V(-13.6, 2.0, 8.3), V(-8.0, 4.0, 8.3), 0.26); fb(4, V(-8.3, 3.9, 8.3), V(-8.3, 2.6, 8.3), 0.06); { const bx = mesh(new THREE.BoxGeometry(0.9, 0.8, 0.9), tw, -13.5, 1.5, 8.3); FRAMEB[5].add(bx); }
  CRATE = new THREE.Group(); CRATE.position.set(-6.8, 0, 14.4); CRATE.rotation.y = 0.35; scene.add(CRATE);
  for (const [x, z, w, d] of [[0, 0.42, 0.9, 0.06], [0, -0.42, 0.9, 0.06], [0.42, 0, 0.06, 0.9], [-0.42, 0, 0.06, 0.9]]) CRATE.add(mesh(new THREE.BoxGeometry(w, 0.66, d), tw, x, 0.33, z)); CRATE.add(mesh(new THREE.BoxGeometry(0.9, 0.06, 0.9), tw, 0, 0.04, 0));
  for (const y of [0.16, 0.5]) for (const [x, z, w, d] of [[0, 0.46, 0.95, 0.03], [0, -0.46, 0.95, 0.03]]) CRATE.add(mesh(new THREE.BoxGeometry(w, 0.1, d), woodD, x, y, z));
  for (let i = 0; i < 7; i++) { const r = mesh(new THREE.DodecahedronGeometry(0.16 + rnd() * 0.08, 0), std(0x7c776f, { r: 0.95 }), (rnd() - 0.5) * 0.5, 0.62 + (i > 4 ? 0.14 : 0), (rnd() - 0.5) * 0.5); r.rotation.set(rnd() * 3, rnd() * 3, 0); CRATE.add(r); CROCKS.push(r); }
  // birds: little V shapes that flap and circle
  for (let i = 0; i < 9; i++) { const g = new THREE.Group(); const wm = std(0x2a2630, { r: 1, side: THREE.DoubleSide }); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.16), wm); w.geometry.translate(0.27 * s, 0, 0); g.add(w); } g.userData = { r: 14 + rnd() * 16, h: 16 + rnd() * 9, p: rnd() * 6, sp: 0.18 + rnd() * 0.12, cx: rnd() * 16 - 4, cz: -35 - rnd() * 30 }; scene.add(g); BIRDS.push(g); }
  for (let i = 0; i < 2; i++) { const t = cvTex(64, 64, (g) => { g.fillStyle = ['#f2c63a', '#f08a3a'][i]; g.beginPath(); g.ellipse(20, 30, 16, 22, -0.3, 0, 7); g.ellipse(44, 30, 16, 22, 0.3, 0, 7); g.fill(); g.fillStyle = '#2a2020'; g.fillRect(30, 14, 4, 34); });
    const b = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true })); b.scale.set(0.16, 0.16, 1); scene.add(b); BUTTER.push(b); }
  DUST.field = new Burst({ n: 26, dur: 0.05, life: 1.2, speed: [1, 3.5], dir: [0, 1, 0], spread: 1.2, g: -1.2, size: [0.8, 2.2], grow: 1.5, tex: 'smoke', opacity: 0.85, seed: 3 });
  DUST.box = new Burst({ n: 14, dur: 0.04, life: 0.8, speed: [0.3, 1.0], dir: [0, 0.4, 0], spread: 1.4, g: -0.5, size: [0.12, 0.3], grow: 1.6, tex: 'smoke', opacity: 0.7, seed: 4 });
  DUST.cat = new Burst({ n: 22, dur: 0.1, life: 1.0, speed: [0.4, 1.4], dir: [0, 0.5, 0], spread: 1.4, g: -0.6, size: [0.3, 0.8], grow: 1.6, tex: 'smoke', opacity: 0.7, seed: 5 });
  DUST.fall = new Burst({ n: 24, dur: 0.2, life: 0.9, speed: [0.4, 1.4], dir: [0, 0.5, 0], spread: 1.4, g: -0.6, size: [0.3, 0.7], grow: 1.6, tex: 'smoke', opacity: 0.7, seed: 6 });
  DUST.tent = new Burst({ n: 40, dur: 0.06, life: 1.4, speed: [1.5, 4.5], dir: [0, 0.6, 0], spread: 1.3, g: -1.5, size: [0.6, 1.6], grow: 1.5, tex: 'smoke', opacity: 0.9, seed: 7 });
  DUST.saw = new Burst({ n: 16, dur: 0.03, life: 0.6, speed: [0.6, 1.6], dir: [0, 1, 0.3], spread: 1.0, g: -4, size: [0.03, 0.07], tex: 'smoke', opacity: 0.9, seed: 8 });
  DUST.smoke = new Burst({ n: 14, dur: 2.0, life: 2.0, speed: [0.5, 0.8], dir: [0.15, 1, 0], spread: 0.15, g: 0.15, size: [0.25, 0.5], grow: 2.5, tex: 'smoke', opacity: 0.45, seed: 9 });
  inkHulls(C, 0.05); inkHulls(camp, 0.02); inkHulls(CAT, 0.025); inkHulls(E, 0.02); inkHulls(CRATE, 0.012);
  SET.flags = [...TFL, ...BAN];
}
const SET = {};

// ================= CAST =================
let KING, CARP, SOLD = [], GUARD = [];
const spear = (g, rig) => { const h = rig.handR; g.save(); g.strokeStyle = '#2c1d27'; g.lineWidth = 7; g.fillStyle = '#9a6a40'; g.beginPath(); g.roundRect(h[0] - 7, h[1] - 560, 14, 680, 6); g.fill(); g.stroke(); g.fillStyle = '#d8dde4'; g.beginPath(); g.moveTo(h[0], h[1] - 660); g.lineTo(h[0] + 22, h[1] - 560); g.lineTo(h[0] - 22, h[1] - 560); g.closePath(); g.fill(); g.stroke(); g.restore(); };
const bannerProp = (g, rig) => { const h = rig.handR; g.save(); g.strokeStyle = '#2c1d27'; g.lineWidth = 7; g.fillStyle = '#7a4a2a'; g.beginPath(); g.roundRect(h[0] - 7, h[1] - 600, 14, 700, 6); g.fill(); g.stroke(); const w = Math.sin((rig.tt || 0) * 5) * 14;
  g.fillStyle = '#b8262e'; g.beginPath(); g.moveTo(h[0] + 7, h[1] - 590); g.quadraticCurveTo(h[0] + 110, h[1] - 600 + w, h[0] + 200, h[1] - 590); g.lineTo(h[0] + 200, h[1] - 450); g.quadraticCurveTo(h[0] + 110, h[1] - 460 - w, h[0] + 7, h[1] - 450); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#f4efe4'; g.beginPath(); g.moveTo(h[0] + 100, h[1] - 565); g.lineTo(h[0] + 130, h[1] - 520); g.lineTo(h[0] + 100, h[1] - 475); g.lineTo(h[0] + 70, h[1] - 520); g.closePath(); g.fill(); g.lineWidth = 5; g.stroke(); g.restore(); };
const hammer = (g, rig) => { const h = rig.handL; g.save(); g.translate(h[0], h[1]); g.rotate(rig.hamA || 0); g.strokeStyle = '#2c1d27'; g.lineWidth = 7; g.fillStyle = '#9a6a40'; g.beginPath(); g.roundRect(-8, -150, 16, 150, 6); g.fill(); g.stroke(); g.fillStyle = '#7a7e88'; g.beginPath(); g.roundRect(-46, -190, 92, 50, 8); g.fill(); g.stroke(); g.fillStyle = '#2c1d27'; g.beginPath(); g.arc(0, 0, 16, 0, 7); g.fill(); g.restore(); };
const walkLegs = (d, amp = 24) => { const ph = (d / 0.62) * Math.PI; return { legL: [amp * Math.sin(ph), 10 + 8 * Math.max(0, Math.cos(ph))], legR: [-amp * Math.sin(ph), 10 + 8 * Math.max(0, -Math.cos(ph))], hop: 6 * Math.abs(Math.sin(ph)) }; };
const S = (i) => SOLD[i];

// ================= SHOTS =================
const PL = (t) => t;   // one continuous place, every shot cuts inside the same set
function setup(t, cp) {
  CARD.t = t; UT.value = t; for (const c of [KING, CARP, ...SOLD, ...GUARD]) c && c.hide();
  scene.backgroundRotation.y = scene.environmentRotation.y = 1.1 + t * 0.006;
  const SUND = V(-0.62, 0.58, 0.53).normalize(); sun.position.copy(sun.target.position).addScaledVector(SUND, 90);
  FIRE.forEach((f, i) => { const k = 1 + 0.18 * Math.sin(t * 13 + i * 2) + 0.08 * Math.sin(t * 29 + i); f.scale.set(0.35 * k, 0.6 * (2 - k), 1); }); if (FIRE.L) FIRE.L.intensity = 4 + Math.sin(t * 17);
  DUST.smoke.update(t, 0, V(-5, 0.7, 0.8), 2.0, true);
  BIRDS.forEach((b) => { const u = b.userData, a = u.p + t * u.sp; b.position.set(u.cx + Math.cos(a) * u.r, u.h + Math.sin(t * 0.7 + u.p) * 0.8, u.cz + Math.sin(a) * u.r); b.rotation.set(0, -a, 0); const f = Math.sin(t * 11 + u.p * 3) * 0.6; b.children[0].rotation.z = f; b.children[1].rotation.z = -f; });
  BUTTER.forEach((b, i) => { const a = t * (0.9 + i * 0.3) + i * 2; b.position.set(-6.5 + Math.cos(a) * 1.1 + i * 0.6, 0.7 + 0.25 * Math.sin(t * 3.1 + i) + i * 0.15, 14.8 + Math.sin(a * 1.3) * 0.8); b.scale.set(0.17 * Math.abs(Math.sin(t * 18 + i)) + 0.04, 0.16, 1); });
  catapult(t); props(t);
  if (t < 1.9) sh1(t, cp); else if (t < 2.95) sh2(t, cp); else if (t < 4.85) sh3(t, cp); else if (t < 7.2) sh4(t, cp); else if (t < 8.2) sh5(t, cp); else if (t < 10.8) sh6(t, cp);
  else if (t < 12.38) sh7(t, cp); else if (t < 13.56) sh8(t, cp); else if (t < 14.4) sh9(t, cp); else if (t < 16.6) sh10(t, cp); else sh11(t, cp);
}
// --- the catapult through the story: rolled in (8.2-9.7), pulled (10.8-13.58), SNAP (13.58), rock flies backwards onto the king's tent (15.95)
const ARM_REST = 40 * Math.PI / 180;
function armAngle(t) { if (t < 1.9) return ARM_REST; if (t < 2.95) return -95 * Math.PI / 180;   // the hook: it already threw (short)
  if (t < 12.4) return ARM_REST - 0.01 * Math.sin(t * 40) * sstep(10.9, 11.2, t); if (t < 13.58) return ARM_REST - 0.035 * sstep(12.4, 12.6, t) - 0.04 * sstep(13.04, 13.2, t) - 0.012 * Math.sin(t * 45);
  const u = clamp((t - 13.58) / 0.34, 0, 1); return lerp(ARM_REST - 0.075, -100 * Math.PI / 180, EASE.out(u)) + 0.08 * Math.sin((t - 13.92) * 18) * decay(t, 13.92, 5) * (t > 13.92); }
const catZ = (t) => (t >= 8.2 && t < 10.8 ? lerp(CAT_Z0 + 9, CAT_Z0, EASE.io(clamp((t - 8.2) / 1.5, 0, 1))) : CAT_Z0);
const tipW = (a, d = 6.6) => V(0, 4.6 - Math.sin(a) * d, catZ(SET.t) + Math.cos(a) * d);
const shortW = (a, d = 2.4) => V(0, 4.6 + Math.sin(a) * d, catZ(SET.t) - Math.cos(a) * d);
const ROCK_T0 = 13.7, ROCK_T1 = 15.95, TENT_TOP = V(5.2, 3.6, 8.6);
function catapult(t) { SET.t = t; const z = catZ(t); CAT.position.z = z; const a = armAngle(t); ARM.rotation.x = a;
  WHEELS.forEach((w) => { w.rotation.x = -(z - CAT_Z0) / 0.58; });
  const tip = tipW(a); const sw = t >= 13.58 && t < 14.4 ? Math.sin((t - 13.58) * 12) * 0.9 : 0; const sl = tip.clone().add(V(0, -1.1 + Math.abs(sw) * 0.3, sw * 0.5)); if (t >= 1.9 && t < 2.95) sl.set(tip.x, tip.y - 1.1, tip.z);
  if (a > 0.3 && t < 13.58) sl.set(0, 0.35, tip.z + 0.25); SLING.position.copy(sl); setBeam(SLING.userData.rope, tip, sl.clone().add(V(0, 0.3, 0)));
  // the rock: sits in the sling until the snap, then flies BACKWARDS high over the camp and lands on the king's tent
  ROCK.visible = true; FIELD_ROCK.visible = t >= 1.9 && t < 2.95;
  if (t < ROCK_T0) ROCK.position.copy(sl).add(V(0, 0.28, 0));
  else if (t < ROCK_T1) { const u = (t - ROCK_T0) / (ROCK_T1 - ROCK_T0), p0 = tipW(-0.35), c = V(3.5, 46, 10), p2 = TENT_TOP; const k1 = (1 - u) ** 2, k2 = 2 * (1 - u) * u, k3 = u * u; ROCK.position.set(p0.x * k1 + c.x * k2 + p2.x * k3, p0.y * k1 + c.y * k2 + p2.y * k3, p0.z * k1 + c.z * k2 + p2.z * k3); ROCK.rotation.set(t * 7, t * 5, 0); }
  else ROCK.position.set(5.0, 0.9 - 0.4 * sstep(15.95, 16.2, t), 8.9);
  if (t >= 1.9 && t < 2.95) { const u = clamp((t - 1.9) / 0.62, 0, 1); const p0 = V(0, 12, -8), p2 = V(2.5, 0.35, -36); FIELD_ROCK.position.set(lerp(p0.x, p2.x, u), u < 1 ? lerp(p0.y, p2.y, u * u) + Math.sin(u * Math.PI) * 3 : 0.35, lerp(p0.z, p2.z, u)); ROCK.visible = false; }
  // three ropes from the short end down to the pullers' rows
  const sh = shortW(a), snapped = t >= 13.58;
  ROPES.forEach((r, i) => { r.visible = t >= 10.8 && t < 14.4; const x = [0, -1.3, 1.3][i]; const end = V(x, 1.05, -15.5); if (!snapped) setBeam(r, sh.clone().add(V(x * 0.08, 0, 0)), end); else { const u = clamp((t - 13.58) / 0.25, 0, 1); setBeam(r, sh.clone(), sh.clone().lerp(end, 0.35 * (1 - u) + 0.12).add(V(0, -0.8 * u, 0))); } });
  DUST.cat.update(t, 9.62, V(0, 0.2, CAT_Z0), 0, t < 10.8);
}
function props(t) { // king's tent crash, the strange frame growing, the box of rocks
  const u = clamp((t - ROCK_T1) / 0.22, 0, 1); KTENT.scale.set(1 + 0.25 * u, 1 - 0.7 * EASE.out(u) + 0.08 * Math.sin((t - ROCK_T1) * 20) * decay(t, ROCK_T1 + 0.2, 5) * (u >= 1), 1 + 0.25 * u); KTENT.rotation.z = 0.12 * u;
  KPENN.visible = t < ROCK_T1 + 0.05; DUST.tent.update(t, ROCK_T1, V(5.2, 1.2, 8.8), 0, t < 18);
  FRAMEB.forEach((b, i) => { b.visible = t > 16.6 + i * 0.55 || t < 16.6 && i < 2; b.scale.y = 1; });
  const hop = t > 4.3 ? Math.max(0, Math.sin((t - 4.3) * 16)) * 0.06 * decay(t, 4.3, 7) : 0; CRATE.position.y = hop; CROCKS[5].position.y = 0.76 + 0.12 * Math.max(0, Math.sin((t - 4.3) * 14)) * decay(t, 4.3, 5) * (t > 4.3);
  DUST.box.update(t, 4.34, V(-6.8, 0.05, 14.4), 0, t < 4.85); DUST.field.update(t, 2.52, V(2.5, 0.2, -36), 0, t < 2.95);
}
// SHOT 1 (0-1.9) "The biggest catapult in the kingdom" — low under the giant arm, a soldier rolls the rock into the sling
function sh1(t, cp) { const d = clamp(t * 0.5, 0, 0.8); const sw = Math.sin(t * 9) * 0.04;
  S(0).put(V(0.9 - d * 0.6, 0, 4.4), { lean: -14, crouch: 0.3, armL: [70, 20], armR: [-70, -20], ...walkLegs(t * 0.5, 14), face: { eye: 'lid', mouth: 'teeth', brow: 1.2, sweat: 1, sweatY: Math.sin(t * 6) * 6 } }, cp);
  KING.put(V(2.4, 0, 1.6), { armL: [40, 40], armR: [150, 50], ...pop(t, [[0.8, 1, 0.8]]), face: { eye: 'lid', mouth: 'grin', brow: -0.4, look: [-0.6, -0.5] } }, cp); }
// SHOT 2 (1.9-2.95) "couldn't reach the castle" — far wide: the rock plops into the field, way short of Grimhold
function sh2(t, cp) { GUARD.forEach((G, i) => G.put(V(CASTLE.x - 3 + i * 2.6, CASTLE.y + 4.8, CASTLE.z + 9.0), { armL: [20, 10], armR: t > 2.6 ? [160, 30] : [20, -10], ...pop(t, [[2.6, 1, 1]]), face: { eye: 'happy', mouth: 'grin' } }, cp)); }
// SHOT 3 (2.95-4.85) "a box of rocks did." — a plain wooden box sits in the grass; on "did" it gives a tiny hop
function sh3(t, cp) {}
// SHOT 4 (4.85-7.2) "King Bramblewick marches his army..." — the king struts toward us, the army behind with spears and banners
function sh4(t, cp) { const d = (t - 4.85) * 1.15, z = 22 - d; const x0 = 1.0 + Math.sin(z * 0.06) * 1.6;
  KING.put(V(x0, 0, z), { ...walkLegs(d, 22), lean: -3, armL: [30 + 18 * Math.sin(d * 5), 20], armR: [30 - 18 * Math.sin(d * 5), -20], sy: 1.02, ...pop(t, [[5.04, -1, 1], [7.22, 1, 0.8]]),
    face: t < 5.54 ? { eye: 'lid', mouth: 'smirk', brow: -0.3 } : { eye: 'happy', mouth: 'talk', ...lip(t), brow: 0.5 } }, cp);
  for (let i = 0; i < 12; i++) { const r = Math.floor(i / 3), c = i % 3; const sd = d - 0.1 * (i % 2); S(i).rig.tt = t; S(i).put(V(x0 + (c - 1) * 1.05, 0, z + 2.3 + r * 1.3), { ...walkLegs(sd + r * 0.3, 20), armR: [25, -25], armL: [20 + 10 * Math.sin(sd * 5), 10], prop: c === 1 && r === 0 ? bannerProp : spear, face: { eye: 'dot', mouth: i % 3 ? 'flat' : 'smile', brow: 0.2 } }, cp); } }
// SHOT 5 (7.2-8.2) "...to the walls of Grimhold Castle." — behind the army, the castle on its hill, guards peek over the wall
function sh5(t, cp) { for (let i = 0; i < 9; i++) { const r = Math.floor(i / 3), c = i % 3, d = 2.7 + (t - 7.2) * 1.15; S(i).rig.tt = t; S(i).put(V(1.6 + (c - 1) * 1.1, 0, 16.5 - d * 0.2 + r * 1.3), { back: true, ...walkLegs(d + r * 0.3, 16), armR: [25, -25], prop: c === 1 && r === 0 ? bannerProp : spear }, cp); }
  GUARD.forEach((G, i) => { const up = sstep(7.5 + i * 0.12, 7.75 + i * 0.12, t); G.put(V(CASTLE.x - 3 + i * 2.6, CASTLE.y + 3.6 + up * 1.2, CASTLE.z + 9.0), { armL: [20, 10], armR: [20, -10], face: { eye: 'wide', mouth: 'o', mo: 0.4, brow: 1.2 } }, cp); }); }
// SHOT 6 (8.2-10.8) "He brings the mightiest catapult ever built." — soldiers roll it in, the king presents it (anticipate -> action -> settle)
function sh6(t, cp) { const z = catZ(t);
  for (let i = 0; i < 4; i++) { const pushing = t < 9.7; S(i).put(V(-1.5 + i * 1.0, 0, z + 3.0 + (i % 2) * 0.3), { lean: pushing ? -18 : 0, ...(pushing ? walkLegs((z - CAT_Z0) * -1, 16) : {}), armL: pushing ? [80, 10] : [20, 10], armR: pushing ? [-80, -10] : [20, -10], face: pushing ? { eye: 'lid', mouth: 'teeth', brow: 1.3, sweat: 1 } : { eye: 'dot', mouth: 'o', mo: 0.3, brow: 1 } }, cp, false, 0); }
  const p = keys(t, [[8.2, { armL: [20, 10], armR: [20, -10] }], [8.55, { crouch: 0.25, armL: [40, 60], armR: [40, -60], sy: 0.94 }, 0.18, 'io'], [8.78, { crouch: 0, armL: [125, -10], armR: [125, 10], hop: 26, sy: 1.08 }, 0.12, 'snap'], [9.0, { hop: 0, sy: 1 }, 0.2, 'back'], [10.2, { armL: [110, 0], armR: [40, -40] }, 0.3, 'io']]);
  KING.put(V(3.0, 0, 2.6), { ...p, ...pop(t, [[8.78, 1, 1.2], [9.78, -1, 0.8]]), face: t < 8.6 ? { eye: 'lid', mouth: 'smirk', brow: -0.2 } : { eye: 'happy', mouth: 'talk', ...lip(t), brow: 0.8 } }, cp); }
// SHOT 7 (10.8-12.38) "Ten soldiers pull the rope." — one line of ten, heaving; the arm doesn't move
const pullPose = (t, i, k = 1) => ({ lean: 20 + 4 * Math.sin(t * 7 + i), crouch: 0.15, armL: [78, 12], armR: [-78, -12], legL: [-18, 6], legR: [24, 8], headTilt: 4 * Math.sin(t * 9 + i), face: { eye: i % 3 ? 'closed' : 'lid', mouth: 'teeth', brow: 1.4, sweat: (i + Math.floor(t * 2)) % 2, sweatY: ((t * 30 + i * 9) % 20) } });
function rowPos(row, i) { return V([0, -1.3, 1.3][row] + 0.12 * Math.sin(i), 0, -5.4 - i * 1.0); }
function sh7(t, cp) { for (let i = 0; i < 10; i++) S(i).put(rowPos(0, i), pullPose(t, i), cp); KING.put(V(-3.0, 0, -4.5), { armL: [100, 60], armR: [20, -10], ...pop(t, [[11.38, 1, 1]]), face: { eye: 'lid', mouth: 'talk', ...lip(t), brow: -0.6 } }, cp); }
// SHOT 8 (12.38-13.56) "Twenty. Thirty." — ten more run in and grab, then ten more
function sh8(t, cp) { for (let i = 0; i < 30; i++) { const row = Math.floor(i / 10), j = i % 10; const tin = [0, 12.4, 13.04][row]; if (t < tin - 0.5) continue; const p = rowPos(row, j); const u = row ? clamp((t - tin + 0.5) / 0.5, 0, 1) : 1;
    const from = V(p.x + (row === 2 ? 7 : -7), 0, p.z - 2); const q = from.clone().lerp(p, EASE.out(u)); S(i).put(q, u < 1 ? { ...walkLegs(u * 7 + j, 30), lean: row === 2 ? -10 : 10, dir: row === 2 ? -1 : 1, armL: [60, 30], armR: [60, -30], face: { eye: 'wide', mouth: 'o', mo: 0.5, brow: 1.2 } } : pullPose(t, i), cp); } }
// SHOT 9 (13.56-14.4) "snap!" — the arm whips up, the ropes snap, the pullers fall flat
function sh9(t, cp) { for (let i = 0; i < 6; i++) { const row = i % 3, j = Math.floor(i / 3); const u = clamp((t - 13.62 - j * 0.06) / 0.28, 0, 1); S(i * 3).put(rowPos(row, j).add(V(0, 0, -0.6 * EASE.out(u))), { ...pullPose(t, i), rot: 82 * EASE.in(u), lean: 20 * (1 - u), legL: [-30 * u, 0], legR: [40 * u, 0], face: u > 0 ? { eye: 'swirl', mouth: 'o', mo: 0.7, brow: 1.6 } : pullPose(t, i).face, noShadow: u > 0.5 }, cp); }
  DUST.fall.update(t, 13.86, V(0.3, 0.1, -6.0), 0, true); }
// SHOT 10 (14.4-16.6) "the rock flies... and lands on the king's tent." — the king shades his eyes, proud... CRASH behind him; slow turn
function sh10(t, cp) { const p = keys(t, [[14.4, { armL: [150, 75], armR: [30, -20] }], [15.1, { armL: [150, 75], armR: [120, -10], hop: 10 }, 0.2, 'back'], [15.98, { armL: [160, 10], armR: [160, -10], hop: 40, sy: 1.12, crouch: 0 }, 0.08, 'snap'], [16.15, { hop: 0, sy: 0.96, armL: [40, 70], armR: [40, -70] }, 0.15, 'back']]);
  const f = faceAt(t, [[14.4, { eye: 'lid', mouth: 'smile', brow: 0.3, look: [-0.3, -1] }], [15.1, { eye: 'happy', mouth: 'grin', brow: 0.6, look: [-0.3, -1] }], [15.98, { eye: 'wide', mouth: 'o', mo: 0.7, brow: 1.6, look: [0, 0] }], [16.28, { eye: 'wide', mouth: 'frown', brow: 1.4, look: [0.9, 0], sweat: 1 }]]);
  KING.put(V(3.1, 0, 12.4), { ...p, headX: 22 * sstep(16.25, 16.55, t), headTilt: 6 * sstep(16.25, 16.55, t), face: f, ...pop(t, [[15.98, -1, 1.4]]) }, cp); }
// SHOT 11 (16.6-20) "An old carpenter builds something strange." — hammering, sawdust, the strange frame grows; the dusty king peeks in
function sh11(t, cp) { const hits = [16.92, 17.32, 17.62, 18.02, 18.9, 19.4]; let ha = -1.6; for (const h of hits) { const u = t - h; if (u > -0.2 && u < 0.25) ha = u < 0 ? lerp(-1.6, -2.6, (u + 0.2) / 0.2) : lerp(-2.6, -1.0, Math.min(1, u / 0.06)); }
  CARP.rig.hamA = ha; const turn = sstep(18.0, 18.2, t);
  CARP.put(V(-9.6, 0, 11.2), { armL: [100 + 30 * (ha + 1.6), 30], armR: [40, -30], prop: hammer, lean: -4 * (1 - turn), ...pop(t, [[18.02, 1, 1.3]]),
    face: t < 18.0 ? { eye: 'lid', mouth: 'smirk', brow: -0.5, look: [-0.8, 0.4] } : { eye: 'lid', mouth: 'grin', brow: -0.7, look: [0.4, 0] } }, cp);
  hits.forEach((h, i) => { if (t > h && t < h + 0.6) DUST.saw.update(t, h, V(-9.9, 1.0, 10.7), 0, true); });
  const peek = sstep(17.0, 17.4, t); KING.put(V(-10.9 + 0.3 * peek, 0, 12.1), { lean: 12 * peek, armL: [30, 30], armR: [150 + 10 * Math.sin(t * 6) * sstep(18.6, 18.9, t), 60], headTilt: -8 * peek, face: t < 18.1 ? { eye: 'wide', mouth: 'frown', brow: 1.2, look: [0.8, 0] } : { eye: 'dot', mouth: 'o', mo: 0.3, brow: 1.6, look: [0.6, -0.2], sweat: 1 } }, cp);
  S(2).put(V(-11.7, 0, 12.5), { lean: 8 * peek, armL: [20, 10], armR: [20, -10], face: { eye: 'dot', mouth: 'flat', brow: 1.0, look: [0.8, 0] } }, cp); }

// ================= CAMERA: move-land-hold, slow (>= 16 frames per move, <= 2 deg per frame) =================
const KS = [
  { t: 0, pos: V(-2.4, 0.6, 8.2), look: V(0.8, 2.6, 1.6), fov: 50, cut: true }, { t: 1.9, pos: V(-2.6, 1.3, 8.6), look: V(0.6, 3.6, 1.0), fov: 50 },
  { t: 1.9, pos: V(3.4, 6.2, 12.0), look: V(4.2, 4.4, -40), fov: 34, cut: true }, { t: 2.95, pos: V(3.5, 6.0, 11.4), look: V(4.6, 4.8, -40), fov: 33 },
  { t: 2.95, pos: V(-5.4, 1.55, 17.3), look: V(-6.8, 0.4, 14.4), fov: 36, cut: true }, { t: 4.2, pos: V(-5.6, 1.45, 16.8), look: V(-6.8, 0.4, 14.4), fov: 36 }, { t: 4.85, pos: V(-5.65, 1.43, 16.7), look: V(-6.8, 0.4, 14.4), fov: 36 },
  { t: 4.85, pos: V(1.9, 1.5, 17.6), look: V(2.5, 1.35, 23), fov: 46, cut: true }, { t: 7.2, pos: V(1.8, 1.5, 15.2), look: V(2.1, 1.3, 20.5), fov: 46 },
  { t: 7.2, pos: V(1.4, 2.3, 31.0), look: V(6.0, 6.0, -75), fov: 24, cut: true }, { t: 8.2, pos: V(1.4, 2.4, 30.3), look: V(6.2, 6.3, -75), fov: 23 },
  { t: 8.2, pos: V(8.6, 2.3, 4.6), look: V(0.9, 2.6, -0.6), fov: 54, cut: true }, { t: 9.7, pos: V(8.1, 2.2, 4.3), look: V(1.2, 2.5, -0.2), fov: 52 }, { t: 10.8, pos: V(7.8, 2.15, 4.1), look: V(1.4, 2.4, 0.0), fov: 51 },
  { t: 10.8, pos: V(4.8, 2.3, -17.5), look: V(0.0, 1.7, -8.5), fov: 46, cut: true }, { t: 12.38, pos: V(4.5, 2.2, -16.8), look: V(0.0, 1.6, -8.6), fov: 45 },
  { t: 12.38, pos: V(8.5, 5.6, -21.5), look: V(0.2, 1.8, -9.5), fov: 46, cut: true }, { t: 13.56, pos: V(9.0, 5.9, -22.4), look: V(0.2, 1.8, -9.6), fov: 46 },
  { t: 13.56, pos: V(8.8, 2.9, -6.8), look: V(0.0, 4.4, -2.6), fov: 60, cut: true }, { t: 14.4, pos: V(9.0, 3.0, -7.0), look: V(0.0, 4.8, -2.4), fov: 60 },
  { t: 14.4, pos: V(2.3, 1.55, 16.6), look: V(4.0, 2.35, 9.6), fov: 46, cut: true }, { t: 15.6, pos: V(2.4, 1.55, 16.2), look: V(4.0, 2.3, 9.6), fov: 46 }, { t: 16.6, pos: V(2.45, 1.55, 16.0), look: V(3.9, 2.0, 9.8), fov: 45 },
  { t: 16.6, pos: V(-8.4, 1.6, 15.8), look: V(-9.9, 1.4, 10.8), fov: 46, cut: true }, { t: 18.3, pos: V(-8.6, 1.58, 15.2), look: V(-9.9, 1.4, 10.9), fov: 44 }, { t: 20.1, pos: V(-8.7, 1.56, 15.0), look: V(-9.9, 1.38, 11.0), fov: 43 },
];
function camAt(t) { let i = 0; while (i < KS.length - 1 && t >= KS[i + 1].t) i++; const a = KS[i], b = KS[Math.min(KS.length - 1, i + 1)];
  let pos, look, fov; if (b === a || b.cut) { pos = a.pos.clone(); look = a.look.clone(); fov = a.fov; } else { const u = clamp((t - a.t) / (b.t - a.t), 0, 1), k = (EASE[b.ease] || EASE.io)(u); pos = a.pos.clone().lerp(b.pos, k); look = a.look.clone().lerp(b.look, k); fov = lerp(a.fov, b.fov, k); }
  pos.x += 0.02 * Math.sin(t * 0.9); pos.y += 0.015 * Math.sin(t * 1.3); look.x += 0.01 * Math.sin(t * 0.7);
  for (const [h, am0] of [[2.52, 0.03], [4.34, 0.01], [9.62, 0.03], [13.58, 0.05], [15.98, 0.06]]) { const d = t - h; if (d > 0 && d < 0.35) { const am = am0 * Math.exp(-d * 11); pos.x += am * Math.sin(d * 80); pos.y += am * Math.cos(d * 70); } }
  return { pos: pos.toArray(), look: look.toArray(), fov, roll: 0 }; }
const composer = makeComposer({ sat: 1.18, con: 1.06, bloom: 0.12 });
const look = () => { REN.toneMapping = THREE.NeutralToneMapping; REN.toneMappingExposure = 1.0; CARD.k = 0.9; sun.intensity = 2.3; sun.color.set(0xffe6c0); hemi.intensity = 0.95; hemi.color.set(0xb8d4ff); hemi.groundColor.set(0x6a5a8a); composer.grade.uniforms.uTint.value.set(1.03, 1.0, 0.97); };
scene.fog = new THREE.FogExp2(0xc8d8ea, 0.0055);
makeRenderer({ CINE: { shots: [{ t0: 0 }] }, camOf: (i, tr) => camAt(tr + T0), setup: (tr, c) => setup(tr + T0, c), fx: () => {}, look: () => look(), composer, DURATION, minY: -5, dis: 0.01, dissolveZoom: 0 });
window.__camAt = (f) => ({ ...camAt(f / 30 + T0), shot: 0 });
(async () => {
  const mk = (o) => new Card(new CharRig(o));
  KING = mk({ body: 'robe', col: '#b3262e', hat: 'crown', hatCol: '#e0a632', goatee: 1, stache: 'big', face0: { eye: 'lid', mouth: 'smirk', brow: -0.3 } });
  CARP = mk({ body: 'apron', col: '#8a6040', shirt: '#e8dcc0', tools: 1, beard: 1, hair: 'side', hairCol: '#c8c4d0', glasses: 1, face0: { eye: 'lid', mouth: 'smirk' } });
  const GC = ['#c9a27a', '#a8835e', '#9a9a6a', '#b8966a', '#8f7a5a', '#b0a080'];
  for (let i = 0; i < 30; i++) { const hel = i % 4 === 1 ? 'brim' : 'helmet'; SOLD.push(mk({ body: 'gambeson', col: GC[i % 6], tabard: '#b8262e', crest: '#f3efe6', belt: '#4a3428', pouch: i % 3 ? null : '#7a5a3a', hat: hel, hatCol: ['#9aa2ae', '#8a909a', '#a8aeb8'][i % 3], nasal: hel === 'helmet' ? 1 : 0, tuft: i % 2, hairCol: ['#3a2a22', '#7a4a2a', '#c8a060'][i % 3], stache: [null, 'small', 'big', null, 'small'][i % 5], goatee: i % 7 === 3 ? 1 : 0, face0: { eye: 'dot', mouth: 'flat' } })); }
  for (let i = 0; i < 3; i++) GUARD.push(mk({ body: 'gambeson', col: '#5a6a4a', tabard: '#4a2f6a', crest: '#1c1424', hat: 'helmet', hatCol: '#7a808a', nasal: 1, stache: i === 1 ? 'big' : null }));
  await sky('kloofendal_48d_partly_cloudy_puresky', { env: 0.55, bg: 1.0 }); await loadModels(['boulder_01', 'rock_moss_set_01']); buildSet(); await ready(); window.ready = true; })();
