// WHY CASTLE STAIRS SPIN CLOCKWISE — full 45.5 s short. Self-designed characters (crig.js), every line acted out literally.
// Places: SPIRAL tower stairs (clockwise going up, newel on the climber's RIGHT) · HALL (knights, the castle lord, historians) · UNEVEN steps.
// Rig note: a card faces the viewer, so the character's anatomical RIGHT hand is the canvas-LEFT arm (armL / swordL).
import * as THREE from 'three';
import { R as REN, scene, cam, sun, hemi, V, std, mesh, sky, ready, makeComposer, Burst } from '../../web/realkit.js';
import { makeRenderer } from '../../web/studio.js';
import { CharRig, keys, faceAt, EASE, RW, RH, FY } from '../../web/crig.js';
import { ENERGY } from '../../stairs/web/energy.js';
import WORDS from './words.js';
import { buildWorld, RISE } from '../../stairs/web/world.js';
export const T0 = 0, DURATION = 45.5;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k, sstep = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const W = (t, a, b) => t >= a && t < b;
const pop = (t, list) => { let tilt = 0, nod = 0; for (const [t0, d = 1, k = 1] of list) { const u = t - t0; if (u < 0 || u > 0.7) continue; const s = Math.exp(-u * 7) * Math.sin(u * 18 + 0.3) * k; tilt += d * 9 * s; nod -= 10 * s; } return { headTilt: tilt, headNod: nod }; };
const blink = (t, seed) => ((t * 0.37 + seed) % 1) < 0.035;
const decay = (t, t0, k = 6) => (t > t0 ? Math.exp(-(t - t0) * k) : 0);
const buzz = (t, t0, f = 85, k = 5) => decay(t, t0, k) * Math.sin((t - t0) * f);
const E = (t) => ENERGY[Math.min(ENERGY.length - 1, Math.max(0, Math.round(t * 30)))] || 0;
const talkF = (t, f) => ({ ...f, mouth: 'talk', ...lipAt(t) });
// sword angle that continues the forearm (+ extra wrist turn, degrees clockwise)
const swL = (a, x = 0) => a[0] + a[1] - 180 + x, swR = (a, x = 0) => 180 - (a[0] + a[1]) + x;
const DEG = Math.PI / 180;

// ---------------- places ----------------
const SPI = new THREE.Group(), HALL = new THREE.Group(), UNV = new THREE.Group(); scene.add(SPI, HALL, UNV);
HALL.position.x = 40; UNV.position.x = 80;
const H = (x, y, z) => V(x + 40, y, z), U = (x, y, z) => V(x + 80, y, z);
// spiral: the stairs world, mirrored so it rises CLOCKWISE seen from above. Step k is at angle k*20deg.
const SP = (k, r = 1.3, dy = 0) => { const a = k * 20 * DEG; return V(Math.cos(a) * r, Math.max(0, Math.floor(k) + 1) * RISE + dy, Math.sin(a) * r); };
const cvTex = (w, h, fn, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
let s0 = 5; const rnd = () => { s0 = (s0 * 16807) % 2147483647; return s0 / 2147483647; };
const stone = (base, rows, cols, rep) => cvTex(1024, 1024, (g, w, h) => { g.fillStyle = '#4a4238'; g.fillRect(0, 0, w, h); const bh = h / rows, bw = w / cols;
  for (let r = 0; r < rows; r++) for (let c = -1; c <= cols; c++) { const x = c * bw + (r % 2) * bw / 2 + rnd() * 6, y = r * bh; const col = new THREE.Color(base).multiplyScalar(0.84 + rnd() * 0.28);
    g.fillStyle = '#' + col.getHexString(); g.beginPath(); g.roundRect(x + 5, y + 5, bw - 10, bh - 10, 12); g.fill(); g.fillStyle = 'rgba(255,250,235,0.15)'; g.beginPath(); g.roundRect(x + 10, y + 8, bw - 26, 10, 5); g.fill(); } }, rep);
const flameTex = cvTex(128, 256, (g) => { const gr = g.createRadialGradient(64, 170, 4, 64, 150, 90); gr.addColorStop(0, 'rgba(255,250,210,1)'); gr.addColorStop(0.35, 'rgba(255,190,70,0.95)'); gr.addColorStop(0.7, 'rgba(230,90,20,0.6)'); gr.addColorStop(1, 'rgba(200,40,0,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(64, 10); g.bezierCurveTo(120, 120, 110, 230, 64, 240); g.bezierCurveTo(18, 230, 8, 120, 64, 10); g.fill(); });
const TORCH = [];
const torch = (G, x, y, z) => { G.add(mesh(new THREE.BoxGeometry(0.06, 0.3, 0.06), std(0x2a2620, { m: 0.5 }), x, y, z)); const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); f.scale.set(0.2, 0.38, 1); f.position.set(x, y + 0.32, z + 0.04); G.add(f); const L = new THREE.PointLight(0xffa850, 5, 6, 1.5); L.position.set(x, y + 0.35, z + 0.45); G.add(L); TORCH.push({ f, L }); };
let STAIRS, ARROW, ARROWHEAD, ARROW_PTS, UST = [], SPARKS = [], WSP;
const CL = [9.42, 10.96, 11.74, 12.3, 18.26, 20.52];   // every CLANG of a sword on the newel
function buildSpiral() { const before = new Set(scene.children); WSP = buildWorld(); for (const o of [...scene.children]) if (!before.has(o) && o !== SPI && o !== HALL && o !== UNV) SPI.add(o);
  // the clockwise arrow (drawn on over the steps)
  const pts = []; for (let i = 0; i <= 160; i++) { const k = 18 + i * (15 / 160); pts.push(SP(k, 1.9, 0.1 + (k - Math.floor(k)) * RISE)); } ARROW_PTS = pts;
  const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 320, 0.09, 10, false); ARROW = new THREE.Mesh(tube, new THREE.MeshBasicMaterial({ color: 0xff3a2a, toneMapped: false })); ARROW.renderOrder = 5; scene.add(ARROW);
  ARROWHEAD = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 16), ARROW.material); scene.add(ARROWHEAD);
  SPARKS = CL.map((t, i) => new Burst({ n: 28, dur: 0.04, life: 0.4, speed: [2.5, 6.5], dir: [0, 0.4, 0], spread: 1.1, g: -7, size: [0.04, 0.1], tex: 'spark', add: true, seed: 3 + i })); }
