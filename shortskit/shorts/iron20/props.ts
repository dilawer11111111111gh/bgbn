// Pirate ship example · small world props: flat-colour materials, a hanging lantern and the ship's own flag drawing.
// Simple shapes with flat colours; grip at the origin (the lantern hangs towards −y from its ring).
import * as THREE from "three";
import { worldMat } from "../../kit/light";
import { paintedMetal } from "../../kit/painted_wood";
import { paintedWood, paintedStone, flatPaint } from "../../kit/painted_wood";

const MATS = new Map<string, THREE.MeshStandardMaterial>();
/** cached flat world material (double-sided); shine 0 = matte, 1 = polished */
export const mt = (c: string, shine = 0, o: { trans?: number; map?: THREE.Texture } = {}) => {
  const k = `${c}|${shine}|${o.trans ?? 1}|${o.map?.uuid ?? ""}`; let m = MATS.get(k);
  if (!m) { m = worldMat(c, { shine, map: o.map ?? null }); m.side = THREE.DoubleSide; if (o.trans !== undefined && o.trans < 1) { m.transparent = true; m.opacity = o.trans; m.depthWrite = false; } MATS.set(k, m); }
  return m; };
export const COL = { wood: "#9a6a3e", woodDark: "#6e4526", woodLight: "#c49a62", iron: "#5c6068", ironLight: "#9aa0a8", brass: "#d9a93e", gold: "#e8b63a", lead: "#4a4c54" };

const msh = (geo: THREE.BufferGeometry, mat: THREE.Material, p: [number, number, number] = [0, 0, 0], r: [number, number, number] = [0, 0, 0]) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.rotation.set(...r); return m; };
const group = (...children: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...children); return g; };
const shadowed = <T extends THREE.Object3D>(g: T) => { g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };
const cyl = (r0: number, r1: number, h: number, n = 16, open = false) => new THREE.CylinderGeometry(r0, r1, h, n, 1, open);
const torus = (R: number, r: number, n = 24) => new THREE.TorusGeometry(R, r, 8, n);

/** LANTERN: hangs from its ring (origin) downwards; `light(k)` turns the glass off or on (0-1). `withLight` adds an amber point light (costly: one per lantern) */
export type Lantern = THREE.Group & { light: (k: number) => void };
export const lantern = (withLight = false): Lantern => { const H = mt(COL.iron, 0.6), flame = new THREE.MeshStandardMaterial({ color: "#ffd27a", emissive: new THREE.Color("#ff9a2a"), emissiveIntensity: 2.2, roughness: 0.6 });
  const bars = [0, 1, 2, 3].map((i) => msh(cyl(0.005, 0.005, 0.2, 6), H, [0.062 * Math.cos(i * Math.PI / 2 + 0.78), -0.245, 0.062 * Math.sin(i * Math.PI / 2 + 0.78)]));
  const g = shadowed(group(msh(cyl(0.07, 0.085, 0.03, 12), H, [0, -0.36, 0]), msh(cyl(0.03, 0.08, 0.06, 12), H, [0, -0.115, 0]), msh(torus(0.045, 0.006), H, [0, -0.04, 0]), ...bars)) as Lantern;
  g.add(msh(cyl(0.058, 0.058, 0.2, 12), flame, [0, -0.245, 0]));   // the glass casts no shadow
  const pl = withLight ? new THREE.PointLight("#ffb050", 1.2, 4, 2) : null; if (pl) { pl.position.y = -0.245; g.add(pl); }
  g.light = (k: number) => { flame.emissiveIntensity = 2.2 * k; flame.color.set(k > 0.05 ? "#ffd27a" : "#5a544a"); if (pl) pl.intensity = 1.2 * k; }; return g; };

/** the ship's own flag, drawn on a W×H canvas: a black cloth with a round skull (round eye sockets and a crooked toothy grin) over two crossed bones.
 *  An invented design: replace it with your own crew's emblem. */
