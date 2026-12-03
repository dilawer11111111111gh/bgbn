// town.js : the old-town facade kit (web/oldtown.js geometry) re-materialled for the PBR renderer as soft PAINTED surfaces.
// Same API as oldtown's Kit (mat / add / box / cyl / finish) so facade(), barrel(), crate(), lamp() work unchanged.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { facade, barrel, crate, lamp, TEX } from '../../web/oldtown.js';

export class Kit2 {
  constructor(parent) { this.parent = parent; this.b = new Map(); this.mats = new Map(); this.solids = []; }
  mat(key, o) {
    if (this.mats.has(key)) return key;
    let map = null; if (o.map) { map = o.map.clone(); map.needsUpdate = true; map.repeat.set(1, 1); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; }
    const m = new THREE.MeshStandardMaterial({ map, color: o.color ?? 0xffffff, roughness: o.rough ?? 0.82, metalness: o.metal ?? 0,
      emissive: o.emis ? new THREE.Color(o.emisCol ?? 0xffe2a8) : new THREE.Color(0), emissiveIntensity: o.emis || 0, emissiveMap: o.emis && map ? map : null, side: o.side ?? THREE.FrontSide });
    this.mats.set(key, { m, uv: o.uv ?? 1, world: !!o.map && !o.local }); return key;
  }
  add(key, geo, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); const M = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
    g.applyMatrix4(M); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    const info = this.mats.get(key); if (!info) throw new Error('Kit2: no material ' + key);
    if (info.world) { const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, s = 1 / info.uv;
      for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); if (ay > 0.6) uv.setXY(i, p.getX(i) * s, p.getZ(i) * s); else if (ax > 0.6) uv.setXY(i, p.getZ(i) * s, p.getY(i) * s); else uv.setXY(i, p.getX(i) * s, p.getY(i) * s); } }
    if (!this.b.has(key)) this.b.set(key, []); this.b.get(key).push(g); return g;
  }
  box(key, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) { return this.add(key, new THREE.BoxGeometry(w, h, d), x, y, z, ry, rx, rz); }
  cyl(key, rt, rb, h, x, y, z, seg = 16, rx = 0, rz = 0, ry = 0) { return this.add(key, new THREE.CylinderGeometry(rt, rb, h, seg), x, y, z, ry, rx, rz); }
  finish() { const out = []; for (const [k, arr] of this.b) { const m = new THREE.Mesh(mergeGeometries(arr), this.mats.get(k).m); m.castShadow = true; m.receiveShadow = true; this.parent.add(m); out.push(m); } this.b.clear(); return out; }
}
