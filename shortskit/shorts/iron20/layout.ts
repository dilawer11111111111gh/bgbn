// Iron20 · LAYOUT: where everything is and when, as plain numbers and pure functions (no three.js). The scene and checks.ts read the same numbers.
// World in metres: y = 0 sea level, the quay and the pier deck are at y = QUAY_Y. Characters work in D (1 D = D_SCALE m).
export const FPS = 30, FRAMES = 600, WIDTH = 1080, HEIGHT = 1920;
export const D_SCALE = 0.5;
export const m2D = (m: number) => m / D_SCALE;

// ---------- the harbour (m) ----------
export const QUAY_Y = 1.5;                 // top of the quay stones and of the pier planks
export const QUAY_FRONT = -22;            // the quay wall faces the sea at z = −22; land behind (z < −22)
export const PIER = { x0: -2, x1: 2, z0: -22, z1: 8 };   // the pier deck
export const IRON_BOAT = { at: [3.8, -7] as [number, number], ry: -Math.PI / 2, length: 9, beam: 3.2 };   // bow towards +z (open sea)
export const WOOD_BOATS = [
  { at: [-4.9, -4.5] as [number, number], ry: -Math.PI / 2, length: 8, beam: 2.9, hull: "#3f78c8", sail: "#f3e6cc", stripe: "#f0f0e6" },
  { at: [-4.9, -15] as [number, number], ry: -Math.PI / 2, length: 7.5, beam: 2.8, hull: "#2f9a6e", sail: "#f6d9b8", stripe: "#e64a36" },
  { at: [-22, 18] as [number, number], ry: -2.4, length: 9, beam: 3, hull: "#c8553a", sail: "#fff4e0", stripe: "#f2f2ea" },
];
export const BARNABY_BOAT = { at: [13.5, -18.3] as [number, number], ry: Math.PI, length: 12, beam: 4.2 };   // along the quay, bow towards −x
export const FERRY = { at: [-13, -18.9] as [number, number], ry: 0, length: 10, beam: 3.6 };
export const SMITHY = { at: [-9.5, -27.5] as [number, number] };   // centre of the shed floor (open side faces +z)
export const ANVIL = { at: [-9.0, -24.3] as [number, number], top: 0.78 };
export const FORGE = { at: [-11.3, -27.9] as [number, number] };
export const PLANK_DROP = { at: [-2.6, -8.7] as [number, number] };   // the plank the fisherman drops into the water (west of the pier)

// ---------- cast marks (m, on the quay / pier deck) ----------
export const MARKS = {
  tobiasPier: [1.5, -6.4] as [number, number],    // on the pier by the iron boat
  tobiasAnvil: [-9.55, -23.55] as [number, number],
  tobiasHull: [1.55, -9.3] as [number, number],
  pierA: [-0.35, -8.7] as [number, number], pierB: [0.55, -9.5] as [number, number],          // two locals behind Tobias in the hook (they gasp, then laugh)
  fisher: [-1.45, -8.4] as [number, number], localA: [-0.45, -9.7] as [number, number], localB: [0.55, -10.1] as [number, number],
  apprentice: [-8.15, -24.5] as [number, number],   // at the smithy, flinching at every blow
  ferryA: [-10.0, -22.75] as [number, number], ferryB: [-11.1, -23.0] as [number, number], ferryC: [-12.1, -22.65] as [number, number],
  hullA: [0.15, -10.4] as [number, number], hullB: [0.45, -7.9] as [number, number],
  crowd: [[-1.2, -3.2], [0.0, -2.5], [1.1, -3.0], [-0.7, -1.4], [0.6, -0.9], [-1.45, -5.2], [0.15, -4.6], [1.3, -4.8]] as [number, number][],
  barnaby: [0.6, -0.2] as [number, number], barnabyMate: [-0.5, 0.7] as [number, number],   // on his boat's deck (boat-local, m)
};

// ---------- timing (frames, from the word times) ----------
export const BEATS = {
  slap: 10, jump: [32, 50] as [number, number], present: [32, 56] as [number, number], knock1: 60, knock2: 73, worry: 92, laughA: 96,
  plankDrop: 214, plankHit: 224, nod: 242,
  hits: [285, 298, 312, 329], ferryRot: 383,
  hullHits: [412, 424, 436, 452, 467, 478], walkIn: 488, lean: 532, barnabyLaugh: 556, barnabyKing: 594,
};
/** USER NOTE "fast camera": the camera kicks on every hit (shake) and punches in on the strong words */
export const SHAKES = [10, 48, 60, 73, 224, 285, 298, 312, 329, 383, 389, 412, 424, 436, 452, 467, 478, 594];
export const PUNCHES = [38, 92, 152, 205, 242, 329, 383, 467, 532, 558, 594];