export const paintFlag = (g: CanvasRenderingContext2D, W: number, H: number) => { g.save(); g.scale(W / 512, H / 340); { const W = 512, H = 340;
  const INK = "#17151b", BONE = "#f4efe2", cx = W / 2, cy = H * 0.52, R = 78; g.lineCap = "round"; g.lineJoin = "round";
  g.fillStyle = "#211f27"; g.fillRect(0, 0, W, H); g.strokeStyle = "#3a3742"; g.lineWidth = 6; g.strokeRect(9, 9, W - 18, H - 18);
  for (const s of [-1, 1]) { const x0 = cx - s * 150, y0 = cy + 92, x1 = cx + s * 150, y1 = cy - 58;
    for (const [col, lw, rr] of [[INK, 40, 25], [BONE, 26, 18]] as const) { g.strokeStyle = col; g.fillStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      for (const [x, y] of [[x0, y0], [x1, y1]]) for (const k of [-1, 1]) { g.beginPath(); g.arc(x + k * 5, y + k * s * 8, rr, 0, 7); g.fill(); } } }
  g.fillStyle = BONE; g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); g.stroke();
  g.fillStyle = INK; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 30, cy - 2, 17, 20, 0, 0, 7); g.fill(); }
  g.save(); g.translate(cx + 3, cy + 38); g.rotate(-0.08); g.beginPath(); g.moveTo(-44, -8); g.quadraticCurveTo(0, 12, 46, -14); g.quadraticCurveTo(40, 22, 0, 24); g.quadraticCurveTo(-36, 22, -44, -8); g.closePath();
  g.fillStyle = "#fffdf6"; g.fill(); g.lineWidth = 6; g.stroke(); g.clip(); g.lineWidth = 4; for (const x of [-26, -9, 8, 25]) { g.beginPath(); g.moveTo(x, -14); g.lineTo(x, 26); g.stroke(); } g.restore();
  } g.restore(); };

// =====================================================================================================================
// Iron20 props: everything built from Builder pieces with painted materials (one mesh per material).
import { Builder } from "../../kit/builder";
export { Builder };
/** cached painted materials: the same look = the same material, so Builder merges them into one mesh */
const MEMO = new Map<string, THREE.Material>();
const memo = <A extends unknown[]>(tag: string, f: (...a: A) => THREE.Material) => (...a: A) => { const k = tag + JSON.stringify(a); let m = MEMO.get(k); if (!m) { m = f(...a); MEMO.set(k, m); } return m as THREE.MeshStandardMaterial; };
export const pw = memo("w", paintedWood), fp = memo("f", flatPaint), pm = memo("m", paintedMetal), ps = memo("s", paintedStone);
const rnd = (seed: number) => { let s = seed % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };

/** SIGN: bold painted lettering on a board, emissive so the light never washes it out. Returns a plane w × h (m), facing +z */
export const signBoard = (text: string, w: number, h: number, o: { bg?: string; fg?: string; edge?: string; font?: number } = {}) => {
  const W = 1024, H = Math.round((W * h) / w), c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!;
  g.fillStyle = o.edge ?? "#3a2416"; g.fillRect(0, 0, W, H); g.fillStyle = o.bg ?? "#f4e2bc"; g.fillRect(H * 0.08, H * 0.08, W - H * 0.16, H * 0.84);
  for (let i = 0; i < 5; i++) { g.fillStyle = "rgba(120,80,40,0.08)"; g.fillRect(H * 0.08, H * (0.12 + i * 0.17), W - H * 0.16, 3); }
  g.fillStyle = o.fg ?? "#24304f"; g.textAlign = "center"; g.textBaseline = "middle"; let fs = (o.font ?? 0.62) * H; g.font = `900 ${fs}px "Arial Black", Arial, sans-serif`;
  while (g.measureText(text).width > W * 0.86) { fs *= 0.94; g.font = `900 ${fs}px "Arial Black", Arial, sans-serif`; }
  g.fillText(text, W / 2, H * 0.54);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.35, roughness: 0.8 });
  const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); me.castShadow = true; me.receiveShadow = true; return me; };

/** a canvas texture with window frames (for house walls) is overkill: windows are boxes. HOUSE: a colourful 2-3 storey house with a gabled roof,
 *  window boxes with shutters, a door, a chimney (returns its top for smoke). Origin = centre of the front at the ground; front faces +z */