function buildHall() { const G = HALL;
  G.add(mesh(new THREE.PlaneGeometry(18, 9), new THREE.MeshStandardMaterial({ map: stone('#b0a28a', 9, 5, [4, 2.2]), roughness: 0.95 }), -0.5, 3.5, -1.2, false));
  const fl = mesh(new THREE.PlaneGeometry(18, 8), new THREE.MeshStandardMaterial({ map: stone('#8a7e6c', 4, 4, [5, 2]), roughness: 0.95 }), -0.5, 0, 2.5, false); fl.rotation.x = -Math.PI / 2; G.add(fl);
  STAIRS = new THREE.Group(); STAIRS.position.set(2.6, 0, -0.75); G.add(STAIRS);
  const top = new THREE.MeshStandardMaterial({ map: stone('#c8baa0', 1, 2, [1, 1]), roughness: 0.9 }), face = std(0x8a7a64, { r: 0.95 });
  for (let i = 0; i < 11; i++) { const h = (i + 1) * 0.2; STAIRS.add(mesh(new THREE.BoxGeometry(0.34, h, 0.8), [face, face, top, face, face, face], -1.7 + i * 0.34, h / 2, 0)); STAIRS.add(mesh(new THREE.BoxGeometry(0.35, 0.03, 0.82), std(0x6a5c4a), -1.7 + i * 0.34, h - 0.015, 0)); }
  STAIRS.add(mesh(new THREE.BoxGeometry(0.06, 2.4, 0.06), std(0x5a3a22), -1.75, 1.2, 0.42)); const rail = mesh(new THREE.BoxGeometry(4.0, 0.06, 0.06), std(0x5a3a22), 0.0, 1.7, 0.42); rail.rotation.z = Math.atan2(0.2, 0.34); STAIRS.add(rail);
  const win = (x) => G.add(mesh(new THREE.PlaneGeometry(0.8, 1.4), new THREE.MeshBasicMaterial({ map: cvTex(256, 448, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6aa8e8'); gr.addColorStop(1, '#cfe6f6'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; for (const [x2, y, r] of [[70, 280, 40], [110, 265, 50], [160, 280, 36]]) { g.beginPath(); g.arc(x2, y, r, 0, 7); g.fill(); } g.fillStyle = '#3a2a1e'; g.fillRect(w / 2 - 8, 0, 16, h); g.fillRect(0, h * 0.45, w, 14); g.strokeStyle = '#5a4634'; g.lineWidth = 26; g.strokeRect(0, 0, w, h); }), toneMapped: false }), x, 3.0, -1.18, false));
  win(-1.3); win(-4.6);
  const ban = (x, col) => G.add(mesh(new THREE.PlaneGeometry(0.7, 1.5), new THREE.MeshStandardMaterial({ map: cvTex(128, 280, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); g.fillStyle = '#e8d8b0'; g.beginPath(); g.moveTo(w / 2, 50); g.lineTo(w / 2 + 34, 110); g.lineTo(w / 2, 170); g.lineTo(w / 2 - 34, 110); g.closePath(); g.fill(); g.fillRect(0, h - 16, w, 16); }), roughness: 0.9 }), x, 3.3, -1.16, false));
  ban(-2.6, '#a8282a'); ban(0.2, '#a8282a'); ban(-6.0, '#2a4a8a');
  for (const x of [-2.0, 1.2, -5.3]) torch(G, x, 2.2, -1.14);
  // the historians' table with an open book and a candle
  const wood = std(0x7a4a2a, { r: 0.8 }); G.add(mesh(new THREE.BoxGeometry(1.3, 0.08, 0.7), wood, -4.25, 0.78, 0.2)); for (const [x, z] of [[-4.8, -0.05], [-3.7, -0.05], [-4.8, 0.45], [-3.7, 0.45]]) G.add(mesh(new THREE.BoxGeometry(0.07, 0.78, 0.07), wood, x, 0.39, z));
  const pg = new THREE.MeshStandardMaterial({ map: cvTex(256, 160, (g, w, h) => { g.fillStyle = '#f4ead0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a7a60'; g.lineWidth = 3; for (let y = 24; y < h - 10; y += 16) { g.beginPath(); g.moveTo(14, y); g.lineTo(w / 2 - 12, y); g.moveTo(w / 2 + 12, y); g.lineTo(w - 14, y); g.stroke(); } g.fillStyle = '#5a3a22'; g.fillRect(w / 2 - 2, 0, 4, h); }), roughness: 0.9 });
  const book = mesh(new THREE.PlaneGeometry(0.5, 0.32), pg, -4.25, 0.83, 0.25, false); book.rotation.x = -Math.PI / 2 + 0.25; G.add(book); }
const UX0 = -2.4, UW = 0.62, UN = 10, UEVEN = 0.24, UH = [0.14, 0.36, 0.12, 0.42, 0.2, 0.1, 0.38, 0.16, 0.32, 0.22];
let UH_NOW = UH.map(() => UEVEN);
function buildUneven() { const G = UNV;
  G.add(mesh(new THREE.PlaneGeometry(16, 10), new THREE.MeshStandardMaterial({ map: stone('#a89a82', 10, 5, [4, 2.5]), roughness: 0.95 }), 0.5, 4, -1.0, false));
  const fl = mesh(new THREE.PlaneGeometry(16, 6), new THREE.MeshStandardMaterial({ map: stone('#7e7262', 4, 4, [5, 2]), roughness: 0.95 }), 0.5, 0, 2, false); fl.rotation.x = -Math.PI / 2; G.add(fl);
  const top = new THREE.MeshStandardMaterial({ map: stone('#b8aa90', 1, 2, [1, 1]), roughness: 0.9 }); const FACETEX = stone('#9a8a74', 4, 1, [1, 1]);
  for (let i = 0; i < UN; i++) { const face = new THREE.MeshStandardMaterial({ map: FACETEX, color: 0xb8a890, roughness: 0.95, emissive: 0xffc860, emissiveIntensity: 0 }); const g = new THREE.BoxGeometry(UW - 0.01, 1, 1.2); g.translate(0, 0.5, 0);
    const m = mesh(g, [face, face, top, face, face, face], UX0 + (i + 0.5) * UW, 0, -0.35); G.add(m); UST.push({ m, face }); }
  for (const x of [-2.6, 0.6, 3.4]) torch(G, x, 2.6, -0.95);
  const slit = (x) => G.add(mesh(new THREE.PlaneGeometry(0.18, 0.9), new THREE.MeshBasicMaterial({ color: 0xfff2d0, toneMapped: false }), x, 3.6, -0.98, false)); slit(-1.0); slit(2.0); }
const utop = (i) => { let y = 0; for (let j = 0; j <= Math.min(i, UN - 1); j++) y += UH_NOW[j]; return i < 0 ? 0 : y; };
const ufloorAt = (x) => { const i = Math.floor((x - UX0) / UW); return i < 0 ? 0 : utop(Math.min(i, UN - 1)); };

// ---------------- the cast ----------------
const K = 1.85 / 900;
// CARDS v2: lit by the scene's key light (half-Lambert on a bulge normal taken from the blurred alpha, violet shadow side)
// + a shadow twin that turns to face the sun so every character throws a real shadow on the floor/steps.
const SUNV = V(), QI = new THREE.Quaternion(); let NOW = 0, CARD_K = 1;
class Card { constructor(rig) { this.rig = rig; this.tex = new THREE.CanvasTexture(rig.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const geo = new THREE.PlaneGeometry(RW * K, RH * K); geo.translate(0, (FY - RH / 2) * K, 0);
    const mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, alphaTest: 0.3, toneMapped: false, color: 0xf6f1ea }); this.uL = { value: V(0, 0, 1) }; this.uK = { value: 1 };
    mat.onBeforeCompile = (sh) => { sh.uniforms.uL = this.uL; sh.uniforms.uK = this.uK; sh.fragmentShader = 'uniform vec3 uL; uniform float uK;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 dd = vec2(0.011, 0.0085); float bi = 3.2;
        float gx = texture2D(map, vMapUv + vec2(dd.x, 0.0), bi).a - texture2D(map, vMapUv - vec2(dd.x, 0.0), bi).a;
        float gy = texture2D(map, vMapUv + vec2(0.0, dd.y), bi).a - texture2D(map, vMapUv - vec2(0.0, dd.y), bi).a;
        vec3 n = normalize(vec3(-gx * 2.2, -gy * 2.2, 1.0)); float hl = 0.5 + 0.5 * dot(n, normalize(uL));
        vec3 lit = mix(vec3(0.70, 0.66, 0.88), vec3(1.08, 1.04, 0.98), smoothstep(0.18, 0.92, hl));
        diffuseColor.rgb *= mix(vec3(1.0), lit, uK); }`); };
    mat.customProgramCacheKey = () => 'card-lit';
    this.m = new THREE.Mesh(geo, mat); this.m.frustumCulled = false; this.m.visible = false; this.m.castShadow = false; scene.add(this.m);
    this.sh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); this.sh.castShadow = true; this.sh.frustumCulled = false; this.sh.visible = false;
    this.sh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.tex, alphaTest: 0.5 }); scene.add(this.sh); }
  hide() { this.m.visible = this.sh.visible = false; }
  put(p, pose, cp, bill = false) { this.m.visible = true; this.m.position.copy(p); if (bill) this.m.lookAt(cp); else this.m.rotation.set(0, Math.atan2(cp.x - p.x, cp.z - p.z), 0);
    this.rig.draw({ t: NOW, ...pose }); this.tex.needsUpdate = true;
    SUNV.copy(sun.position).sub(sun.target.position).normalize(); this.m.updateMatrixWorld(); QI.copy(this.m.quaternion).invert(); this.uL.value.copy(SUNV).applyQuaternion(QI); this.uK.value = CARD_K;
    this.sh.visible = true; this.sh.position.copy(p); this.sh.rotation.set(0, Math.atan2(SUNV.x, SUNV.z), 0); } }
// INK HULLS: inverted hull (back faces, pushed out) on the code-built set pieces -> the kit's ink outlines, constant width
const HULL = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uW: { value: 0.011 }, uC: { value: V() } },
  vertexShader: 'uniform float uW; uniform vec3 uC; void main(){ vec3 d = sign(position - uC); mat3 M = mat3(modelMatrix); vec4 wp = modelMatrix * vec4(position, 1.0); wp.xyz += (normalize(M[0]) * d.x + normalize(M[1]) * d.y + normalize(M[2]) * d.z) * uW; gl_Position = projectionMatrix * viewMatrix * wp; }',
  fragmentShader: 'void main(){ gl_FragColor = vec4(0.13, 0.09, 0.11, 1.0); }' });
function inkHulls(root) { const list = []; root.traverse((m) => { if (!m.isMesh || m.userData.hull || !m.geometry) return; const ty = m.geometry.type; if (!['BoxGeometry', 'CylinderGeometry'].includes(ty)) return;
    if (ty === 'CylinderGeometry' && m.geometry.parameters.openEnded) return; const mats = Array.isArray(m.material) ? m.material : [m.material]; if (mats.some((q) => q.isMeshBasicMaterial || q.transparent)) return; list.push(m); });
  for (const m of list) { m.geometry.computeBoundingBox(); const mt = HULL.clone(); mt.uniforms.uC.value = m.geometry.boundingBox.getCenter(V()); mt.uniforms.uW = HULL.uniforms.uW; const h = new THREE.Mesh(m.geometry, mt); h.userData.hull = true; h.castShadow = false; h.receiveShadow = false; m.add(h); } }
// LIP-SYNC v2: words -> syllables -> vowel shapes (aa / ee / oo) and closed m/b/p, held on 2s, opening scaled by loudness
const SYL = (() => { const out = []; for (const { w, s, e } of WORDS) { const lw = w.toLowerCase().replace(/[^a-z]/g, ''); const grp = lw.match(/[aeiouy]+[^aeiouy]*/g) || [lw]; const n = Math.max(1, grp.length); const lead = lw.match(/^[^aeiouy]*/)[0];
    grp.forEach((gq, i) => { const v = gq.match(/[aeiouy]+/)?.[0] || 'a'; const sh = /oo|ou|o|u|w/.test(v) ? 'oo' : /ee|i|e|y/.test(v) ? 'ee' : 'aa'; const c0 = i === 0 ? lead : (grp[i - 1].match(/[^aeiouy]*$/) || [''])[0];
      out.push({ s: s + (e - s) * i / n, e: s + (e - s) * (i + 1) / n, sh: sh === 'ee' && /a/.test(v) ? 'aa' : sh, closed: /[mbp]$/.test(c0) || /^[mbp]/.test(c0) }); }); } return out; })();
const lipAt = (t) => { const q = Math.floor(t * 15) / 15; const S = SYL.find((o) => q >= o.s && q < o.e); if (!S) return { shape: 'mbp', mo: 0 }; const u = (q - S.s) / (S.e - S.s);
  if (S.closed && u < 0.3) return { shape: 'mbp', mo: 0 }; return { shape: S.sh, mo: clamp(E(q) * 1.7, 0.25, 1) }; };
let CAST = [], KING, VIZ, TINK, FARM, DEF, DEF2, ATT, FR = [], HIS1, HIS2, MASON;
const hammer = (g, rig) => { const h = rig.handL; g.save(); g.translate(h[0], h[1]); g.rotate(rig.hamA || 0); g.strokeStyle = '#2c1d27'; g.lineWidth = 7; g.fillStyle = '#7a4a2a'; g.beginPath(); g.roundRect(-8, -150, 16, 150, 6); g.fill(); g.stroke(); g.fillStyle = '#7a7e88'; g.beginPath(); g.roundRect(-46, -190, 92, 50, 8); g.fill(); g.stroke(); g.fillStyle = '#2c1d27'; g.beginPath(); g.arc(0, 0, 16, 0, 7); g.fill(); g.restore(); };

// ================= PERFORMANCE (t = story time) =================
const PLACE = (t) => (t < 5.0 ? 'S' : t < 6.25 ? 'H' : t < 26.08 ? 'S' : t < 33.3 ? 'U' : t < 42.96 ? 'H' : 'S');
function setup(t, cp) {
  NOW = t; for (const c of CAST) c.hide();
  const pl = PLACE(t); SPI.visible = pl === 'S'; const cutOpen = t >= 23.84 && t < 26.08; WSP?.steps?.forEach((m, k) => { m.visible = !(cutOpen && k > 13); }); HALL.visible = pl === 'H'; UNV.visible = pl === 'U'; ARROW.visible = ARROWHEAD.visible = false;
  const tint = pl === 'S' ? 0xeadfce : 0xf6f1ea; for (const c of CAST) c.m.material.color.setHex(tint);
  TORCH.forEach((o, i) => { const f = 1 + 0.12 * Math.sin(t * 13 + i * 2); o.f.scale.set(0.2 * f, 0.38 * (2 - f), 1); o.L.intensity = 5 * f; });
  WSP.torches.forEach((T, i) => { const f = 1 + 0.12 * Math.sin(t * 13 + i * 2) + 0.06 * Math.sin(t * 31 + i); T.fl.scale.set(0.22 * f, 0.42 * (2 - f), 1); T.L.intensity = 6 * f; });
  SPARKS.forEach((B, i) => B.update(t, CL[i], () => CONTACT(i), 0, pl === 'S' && W(t, CL[i], CL[i] + 0.5)));
  if (t < 2.22) shot1(t, cp); else if (t < 5.0) shot2(t, cp); else if (t < 6.25) shot3(t, cp); else if (t < 12.62) shot4(t, cp); else if (t < 16.84) shot5(t, cp);
  else if (t < 23.84) shot6(t, cp); else if (t < 26.08) shot8(t, cp); else if (t < 33.3) shotU(t, cp); else if (t < 40.44) shotLord(t, cp); else if (t < 42.96) shotHist(t, cp); else shotEnd(t, cp);
}
// --- knights' looks ---
const ATT_K = 9, ATT_R = 1.15, FR_K = [7.7, 6.4, 5.1, 3.8, 2.5], FR_R = [1.7, 1.25, 2.0, 1.4, 1.9];
const CONTACT = (i) => (i < 4 ? SP(ATT_K + 0.25, 0.5, 1.45) : SP(ATT_K + 0.3, 0.5, 1.45));
const kface = (f) => (f && (f.eye === 'dot' || f.eye === 'lid') && blink(T_, 0.3) ? { ...f, eye: 'closed' } : f); let T_ = 0;

// SHOT 1 — "This castle staircase is a trap." low in the tower, looking up the curve; on "trap" the defender drops in, sword up
function shot1(t, cp) { T_ = t; const u = clamp((t - 1.38) / 0.26, 0, 1), k = lerp(23.5, 20.2, EASE.out(u)), hop = Math.sin(Math.PI * u) * 0.55;
  const p = keys(t, [[0, { armL: [150, 10], armR: [150, -10], sy: 1 }], [1.64, { armL: [170, 0], armR: [60, -90], crouch: 0.25, sy: 0.9 }, 0.06, 'snap'], [1.82, { crouch: 0, sy: 1.04 }, 0.12, 'back'], [2.0, { sy: 1 }, 0.1]]);
  const f = t < 1.64 ? { eye: 'wide', mouth: 'o', mo: 0.4, brow: 1 } : { eye: 'lid', mouth: 'grin', brow: -0.9, look: [0, 0.4] };
  if (t > 1.3) DEF.put(SP(k, 2.2, hop), { ...p, swordL: swL(p.armL, 10), face: f, ...pop(t, [[1.64, -1, 1.3]]) }, cp, true); }
// SHOT 2 — "Look closely. It spins clockwise. On purpose." from high above; a red arrow draws itself round the steps, clockwise
function shot2(t, cp) { const u = EASE.io(clamp((t - 3.0) / 1.0, 0, 1)); if (u > 0) { const n = ARROW.geometry.index.count, seg = Math.floor(u * 320); ARROW.visible = ARROWHEAD.visible = true; ARROW.geometry.setDrawRange(0, Math.max(6, Math.floor(seg / 320 * n / 6) * 6));
    const i = Math.min(ARROW_PTS.length - 2, Math.floor(u * (ARROW_PTS.length - 1))), a = ARROW_PTS[i], b = ARROW_PTS[i + 1]; ARROWHEAD.position.copy(a); ARROWHEAD.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
    const pulse = 1 + 0.35 * decay(t, 4.22, 6) * Math.abs(Math.sin((t - 4.22) * 14)); ARROWHEAD.scale.setScalar(pulse); ARROW.scale.setScalar(1); }
  // the defender trots up the spiral, clockwise, ahead of the arrow
  T_ = t; const k = 20.2 + 12 * EASE.io(clamp((t - 2.9) / 1.4, 0, 1)), ph = t * 16;
  DEF.put(SP(k, 2.3, 0.05 * Math.abs(Math.sin(ph))), { legL: [22 * Math.sin(ph), 12], legR: [-22 * Math.sin(ph), 12], armL: [150, 10], armR: [40, -30], swordL: swL([150, 10]), face: t > 4.22 ? { eye: 'happy', mouth: 'grin', brow: 0.6 } : { eye: 'dot', mouth: 'smile', brow: 0.4 } }, cp, true); }
// SHOT 3 — "Most knights are right-handed," a line of invaders in the hall: sword hands (their RIGHT) shoot up together
function shot3(t, cp) { T_ = t; [ATT, FR[0], FR[1], FR[2]].forEach((C, i) => { const x = -1.15 + i * 0.77, d = i * 0.04;
    const p = keys(t, [[5.0, { armL: [20, 10], armR: [20, -10], sy: 1 }], [5.18 + d, { armL: [40, 80], armR: [30, -20], hop: 18, sy: 1.04 }, 0.07, 'snap'], [5.34 + d, { hop: 0, sy: 1 }, 0.12, 'back'],
      [5.5 + d, { crouch: 0.22, sy: 0.94 }, 0.1, 'io'], [5.62 + d, { crouch: 0, armL: [172, -4], hop: 34, sy: 1.08 }, 0.07, 'snap'], [5.86 + d, { hop: 0, sy: 1 }, 0.12, 'back']]);
    const f = t < 5.6 ? { eye: 'dot', mouth: 'flat', brow: -0.4 } : { eye: 'lid', mouth: 'grin', brow: -0.6 };
    C.put(H(x, 0, 0.3 - (i % 2) * 0.25), { ...p, swordL: swL(p.armL, t < 5.5 ? 60 : 0), face: kface(f), ...pop(t, [[5.18 + d, 1, 0.8], [5.62 + d, -1, 1.2]]) }, cp); }); }
// SHOT 4 — "So when invaders charge UP the stairs, their sword arm smashes into the wall. Every. Single. Swing."
const attSwings = (t, list) => { // list: [windupStart, hit]
  let p = null; for (const [w, h] of list) { if (t < w - 0.02 || t > h + 0.55) continue;
    p = keys(t, [[w, { armL: [45, 60], lean: 0 }], [h - 0.06, { armL: [175, -20], lean: -10, sy: 1.05, crouch: 0.1 }, Math.min(0.2, h - w - 0.06), 'io'], [h, { armL: [95, 0], lean: 12, sy: 0.97, crouch: 0 }, 0.06, 'snap'], [h + 0.5, { armL: [80, 20], lean: 4, sy: 1 }, 0.3, 'io']]); }
  return p; };
function shot4(t, cp) { T_ = t;
  const charge = (t0, kFrom, kTo, dur) => { const u = clamp((t - t0) / dur, 0, 1); return { k: lerp(kFrom, kTo, u), run: u > 0 && u < 1 }; };
  const a = charge(6.3, 5.0, ATT_K, 1.5), ph = t * 17;
  let p = keys(t, [[6.25, { armL: [150, 20], armR: [150, -20], lean: -8 }], [8.5, { armL: [45, 60], armR: [20, -10], lean: 0 }, 0.16, 'back']]);
  const sw = attSwings(t, [[9.12, CL[0]], [10.74, CL[1]], [11.56, CL[2]], [12.14, CL[3]]]); if (sw) p = { ...p, ...sw };
  if (a.run) { p.legL = [26 * Math.sin(ph), 14]; p.legR = [-26 * Math.sin(ph), 14]; }
  const b = CL.slice(0, 4).reduce((s, c, i) => s + buzz(t, c, 90, 4.5) * (1 + i * 0.25), 0);
  let f = faceAt(t, [[6.25, { eye: 'lid', mouth: 'teeth', brow: -1.2 }], [8.5, { eye: 'lid', mouth: 'smirk', brow: -0.8 }], [9.1, { eye: 'lid', mouth: 'teeth', brow: -1.4 }], [CL[0], { eye: 'wide', mouth: 'o', mo: 0.6, brow: 1.4 }], [10.42, { eye: 'lid', mouth: 'flat', brow: 0 }],
    [10.74, { eye: 'lid', mouth: 'teeth', brow: -1.5 }], [CL[1], { eye: 'x', mouth: 'o', mo: 0.5, brow: 1.2 }], [11.5, { eye: 'lid', mouth: 'teeth', brow: -1.8 }], [CL[2], { eye: 'x', mouth: 'teeth', brow: 1.3 }], [12.08, { eye: 'lid', mouth: 'teeth', brow: -2 }], [CL[3], { eye: 'swirl', mouth: 'o', mo: 0.7, brow: 1.5 }]]);
  ATT.put(SP(a.k, ATT_R, a.run ? 0.06 * Math.abs(Math.sin(ph)) : 0), { ...p, swordL: swL(p.armL, 4 * b), armL: [p.armL[0] + 8 * b, p.armL[1]], headX: 6 * b, face: kface(f),
    ...pop(t, [[7.36, -1, 0.8], [8.5, 1, 0.7], ...CL.slice(0, 4).map((c, i) => [c, i % 2 ? 1 : -1, 1 + 0.2 * i])]) }, cp);
  FR.forEach((C, i) => { const c = charge(6.4 + i * 0.12, FR_K[i] - 3.5, FR_K[i], 1.5); const pf = keys(t, [[6.25, { armL: [150, 20], armR: [150, -20], lean: -8 }], [8.4, { armL: [45, 60], armR: [25, -10], lean: 0 }, 0.2, 'io']]);
    if (c.run) { pf.legL = [26 * Math.sin(ph + i), 14]; pf.legR = [-26 * Math.sin(ph + i), 14]; }
    const peek = t > CL[0]; C.put(SP(c.k, FR_R[i], c.run ? 0.06 * Math.abs(Math.sin(ph + i)) : 0), { ...pf, swordL: swL(pf.armL), face: kface(peek ? { eye: 'wide', mouth: 'o', mo: 0.3, brow: 1, look: [0.6, -0.6] } : { eye: 'lid', mouth: 'teeth', brow: -1 }) }, cp); }); }
// SHOT 5 — "But the defender coming DOWN? His sword arm swings free. 'Come on up, boys!'" looking up the stairs at him
function shot5(t, cp) { T_ = t; const u = clamp((t - 12.9) / 1.0, 0, 1), k = lerp(15.2, 12.2, u), walking = u > 0 && u < 1, ph = t * 12;
  let p = keys(t, [[12.62, { armL: [40, 70], armR: [40, -125], lean: 0 }], [14.1, { armL: [40, 70], armR: [40, -125] }, 0.1]]);
  if (t > 14.6 && t < 15.6) { const w = (t - 14.6) * 13; p.armL = [110 + 70 * Math.sin(w), 20 + 30 * Math.cos(w)]; p.lean = 6 * Math.sin(w); }
  if (t >= 15.6) p = { ...p, ...keys(t, [[15.6, { armL: [40, 70], armR: [80, -40] }, 0.12], [15.84, { armR: [95, -120] }, 0.08, 'snap'], [16.08, { armR: [95, -40] }, 0.08, 'snap'], [16.38, { armR: [95, -125] }, 0.08, 'snap'], [16.6, { armR: [95, -45] }, 0.1, 'snap']]) };
  if (walking) { p.legL = [18 * Math.sin(ph), 10]; p.legR = [-18 * Math.sin(ph), 10]; }
  let f = faceAt(t, [[12.62, { eye: 'lid', mouth: 'smirk', brow: 0.4 }], [14.6, { eye: 'happy', mouth: 'grin', brow: 0.8 }], [15.6, { eye: 'lid', mouth: 'smirk', brow: -0.6 }]]);
  if (W(t, 15.68, 16.8)) f = talkF(t, { eye: 'lid', brow: -0.5 });
  DEF.put(SP(k, 1.45, walking ? 0.05 * Math.abs(Math.sin(ph)) : 0), { ...p, swordL: swL(p.armL, 15), face: kface(f), ...pop(t, [[12.94, 1, 0.7], [14.1, -1, 0.8], [14.78, 1, 1], [15.68, -1, 1], [16.38, 1, 0.8]]) }, cp); }
// SHOT 6/7 — "The attacker swings. CLANG. Wall. Swings again. CLANG. Wall. The defender just pokes him. Boop."
// from above, behind the defender (back view): his sword hangs on the open side; the attacker's sword hits the newel every time
const DEF_K = 12.2, DEF_R = 1.65;
function shot6(t, cp) { T_ = t;
  let p = keys(t, [[16.84, { armL: [40, 60], armR: [20, -10] }]]); const sw = attSwings(t, [[17.32, 18.26], [19.78, 20.52]]); if (sw) p = { ...p, ...sw };
  if (W(t, 17.32, 18.12)) p.armL = [175 + 4 * Math.sin(t * 60), -20];   // holds the wind-up… trembling
  const b = buzz(t, CL[4], 90, 4.5) + 1.4 * buzz(t, CL[5], 95, 3.8);
  let fall = t >= 23.84 ? 1 : 0;
  let f = faceAt(t, [[16.84, { eye: 'lid', mouth: 'teeth', brow: -1.2 }], [17.32, { eye: 'lid', mouth: 'teeth', brow: -1.8 }], [CL[4], { eye: 'x', mouth: 'o', mo: 0.6, brow: 1.4 }], [19.0, { eye: 'lid', mouth: 'flat', brow: 0 }],
    [19.6, { eye: 'lid', mouth: 'teeth', brow: -2 }], [CL[5], { eye: 'x', mouth: 'teeth', brow: 1.5 }], [21.16, { eye: 'lid', mouth: 'flat', brow: 0.2 }], [22.3, { eye: 'wide', mouth: 'o', mo: 0.2, brow: 0.8, look: [-0.6, -0.5] }],
    [23.28, { eye: 'wide', mouth: 'o', mo: 0.5, brow: 1.4, look: [-0.3, -0.9] }], [23.5, { eye: 'swirl', mouth: 'o', mo: 0.3, brow: 1.2 }]]);
  if (t > 22.2) p = { ...p, ...keys(t, [[22.2, { armL: [30, 30], armR: [20, -10], lean: 0 }, 0.15], [23.32, { lean: -8, sy: 1.04 }, 0.05, 'snap'], [23.6, { lean: -14, armL: [120, 0], armR: [120, 0] }, 0.2, 'io']]) };
  ATT.put(SP(ATT_K, ATT_R), { ...p, swordL: swL(p.armL, 4 * b), headX: 6 * b, headTilt: t > 21.16 && t < 22.2 ? 8 : 0, face: kface(f), ...pop(t, [[17.32, -1, 1], [CL[4], 1, 1.2], [19.0, -1, 0.5], [CL[5], -1, 1.5], [21.16, 1, 0.6], [23.28, 1, 1.4]]) }, cp);
  // the defender, back to us, relaxed; the poke
  let q = keys(t, [[16.84, { armR: [150, 60], armL: [40, -125], lean: 0 }], [18.32, { sy: 0.95 }, 0.05, 'snap'], [18.6, { sy: 1 }, 0.15], [20.58, { sy: 0.95 }, 0.05, 'snap'], [20.86, { sy: 1 }, 0.15],
    [22.24, { armR: [120, 30], lean: 8, crouch: 0.15 }, 0.16, 'io'], [22.38, { armR: [-112, 0], lean: -10, crouch: 0 }, 0.07, 'snap'], [23.1, { armR: [-108, 0] }, 0.3, 'io'], [23.28, { armR: [-122, 0], lean: -14 }, 0.05, 'snap'], [23.55, { armR: [150, 60], lean: 0 }, 0.2, 'io']]);
  DEF.put(SP(DEF_K, DEF_R), { ...q, back: true, swordR: swR(q.armR, q.armR[0] < 0 ? 0 : -40), ...pop(t, [[18.3, 1, 0.6], [20.56, -1, 0.7], [22.38, 1, 0.8]]) }, cp);
  FR.forEach((C, i) => { if (i > 1) return; C.put(SP(FR_K[i], FR_R[i]), { armL: [45, 60], armR: [25, -10], swordL: swL([45, 60]), face: kface(W(t, 18.26, 22) ? { eye: 'wide', mouth: 'o', mo: 0.3, brow: 1.1 } : { eye: 'lid', mouth: 'flat', brow: -0.6 }), ...pop(t, [[18.3 + i * 0.05, 1, 0.7], [20.56 + i * 0.05, -1, 0.8]]) }, cp); }); }
// SHOT 8 — "Down he goes, taking five friends with him," the tower cut open: they all tumble down the spiral like dominoes
function shot8(t, cp) { T_ = t; const t0 = 23.86;
  const slideK = (k0, th) => { const s = Math.max(0, t - th); return Math.max(-1.6, k0 - s * 6.5); };
  const tumble = (C, k0, r, th, i, isAtt) => { const s = t - th; const k = slideK(k0, th); const rot = s > 0 ? (i % 2 ? -1 : 1) * (90 * EASE.out(clamp(s / 0.25, 0, 1)) + (k > -1.5 ? s * 540 : 0)) : 0;
    const bounce = s > 0 ? (k > -1.5 ? 0.25 * Math.abs(Math.sin(s * 14 + i)) : 0) + 0.32 * clamp(s / 0.25, 0, 1) + i * 0.06 : 0;
    C.put(SP(k, r, bounce), { armL: s > 0 ? [160, 0] : [45, 60], armR: s > 0 ? [160, 0] : [25, -10], legL: s > 0 ? [40, -20] : null, legR: s > 0 ? [-40, 20] : null, rot, swordL: s > 0 ? null : swL([45, 60]),
      face: s > 0 ? { eye: k < -1.5 ? 'swirl' : 'wide', mouth: 'o', mo: 0.8, brow: 1.6 } : { eye: 'wide', mouth: 'o', mo: 0.3, brow: 1.1, look: [0.5, -0.7] } }, cp, true); };
  tumble(ATT, ATT_K, ATT_R, t0, 0, true);
  FR.forEach((C, i) => { const hitAt = t0 + (ATT_K - FR_K[i]) / 6.5 + 0.05; tumble(C, FR_K[i], FR_R[i], hitAt, i + 1); });
  // the defender waves bye-bye from above
  const w = t > 24.2 ? { armL: [150 + 16 * Math.sin(t * 16), 25 * Math.sin(t * 16)] } : {};
  DEF.put(SP(DEF_K, DEF_R), { armR: [150, 60], armL: [40, -125], ...w, swordR: swR([150, 60], -40), face: { eye: 'happy', mouth: 'grin', brow: 0.8 } }, cp, true); }
// SHOTS 9/10 — "And the steps? Built uneven on purpose. Some tall, some short. The defenders knew them by heart. The invaders tripped on every one."
function shotU(t, cp) { T_ = t;
  for (let i = 0; i < UN; i++) { const u = clamp((t - 27.22 - i * 0.04) / 0.32, 0, 1); let h = lerp(UEVEN, UH[i], EASE.back(u)); if (i === 3) h += 0.14 * sstep(28.5, 28.62, t) * (1 - sstep(29.0, 29.2, t)); if (i === 5) h -= 0.05 * sstep(29.3, 29.4, t) * (1 - sstep(29.8, 29.95, t)); UH_NOW[i] = h; }
  UST.forEach((s, i) => { s.m.scale.y = utop(i); s.face.emissiveIntensity = (i === 3 ? 0.5 * sstep(28.5, 28.62, t) * (1 - sstep(29.0, 29.2, t)) : 0) + (i === 5 ? 0.5 * sstep(29.3, 29.4, t) * (1 - sstep(29.8, 29.95, t)) : 0); });
  if (t < 29.96) { // the mason: taps the steps into shape, then shows "tall" and "short"
    const x = lerp(-3.0, -2.95, 0), tap = t > 26.9 && t < 27.6 ? Math.max(0, Math.sin((t - 26.9) * 22)) : 0; MASON.rig.hamA = -0.2 - 1.2 * tap;
    let p = keys(t, [[26.08, { armL: [60, 40], armR: [30, -20] }], [27.2, { armL: [70, 50] }, 0.1], [27.9, { armL: [40, 30], armR: [40, -125] }, 0.2, 'io'],
      [28.6, { armL: [175, 0], armR: [175, 0], hop: 40, sy: 1.1 }, 0.08, 'snap'], [28.85, { hop: 0, sy: 1 }, 0.12, 'back'], [29.36, { armL: [90, -10], armR: [90, 10], crouch: 0.6, sy: 0.85 }, 0.08, 'snap'], [29.7, { sy: 0.9 }, 0.1]]);
    const f = faceAt(t, [[26.08, { eye: 'lid', mouth: 'smirk', brow: 0.3 }], [27.22, { eye: 'happy', mouth: 'grin', brow: 0.6 }], [28.54, { eye: 'wide', mouth: 'o', mo: 0.7, brow: 1.4 }], [29.14, { eye: 'lid', mouth: 'smirk', brow: -0.3 }]]);
    MASON.put(U(lerp(lerp(-2.0, -0.25, sstep(27.9, 28.35, t)), 0.95, sstep(28.85, 29.1, t)), 0, 0.75), { ...p, prop: t < 27.9 ? hammer : null, face: kface(f), ...pop(t, [[27.22, 1, 0.8], [28.62, -1, 1.2], [29.38, 1, 1]]) }, cp); }
  else { // defenders trot DOWN with their eyes closed; invaders trip going UP
    [DEF, DEF2].forEach((C, j) => { const s = (t - 30.0 - j * 0.35) / 1.9, x = lerp(UX0 + UW * 9.5, UX0 - 1.2, clamp(s, 0, 1)), ph = t * 14 + j; if (s > 1.1) return;
      const step = Math.floor((x - UX0) / UW), y = ufloorAt(x) + 0.12 * Math.abs(Math.sin(ph));
      C.put(U(x, y, 0.1 - j * 0.12), { legL: [20 * Math.sin(ph), 10], legR: [-20 * Math.sin(ph), 10], armR: [40, -125], armL: [150, 60], swordL: swL([150, 60], 40), face: { eye: 'closed', mouth: 'smile', brow: 0.6 }, headTilt: 6 * Math.sin(ph * 0.5) }, cp); });
    FR.slice(0, 3).forEach((C, j) => { const th = [32.02, 32.48, 32.64][j], ts = 31.55 + j * 0.2, x = Math.min(lerp(UX0 - 1.0, UX0 + UW * 6, clamp((t - ts) / 1.6, 0, 1)), UX0 + UW * (1.5 + j * 1.6) + (t > th ? 0 : 99));
      if (t < ts) return; const ph = t * 15 + j, fallen = t > th, s = t - th, y = ufloorAt(x) + (fallen ? 0 : 0.08 * Math.abs(Math.sin(ph)));
      C.put(U(x, y, 0.35 + j * 0.1), { legL: fallen ? [70, -30] : [24 * Math.sin(ph), 12], legR: fallen ? [-30, 20] : [-24 * Math.sin(ph), 12], armL: fallen ? [150, 0] : [45, 60], armR: fallen ? [150, 0] : [25, -10], rot: fallen ? 82 * EASE.out(clamp(s / 0.15, 0, 1)) : 0, swordL: fallen ? null : swL([45, 60]),
        face: fallen ? { eye: 'x', mouth: 'o', mo: 0.7, brow: 1.4 } : { eye: 'lid', mouth: 'teeth', brow: -1 }, ...pop(t, [[th, 1, 1.4]]) }, cp); }); } }
// THE CASTLE LORD — "One castle lord took it even further. His whole family was left-handed, so he built his staircase the other way. 'Surprise.'"
function shotLord(t, cp) { T_ = t;
  { const u = clamp((t - 38.78) / 0.32, 0, 1); STAIRS.scale.x = Math.cos(Math.PI * EASE.io(u)); STAIRS.position.y = 0.25 * Math.sin(Math.PI * u); }
  { const walk = t < 33.9 && t > 33.25, ph = t * 15, xk = lerp(2.6, 0.55, EASE.out(clamp((t - 33.25) / 0.6, 0, 1)));
    const p = keys(t, [
      [33.2, { armL: [25, 20], armR: [25, 20], lean: -3 }], [33.9, { armL: [40, -125], armR: [40, -125], lean: -6, sy: 1.04 }, 0.12, 'back'],
      [34.3, { crouch: 0.25, armL: [60, -60], sy: 0.96 }, 0.1, 'io'], [34.42, { crouch: 0, armL: [172, 2], hop: 26, sy: 1.06 }, 0.07, 'snap'], [34.6, { hop: 0, sy: 1 }, 0.12, 'back'],
      [34.74, { armL: [150, -10], lean: -8 }, 0.1, 'back'], [34.96, { armL: [165, 5], lean: -10 }, 0.1, 'back'], [35.4, { armR: [40, -125], armL: [40, -125], lean: 0 }, 0.18, 'io'],
      [36.3, { crouch: 0.2 }, 0.1, 'io'], [36.42, { crouch: 0, armR: [168, -8], hop: 30 }, 0.07, 'snap'], [36.62, { hop: 0 }, 0.12, 'back'],   // his LEFT hand up
      [37.12, { armR: [92, 0], armL: [40, -125], lean: 8 }, 0.14, 'back'], [37.66, { armR: [70, -95], armL: [70, -95], lean: 4 }, 0.12, 'back'],
      [38.36, { armR: [125, -70], armL: [40, -125] }, 0.1, 'io'], [38.46, { armR: [105, -20], sy: 1.03 }, 0.05, 'snap'], [39.0, { armR: [40, -125], sy: 1 }, 0.25, 'io'],
      [39.62, { crouch: 0.3, armL: [60, -40], armR: [60, -40], sy: 0.94 }, 0.1, 'io'], [39.76, { crouch: 0, armL: [135, -25], armR: [135, 25], hop: 40, sy: 1.08 }, 0.07, 'snap'], [40.05, { hop: 0, sy: 1 }, 0.14, 'back']]);
    if (walk) { p.legL = [22 * Math.sin(ph), 12]; p.legR = [-22 * Math.sin(ph), 12]; p.hop = (p.hop || 0) + 10 * Math.abs(Math.sin(ph)); }
    if (t > 39.76) { const j = Math.sin(t * 34) * 9; p.armL = [p.armL[0] + j, p.armL[1]]; p.armR = [p.armR[0] - j, p.armR[1]]; }
    let face = faceAt(t, [[33.2, null], [33.9, { eye: 'lid', mouth: 'smirk', brow: 0.3 }], [34.4, { eye: 'dot', mouth: 'smile', brow: 0.9 }], [35.4, { eye: 'lid', mouth: 'smirk', brow: 0.4 }],
      [36.42, { eye: 'happy', mouth: 'grin', brow: 0.6 }], [37.12, { eye: 'lid', look: [1, 0], mouth: 'smirk', brow: -0.4 }], [37.66, { eye: 'lid', mouth: 'grin', brow: -0.8 }], [38.46, { eye: 'happy', mouth: 'smirk', brow: 0.5 }],
      [39.62, { eye: 'wide', mouth: 'o', mo: 0.3, brow: 0.8 }], [39.76, { eye: 'happy', mouth: 'grin', brow: 1 }]]);
    if (t > 39.7 && t < 40.4) face = { eye: 'happy', mouth: 'talk', mo: clamp(E(t) * 1.6, 0.15, 1), brow: 1 };
    if (face && face.eye !== 'happy' && blink(t, 0.1)) face = { ...face, eye: 'closed' };
    KING.put(H(xk, 0, 0.3), { ...p, face, ...pop(t, [[33.9, 1, 0.8], [34.42, -1, 1.2], [36.42, 1, 1], [37.12, -1, 0.7], [38.46, 1, 1], [39.76, -1, 1.4]]) }, cp); }
  [[VIZ, 35.48, -0.12, 0.1, 0.33], [TINK, 35.62, -0.72, -0.05, 0.71], [FARM, 35.86, -1.3, 0.0, 0.52]].forEach(([C, tin, x, z, sd], i) => {
    if (t < tin - 0.3) return; const u = clamp((t - (tin - 0.28)) / 0.28, 0, 1), inX = lerp(-3.6, x, EASE.out(u)), hopIn = Math.sin(Math.PI * u) * 60;
    const p = keys(t, [[tin - 0.3, { armL: [150, -20], armR: [150, 20], lean: -6 }], [tin + 0.02, { armL: [25, -15], armR: [40, -125], lean: 0, sy: 0.94 }, 0.06, 'snap'], [tin + 0.2, { sy: 1 }, 0.12, 'back'],
      [36.3 + i * 0.02, { crouch: 0.2 }, 0.1, 'io'], [36.42 + i * 0.03, { crouch: 0, armR: [168, -8], hop: 26 }, 0.07, 'snap'], [36.62 + i * 0.03, { hop: 0 }, 0.12, 'back'],
      [37.12, { armR: [40, -125], armL: [25, -15] }, 0.2, 'io'], [38.86 + i * 0.05, { armL: [120, -40], armR: [120, 40], lean: -10, sy: 1.06, hop: 14 }, 0.07, 'snap'], [39.1, { hop: 0, sy: 1 }, 0.12, 'back'],
      [39.8, { armL: [150, -20], armR: [150, 20], lean: 0, hop: 20 }, 0.08, 'snap'], [40.05, { hop: 0 }, 0.12, 'back']]);
    if (t > 36.42 && t < 37.0) p.armR = [p.armR[0] + 12 * Math.sin(t * 22 + i), p.armR[1] + 14 * Math.sin(t * 22 + i)];   // waving the LEFT hand
    let face = faceAt(t, [[0, { eye: 'dot', mouth: 'smile', brow: 0.4 }], [36.42, { eye: 'happy', mouth: 'grin', brow: 0.6 }], [37.12, { eye: 'dot', mouth: 'smile', brow: 0.3 }], [38.86, { eye: 'wide', look: [1, 0], mouth: 'o', mo: 0.5, brow: 1.2 }], [39.8, { eye: 'happy', mouth: 'grin', brow: 0.8 }]]);
    if (face.eye === 'dot' && blink(t, sd)) face = { ...face, eye: 'closed' };
    C.put(H(inX, 0, z), { ...p, hop: (p.hop || 0) + (u < 1 ? hopIn : 0), face, ...pop(t, [[tin, 1, 1], [36.42 + i * 0.03, -1, 1], [38.86, 1, 1.3]]) }, cp); }); }
// "Historians still argue if it really worked," two scholars over a book — nose to nose, then they turn their backs on each other
function shotHist(t, cp) { T_ = t; const turned = t > 42.5;
  const a = keys(t, [[40.44, { armR: [20, -10], armL: [40, -125], lean: 0 }], [40.86, { armR: [95, -10], lean: 6 }, 0.08, 'snap'], [41.2, { armR: [100, -20], lean: 14 }, 0.07, 'snap'], [41.8, { armR: [40, -125], lean: 4 }, 0.12],
    [42.1, { armL: [160, 20], armR: [160, -20], hop: 24, lean: 0 }, 0.07, 'snap'], [42.3, { hop: 0 }, 0.1], [42.5, { armL: [70, -110], armR: [70, -110], lean: 0 }, 0.1, 'snap']]);
  const b = keys(t, [[40.44, { armL: [20, 10], armR: [20, -10], lean: 0 }], [41.0, { armL: [95, -10], lean: -6 }, 0.08, 'snap'], [41.2, { armL: [100, 20], lean: -14 }, 0.07, 'snap'], [41.8, { armL: [170, 0], lean: -4 }, 0.08, 'snap'],
    [42.1, { armL: [40, -125], armR: [40, -125] }, 0.12], [42.5, { armL: [70, -110], armR: [70, -110], lean: 0 }, 0.1, 'snap']]);
  const tk = (tt, who) => (W(tt, 40.86, 42.45) && ((Math.floor((tt - 40.86) / 0.32) + who) % 2 === 0) ? talkF(tt, { eye: 'lid', brow: -1.3 }) : { eye: 'lid', mouth: 'frown', brow: -1.2 });
  let fa = tk(t, 0), fb = tk(t, 1); if (W(t, 41.18, 41.5)) { fa = { eye: 'lid', mouth: 'teeth', brow: -1.8 }; fb = { eye: 'lid', mouth: 'teeth', brow: -1.8 }; } if (t < 40.86) { fa = { eye: 'dot', mouth: 'flat', brow: 0 }; fb = { eye: 'dot', mouth: 'flat', brow: 0, look: [-1, 0.5] }; }
  HIS1.put(H(turned ? -4.95 : -4.85 + 0.12 * sstep(41.0, 41.2, t), 0, 0.85), { ...a, back: turned, face: fa, ...pop(t, [[40.86, 1, 0.8], [41.18, 1, 1.2], [42.06, -1, 1], [42.5, 1, 1]]) }, cp);
  HIS2.put(H(turned ? -3.55 : -3.65 - 0.12 * sstep(41.0, 41.2, t), 0, 0.85), { ...b, back: turned, face: fb, ...pop(t, [[41.0, -1, 0.8], [41.18, -1, 1.2], [41.8, 1, 1], [42.5, -1, 1]]) }, cp); }
// "but nobody wanted to be first up the stairs." the foot of the tower: three invaders, nobody moves first
function shotEnd(t, cp) { T_ = t; const ks = [-0.9, -1.7, -2.5], rs = [1.6, 2.3, 1.55];
  FR.slice(0, 3).forEach((C, j) => { let k = ks[j]; let p = keys(t, [[42.96, { armL: [45, 60], armR: [25, -10], lean: 0 }], [43.12 + j * 0.08, { armR: [j === 0 ? 100 : 30, -10], armL: [j === 2 ? 100 : 45, j === 2 ? 0 : 60] }, 0.07, 'snap'],
      [43.5, { armL: [45, 60], armR: [25, -10] }, 0.15, 'io'], [43.9, { lean: j === 1 ? -14 : 10 }, 0.08, 'snap'], [44.6, { lean: 0 }, 0.12], [44.94, { armL: [150, 30], armR: [150, -30], crouch: 0.25, sy: 0.92 }, 0.08, 'snap']]);
    if (j === 1) k += 1.4 * sstep(43.9, 44.1, t) * (1 - sstep(44.4, 44.7, t));   // shoved onto the first step… and straight back
    const shake = t > 43.4 ? 3 * Math.sin(t * 60 + j) : 0;
    const f = faceAt(t, [[42.96, { eye: 'wide', mouth: 'o', mo: 0.2, brow: 1, look: [0, -0.8] }], [43.12, { eye: 'wide', mouth: 'frown', brow: 1.2 }], [43.9, j === 1 ? { eye: 'wide', mouth: 'o', mo: 0.8, brow: 1.6 } : { eye: 'lid', mouth: 'grin', brow: 0.4 }], [44.6, { eye: 'wide', mouth: 'teeth', brow: 1.5, look: [0, -0.9] }]]);
    C.put(SP(k, rs[j], 0), { ...p, headX: shake, swordL: swL(p.armL), face: f, ...pop(t, [[43.12 + j * 0.08, j ? 1 : -1, 1], [43.9, 1, 1], [44.94, -1, 1.2]]) }, cp); }); }

// ================= CAMERA: keys per shot; a key with cut:true starts a new shot =================
const F = (fn) => fn;   // pos/look can be functions of t
const head = (C, dy = 1.45) => () => C.m.position.clone().add(V(0, dy, 0));
const KS = [
  // 1 — up the curve
  { t: 0, pos: V(8.5, 3.0, 4.0), look: V(0, 3.4, 0), fov: 46, cut: true }, { t: 1.5, pos: V(6.6, 5.2, 4.8), look: SP(20.2, 2.2, 1.0), fov: 42 }, { t: 2.22, pos: V(5.4, 6.4, 4.4), look: SP(20.2, 2.2, 1.3), fov: 38 },
  // 2 — crane up high above the tower: the arrow draws itself clockwise
  { t: 3.0, pos: V(3.4, 15.5, 5.2), look: V(0, 6.0, 0), fov: 42 }, { t: 5.0, pos: V(2.6, 15.0, 4.6), look: V(0, 6.2, 0), fov: 40 },
  // 3 — the knights in the hall
  { t: 5.0, pos: H(-0.7, 1.45, 6.8), look: H(-0.2, 1.15, 0), fov: 40, cut: true }, { t: 5.55, pos: H(0.1, 1.4, 6.9), look: H(0.1, 1.2, 0), fov: 40 }, { t: 6.25, pos: H(0.2, 1.45, 6.0), look: H(0.15, 1.35, 0), fov: 40 },
  // 4 — above, looking DOWN the stairs as they charge up; punch-ins on every swing
  { t: 6.25, pos: SP(14.4, 2.6, 2.3), look: SP(7.8, 1.2, 1.0), fov: 50, cut: true }, { t: 8.0, pos: SP(13.8, 2.6, 2.1), look: SP(8.8, 1.0, 1.1), fov: 48 }, { t: 8.6, pos: SP(12.8, 2.5, 1.8), look: SP(9.2, 0.8, 1.3), fov: 46 },
  { t: 10.4, pos: SP(12.5, 2.45, 1.75), look: SP(9.2, 0.75, 1.35), fov: 44 }, { t: 12.62, pos: SP(12.2, 2.4, 1.7), look: SP(9.25, 0.75, 1.4), fov: 42 },
  // 5 — below, looking UP at the defender coming down
  { t: 12.62, pos: SP(8.3, 1.9, 1.1), look: SP(14.0, 1.5, 1.6), fov: 46, cut: true }, { t: 14.2, pos: SP(8.6, 1.85, 1.15), look: SP(12.4, 1.45, 1.35), fov: 44 }, { t: 15.6, pos: SP(9.0, 1.7, 1.2), look: SP(12.3, 1.45, 1.4), fov: 40 }, { t: 16.84, pos: SP(9.5, 1.6, 1.3), look: SP(12.25, 1.45, 1.5), fov: 36 },
  // 6/7 — over the defender's shoulder, down at the attacker
  { t: 16.84, pos: SP(14.8, 2.4, 2.5), look: SP(10.7, 1.4, 1.1), fov: 50, cut: true }, { t: 18.24, pos: SP(14.6, 2.35, 2.4), look: SP(10.6, 1.35, 1.15), fov: 48 }, { t: 18.95, pos: SP(12.2, 1.6, 1.75), look: SP(9.15, 1.05, 1.55), fov: 34, cut: true }, { t: 19.58, pos: SP(12.15, 1.58, 1.72), look: SP(9.15, 1.05, 1.55), fov: 32 },
  { t: 19.6, pos: SP(14.7, 2.4, 2.45), look: SP(10.6, 1.35, 1.15), fov: 48, cut: true }, { t: 21.1, pos: SP(12.1, 1.55, 1.75), look: SP(9.15, 1.05, 1.6), fov: 32, cut: true }, { t: 21.72, pos: SP(12.05, 1.53, 1.72), look: SP(9.15, 1.05, 1.6), fov: 30 }, { t: 21.74, pos: SP(14.9, 2.45, 2.55), look: SP(10.8, 1.4, 1.1), fov: 50, cut: true },
  { t: 23.84, pos: SP(14.5, 2.35, 2.4), look: SP(10.6, 1.3, 1.2), fov: 46 },
  // 8 — the tower cut open: everyone tumbles down the spiral
  { t: 23.84, pos: V(3.9, 6.6, 4.4), look: V(0, 2.2, 0), fov: 42, cut: true }, { t: 25.0, pos: V(4.6, 4.6, 2.6), look: V(0.4, 1.0, -0.4), fov: 38 }, { t: 26.08, pos: V(4.2, 3.0, 0.4), look: V(0.9, 0.5, -0.9), fov: 36 },
  // 9 — the uneven steps (side view), the mason
  { t: 26.08, pos: U(-2.0, 1.5, 5.6), look: U(-1.9, 1.1, 0), fov: 40, cut: true }, { t: 27.3, pos: U(-1.6, 1.7, 6.0), look: U(-1.5, 1.2, 0), fov: 42 }, { t: 28.5, pos: U(-0.4, 1.9, 5.8), look: U(-0.3, 1.4, 0), fov: 42 }, { t: 29.96, pos: U(0.7, 1.8, 5.6), look: U(0.7, 1.3, 0), fov: 42 },
  // 10 — defenders trot down blind, invaders trip
  { t: 29.96, pos: U(1.6, 2.7, 6.4), look: U(1.2, 2.0, 0), fov: 46, cut: true }, { t: 31.6, pos: U(-0.7, 1.9, 5.8), look: U(-0.9, 1.1, 0), fov: 42 }, { t: 33.3, pos: U(-0.5, 1.8, 5.4), look: U(-0.6, 1.1, 0), fov: 42 },
  // 11 — the castle lord
  { t: 33.3, pos: H(1.2, 1.5, 7.4), look: H(1.0, 1.25, 0), fov: 34, cut: true }, { t: 34.3, pos: H(0.9, 1.45, 6.0), look: H(0.8, 1.3, 0), fov: 32 }, { t: 35.4, pos: H(-0.35, 1.5, 8.4), look: H(-0.35, 1.25, 0), fov: 38 },
  { t: 36.9, pos: H(-0.35, 1.5, 8.2), look: H(-0.35, 1.25, 0), fov: 38 }, { t: 37.8, pos: H(0.05, 1.7, 9.6), look: H(0.05, 1.5, 0), fov: 40 }, { t: 39.2, pos: H(0.05, 1.6, 9.4), look: H(0.05, 1.4, 0), fov: 40, ease: 'in' },
  { t: 39.75, pos: H(0.6, 1.55, 4.3), look: H(0.55, 1.5, 0), fov: 34 }, { t: 40.44, pos: H(0.6, 1.55, 4.05), look: H(0.55, 1.5, 0), fov: 34 },
  // 12 — the historians
  { t: 40.44, pos: H(-4.25, 1.55, 6.4), look: H(-4.25, 1.3, 0.5), fov: 38, cut: true }, { t: 41.18, pos: H(-4.25, 1.6, 5.3), look: H(-4.25, 1.42, 0.5), fov: 36 }, { t: 42.96, pos: H(-4.2, 1.6, 6.0), look: H(-4.25, 1.38, 0.5), fov: 38 },
  // 13 — the foot of the tower, nobody goes first
  { t: 42.96, pos: SP(3.6, 1.9, 1.7), look: SP(-1.6, 1.8, 0.9), fov: 50, cut: true }, { t: 44.5, pos: SP(3.3, 1.9, 1.5), look: SP(-1.6, 1.8, 0.95), fov: 46 }, { t: 45.6, pos: SP(3.1, 1.9, 1.45), look: SP(-1.6, 1.8, 1.0), fov: 44 },
];
const HITS = [1.64, 7.36, ...CL, 23.28, 28.62, 32.02, 34.42, 36.42, 38.8, 39.76, 41.18];
function camAt(t) { let i = 0; while (i < KS.length - 1 && t >= KS[i + 1].t) i++; const a = KS[i], b = KS[Math.min(KS.length - 1, i + 1)];
  const val = (x) => (typeof x === 'function' ? x(t) : x.clone());
  let pos, look, fov; if (b === a || b.cut) { pos = val(a.pos); look = val(a.look); fov = a.fov; } else { const u = clamp((t - a.t) / (b.t - a.t), 0, 1), k = (EASE[b.ease] || EASE.io)(u); pos = val(a.pos).lerp(val(b.pos), k); look = val(a.look).lerp(val(b.look), k); fov = lerp(a.fov, b.fov, k); }
  pos.x += 0.03 * Math.sin(t * 0.9); pos.y += 0.02 * Math.sin(t * 1.3); look.x += 0.012 * Math.sin(t * 0.7);
  for (const h of HITS) { const d = t - h; if (d > 0 && d < 0.3) { const am = 0.035 * Math.exp(-d * 12); pos.x += am * Math.sin(d * 80); pos.y += am * Math.cos(d * 70); } }
  return { pos: pos.toArray(), look: look.toArray(), fov, roll: 0 }; }
const composer = makeComposer({ sat: 1.2, con: 1.06, bloom: 0.14 });
const look = (t) => { const pl = PLACE(t); REN.toneMapping = THREE.NeutralToneMapping;
  if (pl === 'S') { CARD_K = 0.9; sun.intensity = 1.5; sun.color.set(0xffe2b8); hemi.intensity = 0.78; hemi.color.set(0xe6d8c4); hemi.groundColor.set(0x5a4a78); scene.fog = new THREE.FogExp2(0x2a2018, t < 5 ? 0.0 : t > 23.84 && t < 26.08 ? 0.0 : 0.02); REN.toneMappingExposure = 1.1; composer.grade.uniforms.uTint.value.set(1.05, 0.99, 0.93); }
  else { CARD_K = 0.9; scene.fog = new THREE.FogExp2(0xd8c8b0, 0.012); sun.intensity = 1.9; sun.color.set(0xffeccc); hemi.intensity = 0.8; hemi.color.set(0xeadfcc); hemi.groundColor.set(0x6a5a8a); REN.toneMappingExposure = 1.0; composer.grade.uniforms.uTint.value.set(1.03, 1.0, 0.95); } };
makeRenderer({ CINE: { shots: [{ t0: 0 }] }, camOf: (i, tr) => camAt(tr + T0), setup: (tr, c) => setup(tr + T0, c), fx: () => {}, look: (tr) => look(tr + T0), composer, DURATION, minY: -5, dis: 0.01, dissolveZoom: 0 });
window.__camAt = (f) => ({ ...camAt(f / 30 + T0), shot: 0 });
(async () => {
  const mk = (o) => { const c = new Card(new CharRig(o)); CAST.push(c); return c; };
  KING = mk({ body: 'tunic', col: '#b52a32', hat: 'crown', hatCol: '#e0a632', goatee: 1, collar: '#e0a632', face0: { eye: 'lid', mouth: 'flat', brow: -0.3 } });
  VIZ = mk({ body: 'tunic', col: '#6a3e66', sash: '#c8664a', hat: 'turban', hatCol: '#86587e', goatee: 1, face0: { eye: 'lid', mouth: 'smirk', brow: 0.2 } });
  TINK = mk({ body: 'vest', col: '#6a8a5a', shirt: '#f2ead8', buttons: '#8a5a32', hat: 'bowler', hatCol: '#8a5a32', band: '#5a3a22', glasses: 1, stache: 'small', face0: { eye: 'dot', mouth: 'flat' } });
  FARM = mk({ body: 'overalls', col: '#2e5a7e', shirt: '#f2e6c8', hat: 'flatcap', hatCol: '#d8743a', hair: 'bangs', face0: { eye: 'dot', mouth: 'smile' } });
  DEF = mk({ body: 'uniform', col: '#2a5aa8', collar: '#e8e0c8', hat: 'helmet', hatCol: '#b8c0cc', plume: '#e8463a', nasal: 1, buttons: '#e8e0c8', face0: { eye: 'lid', mouth: 'smirk' } });
  DEF2 = mk({ body: 'uniform', col: '#2e6a8a', collar: '#e8e0c8', hat: 'helmet', hatCol: '#b8c0cc', plume: '#3a8ad8', nasal: 1, stache: 'small', face0: { eye: 'dot', mouth: 'smile' } });
  ATT = mk({ body: 'jacket', col: '#7a3426', hat: 'helmet', hatCol: '#8a8f9a', nasal: 1, stache: 'big', badge: '#c8c8c8', face0: { eye: 'lid', mouth: 'teeth', brow: -1 } });
  const FO = [['#6a3a2a', 'helmet', '#7f848e', 'small', 0], ['#5a4a3a', 'helmet', '#8a8f9a', null, 1], ['#8a4a2a', 'cap', '#5a3a2a', 'big', 0], ['#6a2e2e', 'helmet', '#7a7e88', null, 0], ['#7a5a3a', 'helmet', '#8a8f9a', 'small', 1]];
  FR = FO.map(([col, hat, hc, st, gt]) => mk({ body: 'stripes', col, col2: '#3a2a22', hat, hatCol: hc, stache: st, goatee: gt, nasal: hat === 'helmet' ? 1 : 0 }));
  HIS1 = mk({ body: 'jacket', col: '#7a5a3a', hair: 'side', hairCol: '#8a8a8a', glasses: 1, stache: 'big', face0: { eye: 'dot', mouth: 'flat' } });
  HIS2 = mk({ body: 'tunic', col: '#3a6a4a', hat: 'flatcap', hatCol: '#4a3a5a', goatee: 1, glasses: 1, face0: { eye: 'dot', mouth: 'flat' } });
  MASON = mk({ body: 'apron', col: '#8a6a4a', shirt: '#e8dcc0', hat: 'headband', hatCol: '#c84a2a', hair: 'bangs', stache: 'small', face0: { eye: 'dot', mouth: 'smile' } });
  await sky('kloofendal_48d_partly_cloudy_puresky', { env: 0.3 }); buildSpiral(); buildHall(); buildUneven(); SPI.traverse((m) => { if (m.isMesh && m.geometry?.parameters?.openEnded) m.castShadow = false; }); inkHulls(SPI); inkHulls(HALL); inkHulls(UNV); await ready(); window.ready = true; })();
