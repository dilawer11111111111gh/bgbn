// baked.js : loads the Blender-baked sets (GLB + lightmaps) and swaps them in for the live three.js set.
// Every baked surface becomes unlit (MeshBasicMaterial): colour texture x Blender's baked light (soft sun shadows, sky light, bounce, contact shadows).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { scene } from '../../web/realkit.js';
const TL = new THREE.TextureLoader();
export const BAKE = { gain: 1.0, sets: [] };
export async function loadBaked(names, hideList) {
  const gl = new GLTFLoader();
  for (const nm of names) {
    let g; try { g = await gl.loadAsync(`../baked/${nm}_baked.glb`); } catch (e) { console.warn('no baked set', nm); continue; }
    const root = g.scene; const lmCache = {};
    root.traverse((o) => { if (!o.isMesh) return; let p = o; while (p && !/^(square|house)_(SET|GROUND\d+|n\d|s\d|mid|yards|farL|farR)$/.test(p.name)) p = p.parent; const key = p ? p.name : null; if (!key) return;
      if (!lmCache[key]) { const t = TL.load(`../baked/lm_${key}.jpg`); t.channel = 1; t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; lmCache[key] = t; }
      const m0 = o.material; const mats = (Array.isArray(m0) ? m0 : [m0]).map((m) => { const b = new THREE.MeshBasicMaterial({ map: m.map || null, color: m.color ? m.color.clone() : new THREE.Color(1, 1, 1), lightMap: lmCache[key], lightMapIntensity: 4 * Math.PI * BAKE.gain,
        side: m.side, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest });
        if (m.emissive && m.emissiveIntensity > 0.05 && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.05) { b.lightMap = null; b.color.multiplyScalar(1.15); }   // lit windows / lamp glass stay glowing
        if (m.map) { m.map.anisotropy = 8; } return b; });
      o.material = Array.isArray(m0) ? mats : mats[0]; o.castShadow = false; o.receiveShadow = false; BAKE.sets.push(o); });
    scene.add(root);
  }
  if (BAKE.sets.length) for (const m of hideList) m.visible = false;
  return BAKE.sets.length;
}
export function setBakeGain(k) { for (const o of BAKE.sets) for (const m of (Array.isArray(o.material) ? o.material : [o.material])) if (m.lightMap) m.lightMapIntensity = 4 * Math.PI * k; }