export const house = (A: Builder, at: [number, number, number], ry: number, o: { w: number; d: number; floors: number; wall: string; roof: string; trim: string; shutter: string; seed: number }) => {
  const R = rnd(o.seed), fh = 2.6, H = o.floors * fh, mW = fp(o.wall, 0.85), mT = fp(o.trim, 0.7), mS = fp(o.shutter, 0.7), mG = fp("#2d4a6a", 0.25), mR = fp(o.roof, 0.75), mD = pw({ base: "#7a4a2a", width: 0.14, metres: 1.2, vertical: true, len: 0 });
  const chimney: [number, number, number] = [0, 0, 0];
  A.at(at, [0, ry, 0], 1, () => {
    A.box(o.w, H, o.d, mW, 0, H / 2, -o.d / 2, 0.05);
    A.box(o.w + 0.12, 0.22, o.d + 0.12, mT, 0, 0.11, -o.d / 2, 0.03);                  // plinth
    for (let f = 1; f < o.floors; f++) A.box(o.w + 0.08, 0.12, o.d + 0.08, mT, 0, f * fh, -o.d / 2, 0.03);   // floor bands
    // roof: two slabs meeting at the ridge (gable faces front), overhang, ridge cap
    const pitch = 0.62 + 0.15 * R(), half = o.w / 2 + 0.35, rl = half / Math.cos(pitch);
    for (const s of [1, -1]) A.box(rl, 0.16, o.d + 0.6, mR, (s * half) / 2, H + (half * Math.tan(pitch)) / 2, -o.d / 2, 0.04, [0, 0, -s * pitch]);
    A.box(0.2, 0.2, o.d + 0.7, mT, 0, H + half * Math.tan(pitch) + 0.05, -o.d / 2, 0.05);
    // gable triangle on the front and back (a stack of thin boxes)
    for (let k = 0; k < 6; k++) { const y = H + (k + 0.5) * (half * Math.tan(pitch) / 6), wk = o.w * (1 - (k + 0.5) / 6); for (const z of [0.0, -o.d]) A.box(wk, half * Math.tan(pitch) / 6 + 0.01, 0.1, mW, 0, y, z - 0.05 * Math.sign(z + 0.01), 0); }
    const cx = (R() - 0.5) * o.w * 0.5; A.box(0.55, 1.6, 0.55, mT, cx, H + 1.0, -o.d * 0.6, 0.04); A.box(0.68, 0.14, 0.68, mW, cx, H + 1.8, -o.d * 0.6, 0.03); chimney[0] = cx; chimney[1] = H + 1.9; chimney[2] = -o.d * 0.6;
    // windows per floor with shutters and a sill; a door on the ground floor
    const nW = Math.max(1, Math.round(o.w / 2.1));
    for (let f = 0; f < o.floors; f++) for (let i = 0; i < nW; i++) { const x = (i - (nW - 1) / 2) * (o.w / nW), y = f * fh + 1.45;
      if (f === 0 && i === Math.floor(nW / 2)) { A.box(1.0, 2.0, 0.08, mD, x, 1.0 + 0.1, 0.03, 0.02); A.box(1.2, 0.14, 0.14, mT, x, 2.15, 0.06, 0.02); A.ball(0.05, mT, x + 0.32, 1.05, 0.1); continue; }
      A.box(0.86, 1.06, 0.06, mT, x, y, 0.02, 0.02); A.box(0.7, 0.9, 0.06, mG, x, y, 0.04, 0.01); A.box(0.06, 0.9, 0.04, mT, x, y, 0.08, 0); A.box(0.7, 0.06, 0.04, mT, x, y, 0.08, 0);
      for (const s of [1, -1]) A.box(0.4, 1.0, 0.05, mS, x + s * 0.66, y, 0.05, 0.02);
      A.box(1.0, 0.1, 0.24, mT, x, y - 0.58, 0.1, 0.02);
      if (R() < 0.45) { A.box(0.84, 0.18, 0.2, mD, x, y - 0.45, 0.2, 0.02); for (let k = 0; k < 4; k++) A.ball(0.1, fp(["#e6463a", "#f2c43a", "#f08ac0", "#ffffff"][(k + o.seed) % 4], 0.6), x - 0.3 + k * 0.2, y - 0.3, 0.22); } }
  });
  const c = new THREE.Vector3(...chimney).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry).add(new THREE.Vector3(...at)); return c; };