// ---------- the camera: pure function of the frame; 15 shots, each one a fast move ----------
export type Shot = { pos: [number, number, number]; target: [number, number, number]; fov: number; roll: number };
type Key = { f: number; pos: [number, number, number]; target: [number, number, number]; fov: number; roll?: number };
const ease = (t: number) => t * t * (3 - 2 * t);
const expo = (t: number) => 1 - Math.pow(1 - t, 3);   // fast start, soft landing (crash moves)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const along = (keys: Key[], F: number): Shot => {
  let i = 0; while (i < keys.length - 2 && F > keys[i + 1].f) i++;
  const a = keys[i], b = keys[i + 1], k = Math.min(1, Math.max(0, (F - a.f) / (b.f - a.f)));
  const e = b.f - a.f <= 12 ? expo(k) : 0.85 * ease(k) + 0.15 * k;   // short segments = crash moves
  return { pos: [0, 1, 2].map((j) => lerp(a.pos[j], b.pos[j], e)) as Shot["pos"], target: [0, 1, 2].map((j) => lerp(a.target[j], b.target[j], e)) as Shot["target"],
    fov: lerp(a.fov, b.fov, e), roll: lerp(a.roll ?? 0, b.roll ?? 0, e) };
};
const Y = QUAY_Y;
export const SHOTS: Key[][] = [
  // 0 · hook: crash in on Tobias slapping his iron boat (low angle, wide → tight in 8 f), the two locals behind him gasp
  [{ f: 0, pos: [-0.7, Y + 0.7, -2.6], target: [1.5, Y + 1.0, -6.6], fov: 98 }, { f: 8, pos: [0.3, Y + 1.0, -4.5], target: [1.5, Y + 1.05, -6.6], fov: 74 },
   { f: 30, pos: [0.75, Y + 0.85, -4.3], target: [1.6, Y + 1.0, -6.8], fov: 70, roll: -4 }],
  // 1 · "iron": from the water, looking up at Tobias jumping with arms out over his boat
  [{ f: 30, pos: [0.15, Y + 0.25, -4.6], target: [1.6, Y + 1.7, -6.7], fov: 94, roll: 6 }, { f: 60, pos: [0.35, Y + 0.3, -5.0], target: [1.6, Y + 1.6, -6.7], fov: 88, roll: 1 }],
  // 2 · "solid, heavy": macro of the rivets, his fist knocks, the lens kicks
  [{ f: 60, pos: [2.0, Y + 0.95, -4.8], target: [1.95, Y + 0.45, -6.5], fov: 78 }, { f: 90, pos: [1.95, Y + 0.85, -5.2], target: [2.0, Y + 0.4, -6.6], fov: 70 }],
  // 3 · "sinking": the camera dives to the waterline, tilted; Tobias gulps, the locals behind burst out laughing
  [{ f: 90, pos: [-0.6, Y + 2.3, -4.2], target: [1.4, Y + 0.9, -6.9], fov: 80 }, { f: 117, pos: [2.75, Y - 0.5, -4.7], target: [1.6, Y + 0.6, -7.6], fov: 88, roll: 14 }],
  // 4 · harbour wide: fast crane down from the sky over the moored boats to the arch
  [{ f: 117, pos: [-10, 13, 18], target: [-1, 3, -22], fov: 84 }, { f: 176, pos: [-0.3, Y + 2.6, -13.4], target: [0.4, Y + 3.3, -22], fov: 76 }],
  // 5 · "every boat was made of wood": racing low along the wooden hulls
  [{ f: 176, pos: [-2.65, Y - 0.55, 2.5], target: [-4.6, Y + 0.6, -4.5], fov: 90, roll: -5 }, { f: 219, pos: [-2.65, Y - 0.45, -7.5], target: [-4.6, Y + 0.7, -15], fov: 88, roll: 3 }],
  // 6 · plank splash → whip to the two locals laughing; crash zoom on "everybody"
  [{ f: 219, pos: [-2.2, Y + 0.6, -6.3], target: [-2.6, 0.1, -8.8], fov: 84 }, { f: 230, pos: [-1.7, Y + 1.15, -6.4], target: [-0.1, Y + 1.0, -9.9], fov: 82 },
   { f: 242, pos: [-1.5, Y + 1.15, -6.9], target: [-0.1, Y + 1.0, -9.9], fov: 64 }, { f: 276, pos: [-1.2, Y + 1.05, -7.3], target: [0.0, Y + 1.0, -9.9], fov: 60, roll: -3 }],
  // 7 · the smithy: hero low angle, the camera orbits while he swings, kicked on every blow
  [{ f: 276, pos: [-8.0, Y + 0.45, -21.7], target: [-9.4, Y + 1.25, -24.0], fov: 94 }, { f: 321, pos: [-10.9, Y + 0.6, -21.9], target: [-9.4, Y + 1.25, -24.0], fov: 88 }],
  // 8 · "only knew iron": tight on his face, the forge behind
  [{ f: 321, pos: [-9.3, Y + 1.45, -22.35], target: [-9.55, Y + 1.35, -23.55], fov: 62 }, { f: 344, pos: [-9.35, Y + 1.42, -22.7], target: [-9.55, Y + 1.35, -23.55], fov: 56, roll: 4 }],
  // 9 · the last ferry: tracking along it from the quay
  [{ f: 344, pos: [-5.2, Y + 2.0, -23.4], target: [-11.6, Y + 0.2, -20.8], fov: 80 }, { f: 383, pos: [-6.3, Y + 1.6, -23.6], target: [-12.6, Y + 0.0, -20.2], fov: 76 }],
  // 10 · "rotted away": low on the quay, it sinks; the locals in front grab their heads
  [{ f: 383, pos: [-6.2, 0.7, -18.6], target: [-12.6, 0.9, -20.2], fov: 94, roll: -8 }, { f: 408, pos: [-6.6, 0.9, -18.9], target: [-12.6, 0.7, -20.4], fov: 90, roll: -3 }],
  // 11 · "he hammered": from his boat, sparks, kicked on every hit
  [{ f: 408, pos: [3.35, Y + 1.5, -11.6], target: [1.6, Y + 0.85, -9.3], fov: 80 }, { f: 452, pos: [3.0, Y + 1.55, -10.7], target: [1.6, Y + 0.9, -9.2], fov: 76 }],
  // 12 · "iron plates": very low on the pier planks, hero angle, two locals behind flinching
  [{ f: 452, pos: [2.65, Y + 0.1, -7.4], target: [1.6, Y + 1.25, -9.3], fov: 96, roll: 7 }, { f: 488, pos: [2.75, Y + 0.15, -8.3], target: [1.6, Y + 1.2, -9.4], fov: 92, roll: -4 }],
  // 13 · "the whole harbour came": the crowd marches at the lens, the camera backs away and rises to show the boat
  [{ f: 488, pos: [0.2, Y + 1.2, 2.2], target: [0.0, Y + 0.9, -4.5], fov: 84 }, { f: 543, pos: [-1.3, Y + 3.0, 3.9], target: [2.6, Y + 0.2, -6.0], fov: 86 }],
  // 14 · Barnaby: crash zoom to his face, then he laughs; a slow orbit
  [{ f: 543, pos: [12.9, Y + 2.6, -10.2], target: [12.9, Y + 1.2, -18.1], fov: 92 }, { f: 552, pos: [12.9, Y + 1.45, -15.0], target: [12.9, Y + 1.05, -18.1], fov: 70 },
   { f: 600, pos: [13.6, Y + 1.35, -15.5], target: [12.9, Y + 1.05, -18.1], fov: 64, roll: 3 }],
];
export const CUTS = SHOTS.slice(1).map((k) => k[0].f);
export const shot = (F: number) => CUTS.filter((c) => F >= c).length;
/** the place each shot is in (acting): 0 pier, 1 harbour/plank, 2 smithy, 3 ferry, 4 hull, 5 crowd, 6 Barnaby */
export const PLACE_OF_SHOT = [0, 0, 0, 0, 1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 6];
export const section = (F: number) => PLACE_OF_SHOT[shot(F)];
const hsh = (i: number) => { const v = Math.sin(i * 91.7 + 13.1) * 43758.5; return v - Math.floor(v); };
/** shake: a decaying kick after every hit (pos jitter m, roll deg); punch: a quick fov dip on the strong words */
export const shake = (F: number) => { let x = 0, y = 0, r = 0; for (const h of SHAKES) { const d = F - h; if (d < 0 || d > 14) continue; const a = Math.exp(-d / 3.5);
  x += 0.05 * a * Math.sin(d * 2.9 + hsh(h)); y += 0.06 * a * Math.cos(d * 3.3 + h); r += 0.9 * a * Math.sin(d * 1.1 + h * 0.7); } return { x, y, r }; };
export const punch = (F: number) => { let k = 0; for (const p of PUNCHES) { const d = F - p; if (d >= -2 && d < 12) k = Math.max(k, d < 1 ? (d + 2) / 3 : Math.exp(-(d - 1) / 4)); } return k; };
export const cam = (F: number): Shot => { const s = along(SHOTS[shot(F)], F), k = shake(F), p = punch(F);
  return { pos: [s.pos[0] + k.x, s.pos[1] + k.y, s.pos[2]], target: s.target, fov: s.fov * (1 - 0.12 * p), roll: s.roll + k.r }; };
