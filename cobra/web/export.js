// exports the static sets (square + yards, house) to GLB for Blender, positions baked into the geometry
import * as THREE from 'three';
import { scene, sky, ready, PAINT } from '../../web/realkit.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { buildWorld, HX } from './world.js';
PAINT.on = true;
(async () => { const Wd = buildWorld(); await ready(); scene.updateMatrixWorld(true);
  const groups = { square: new THREE.Group(), house: new THREE.Group() }; let n = 0;
  for (const m of Wd.bakeable) { const g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld); const box = new THREE.Box3().setFromBufferAttribute(g.attributes.position); const c = box.getCenter(new THREE.Vector3());
    const mat = Array.isArray(m.material) ? m.material : [m.material]; const k = new THREE.Mesh(g, m.material); k.name = 'B' + (n++); (c.x > HX - 40 ? groups.house : groups.square).add(k); }
  const ex = new GLTFExporter(); window.__glb = {};
  for (const [k, G] of Object.entries(groups)) { const buf = await ex.parseAsync(G, { binary: true, maxTextureSize: 2048 }); window.__glb[k] = btoa(new Uint8Array(buf).reduce((s, b) => s + String.fromCharCode(b), '')); }
  window.__glbCount = n; window.ready = true; })();
