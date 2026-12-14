// cardlit.js : shared character-card + set helpers (kit rules)
//   Card      : a crig character on a plane, LIT by the scene's key light (half-Lambert on a bulge normal from the blurred alpha,
//               violet shadow side) + a shadow twin that turns to the sun so every character throws a real shadow.
//   inkHulls  : inverted-hull ink outlines on code-built set pieces (boxes / cylinders / extrudes)
//   makeLip   : words -> syllables -> mouth shapes (aa / ee / oo, closed m/b/p), held on 2s, opening scaled by loudness
import * as THREE from 'three';
import { scene, sun, V } from './realkit.js';
import { RW, RH, FY } from './crig.js';
export const K = 1.85 / 900;
const SUNV = V(), QI = new THREE.Quaternion();
export const CARD = { t: 0, k: 0.9 };
export class Card {
  constructor(rig, scale = 1) { this.rig = rig; this.tex = new THREE.CanvasTexture(rig.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const geo = new THREE.PlaneGeometry(RW * K * scale, RH * K * scale); geo.translate(0, (FY - RH / 2) * K * scale, 0);
    const mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, alphaTest: 0.3, toneMapped: false, color: 0xf8f4ee }); this.uL = { value: V(0, 0, 1) }; this.uK = { value: 1 };
    mat.onBeforeCompile = (sh) => { sh.uniforms.uL = this.uL; sh.uniforms.uK = this.uK; sh.fragmentShader = 'uniform vec3 uL; uniform float uK;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 dd = vec2(0.011, 0.0085); float bi = 3.2;
        float gx = texture2D(map, vMapUv + vec2(dd.x, 0.0), bi).a - texture2D(map, vMapUv - vec2(dd.x, 0.0), bi).a;
        float gy = texture2D(map, vMapUv + vec2(0.0, dd.y), bi).a - texture2D(map, vMapUv - vec2(0.0, dd.y), bi).a;
        vec3 n = normalize(vec3(-gx * 2.2, -gy * 2.2, 1.0)); float hl = 0.5 + 0.5 * dot(n, normalize(uL));
        vec3 lit = mix(vec3(0.72, 0.68, 0.90), vec3(1.07, 1.04, 0.99), smoothstep(0.18, 0.92, hl));
        diffuseColor.rgb *= mix(vec3(1.0), lit, uK); }`); };
    mat.customProgramCacheKey = () => 'card-lit';
    this.m = new THREE.Mesh(geo, mat); this.m.frustumCulled = false; this.m.visible = false; scene.add(this.m);
    this.sh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); this.sh.castShadow = true; this.sh.frustumCulled = false; this.sh.visible = false;
    this.sh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.tex, alphaTest: 0.5 }); scene.add(this.sh); }
  hide() { this.m.visible = this.sh.visible = false; }
  // p: feet position; cp: camera position; bill: full billboard (for flying / tumbling); yaw: extra turn (radians)
  put(p, pose, cp, bill = false, yaw = 0) { this.m.visible = true; this.m.position.copy(p); if (bill) this.m.lookAt(cp); else this.m.rotation.set(0, Math.atan2(cp.x - p.x, cp.z - p.z) + yaw, 0);
    this.rig.draw({ t: CARD.t, ...pose }); this.tex.needsUpdate = true;
    SUNV.copy(sun.position).sub(sun.target.position).normalize(); QI.copy(this.m.quaternion).invert(); this.uL.value.copy(SUNV).applyQuaternion(QI); this.uK.value = CARD.k;
    this.sh.visible = pose.noShadow ? false : true; this.sh.position.copy(p); this.sh.rotation.set(0, Math.atan2(SUNV.x, SUNV.z), 0); return this; } }

const HULL = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uW: { value: 0.02 }, uC: { value: V() } },
  vertexShader: 'uniform float uW; uniform vec3 uC; void main(){ vec3 d = sign(position - uC); mat3 M = mat3(modelMatrix); vec4 wp = modelMatrix * vec4(position, 1.0); wp.xyz += (normalize(M[0]) * d.x + normalize(M[1]) * d.y + normalize(M[2]) * d.z) * uW; gl_Position = projectionMatrix * viewMatrix * wp; }',
  fragmentShader: 'void main(){ gl_FragColor = vec4(0.13, 0.09, 0.11, 1.0); }' });
export function inkHulls(root, w = 0.02) { const list = []; root.traverse((m) => { if (!m.isMesh || m.userData.hull || m.userData.noInk || !m.geometry) return; const ty = m.geometry.type; if (!['BoxGeometry', 'CylinderGeometry'].includes(ty)) return;
    if (ty === 'CylinderGeometry' && m.geometry.parameters.openEnded) return; const mats = Array.isArray(m.material) ? m.material : [m.material]; if (mats.some((q) => q.isMeshBasicMaterial || q.transparent)) return; list.push(m); });
  for (const m of list) { m.geometry.computeBoundingBox(); const mt = HULL.clone(); mt.uniforms.uC.value = m.geometry.boundingBox.getCenter(V()); mt.uniforms.uW.value = w; const h = new THREE.Mesh(m.geometry, mt); h.userData.hull = true; h.castShadow = false; h.receiveShadow = false; m.add(h); } }

export function makeLip(WORDS, ENERGY) {
  const E = (t) => ENERGY[Math.min(ENERGY.length - 1, Math.max(0, Math.round(t * 30)))] || 0; const SYL = [];
  for (const { w, s, e } of WORDS) { const lw = w.toLowerCase().replace(/[^a-z]/g, ''); const grp = lw.match(/[aeiouy]+[^aeiouy]*/g) || [lw]; const n = Math.max(1, grp.length); const lead = (lw.match(/^[^aeiouy]*/) || [''])[0];
    grp.forEach((gq, i) => { const v = (gq.match(/[aeiouy]+/) || ['a'])[0]; const sh = /oo|ou|o|u|w/.test(v) ? 'oo' : /ee|i|e|y/.test(v) && !/a/.test(v) ? 'ee' : 'aa'; const c0 = i === 0 ? lead : ((grp[i - 1].match(/[^aeiouy]*$/) || [''])[0]);
      SYL.push({ s: s + (e - s) * i / n, e: s + (e - s) * (i + 1) / n, sh, closed: /[mbp]/.test(c0) }); }); }
  return (t) => { const q = Math.floor(t * 15) / 15; const S = SYL.find((o) => q >= o.s && q < o.e); if (!S) return { shape: 'mbp', mo: 0 }; const u = (q - S.s) / (S.e - S.s);
    if (S.closed && u < 0.3) return { shape: 'mbp', mo: 0 }; return { shape: S.sh, mo: Math.max(0.25, Math.min(1, E(q) * 1.7)) }; };
}