/** BARREL standing on its base (origin at the base centre): staves with hoops */
export const barrel = (A: Builder, at: [number, number, number], H = 0.85, tint = "#b9783a") => {
  const R = H * 0.33, mS = pw({ base: tint, width: 0.09, metres: 0.9, vertical: true, len: 0, nails: false }), mH = pm("#4a525e", { rough: 0.4, metal: 0.3 });
  A.cyl(R * 0.88, H * 0.5, mS, at[0], at[1] + H * 0.25, at[2], [0, 0, 0], 18, R); A.cyl(R, H * 0.5, mS, at[0], at[1] + H * 0.75, at[2], [0, 0, 0], 18, R * 0.88);
  for (const u of [0.1, 0.3, 0.7, 0.9]) { const r = u < 0.5 ? R * (0.88 + 0.24 * u) : R * (0.88 + 0.24 * (1 - u)); A.cyl(r + 0.012, 0.05, mH, at[0], at[1] + u * H, at[2], [0, 0, 0], 18); }
  A.cyl(R * 0.86, 0.02, pw({ base: "#c58a48", width: 0.1, metres: 0.6, len: 0 }), at[0], at[1] + H - 0.01, at[2], [0, 0, 0], 18); };

/** CRATE: plank box with darker frame boards */
export const crate = (A: Builder, at: [number, number, number], s = 0.7, ry = 0, tint = "#c89356") => {
  const mP = pw({ base: tint, width: 0.12, metres: 0.8, len: 0, nails: true }), mF = pw({ base: "#8a5a32", width: 0.1, metres: 0.8, len: 0 });
  A.at([at[0], at[1] + s / 2, at[2]], [0, ry, 0], 1, () => { A.box(s, s, s, mP, 0, 0, 0, 0.02);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { A.box(0.07, s + 0.01, 0.07, mF, a * (s / 2 - 0.02), 0, b * (s / 2 - 0.02), 0.01); A.box(s + 0.01, 0.07, 0.07, mF, 0, a * (s / 2 - 0.02), b * (s / 2 - 0.02), 0.01); A.box(0.07, 0.07, s + 0.01, mF, a * (s / 2 - 0.02), b * (s / 2 - 0.02), 0, 0.01); } }); };

/** BOLLARD: short iron post with a cap (for mooring lines) */
export const bollard = (A: Builder, at: [number, number, number]) => { const m = pm("#33363c", { rough: 0.35, metal: 0.4 });
  A.cyl(0.13, 0.4, m, at[0], at[1] + 0.2, at[2], [0, 0, 0], 14, 0.11); A.cyl(0.17, 0.08, m, at[0], at[1] + 0.43, at[2], [0, 0, 0], 14); };

/** LAMP POST on the pier: iron post, arm and a glass lantern */
export const lampPost = (A: Builder, at: [number, number, number], ry = 0) => { const m = pm("#2b3a4a", { rough: 0.35, metal: 0.3 }), glass = new THREE.MeshStandardMaterial({ color: "#ffe6a8", emissive: new THREE.Color("#ffb34a"), emissiveIntensity: 0.25, roughness: 0.3 });
  A.at(at, [0, ry, 0], 1, () => { A.cyl(0.07, 3.0, m, 0, 1.5, 0, [0, 0, 0], 10, 0.05); A.cyl(0.14, 0.25, m, 0, 0.12, 0, [0, 0, 0], 12); A.box(0.06, 0.06, 0.7, m, 0, 2.95, 0.3, 0.01);
    A.cyl(0.16, 0.36, glass, 0, 2.62, 0.62, [0, 0, 0], 8, 0.13); A.cyl(0.04, 0.1, m, 0, 2.9, 0.62, [0, 0, 0], 8, 0.18); A.cyl(0.13, 0.05, m, 0, 2.42, 0.62, [0, 0, 0], 8); }); };

/** a coil of rope lying on the planks is made with kit/rope Ropes.coil in world.ts */

/** ANVIL (origin at its foot centre), with a stump under it */
export const anvil = (A: Builder, at: [number, number, number], ry = 0) => { const mI = pm("#3c424c", { rough: 0.3, metal: 0.5 }), mS = pw({ base: "#7c5230", width: 0.06, metres: 0.5, len: 0, vertical: true });
  A.at(at, [0, ry, 0], 1, () => { A.cyl(0.26, 0.5, mS, 0, 0.25, 0, [0, 0, 0], 16, 0.24); A.box(0.3, 0.12, 0.22, mI, 0, 0.56, 0, 0.02); A.box(0.18, 0.1, 0.14, mI, 0, 0.66, 0, 0.01);
    A.box(0.5, 0.1, 0.2, mI, 0, 0.73, 0, 0.02); A.cyl(0.07, 0.26, mI, 0.36, 0.73, 0, [0, 0, Math.PI / 2], 10, 0.0); }); };
