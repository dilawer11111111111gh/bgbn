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
  fisher: [-1.45, -8.4] as [number, number], localA: [-0.45, -9.7] as [number, number], localB: [0.55, -10.1] as [number, number],
  facepalm: [-11.2, -22.75] as [number, number],
  crowd: [[-1.2, -3.2], [0.0, -2.5], [1.1, -3.0], [-0.7, -1.4], [0.6, -0.9], [-1.45, -5.2], [0.15, -4.6], [1.3, -4.8]] as [number, number][],
  barnaby: [0.6, -0.2] as [number, number],          // on his boat's deck (boat-local, m)
};

// ---------- timing (frames, from the word times) ----------
export const CUTS = [117, 276, 344, 408, 543];
export const BEATS = {
  slap: 10, present: [32, 44] as [number, number], knock1: 60, knock2: 73, worry: 92,
  plankDrop: 214, plankHit: 224, nod: 242,
  hits: [285, 298, 312, 329], ferryRot: 383,
  hullHits: [412, 424, 436, 452, 467], lean: 532, barnabyKing: 594,
};
/** the shot index (camera) and the place index (acting): shots 2 and 3 are both the smithy/ferry place */
export const shot = (F: number) => CUTS.filter((c) => F >= c).length;
export const section = (F: number) => [0, 1, 2, 2, 3, 4][shot(F)];

// ---------- the camera: pure function of the frame; one travelling move per section ----------
export type Shot = { pos: [number, number, number]; target: [number, number, number]; fov: number; roll: number };
type Key = { f: number; pos: [number, number, number]; target: [number, number, number]; fov: number; roll?: number };
const ease = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const along = (keys: Key[], F: number): Shot => {
  let i = 0; while (i < keys.length - 2 && F > keys[i + 1].f) i++;
  const a = keys[i], b = keys[i + 1], k = Math.min(1, Math.max(0, (F - a.f) / (b.f - a.f)));
  // keys inside a section blend with a soft ease, but the camera never stops: a small linear drift is mixed in
  const e = 0.85 * ease(k) + 0.15 * k;
  return { pos: [0, 1, 2].map((j) => lerp(a.pos[j], b.pos[j], e)) as Shot["pos"], target: [0, 1, 2].map((j) => lerp(a.target[j], b.target[j], e)) as Shot["target"],
    fov: lerp(a.fov, b.fov, e), roll: lerp(a.roll ?? 0, b.roll ?? 0, e) };
};
const Y = QUAY_Y;
export const SHOTS: Key[][] = [
  // 1-2 · the pier and the iron boat: tight on Tobias → Tobias with his boat → down to the plates and the waterline (he looks down, worried)
  [{ f: 0, pos: [0.2, Y + 1.35, -4.2], target: [1.45, Y + 1.2, -6.4], fov: 72 },
   { f: 46, pos: [-0.2, Y + 1.8, -3.2], target: [2.5, Y + 0.6, -7.0], fov: 82 },
   { f: 86, pos: [0.4, Y + 1.0, -4.0], target: [2.2, Y + 0.2, -6.7], fov: 84 },
   { f: 117, pos: [0.9, Y + 0.6, -4.5], target: [2.5, Y - 0.3, -7.0], fov: 82 }],
  // 3-4 · harbour wide: crane down from the sea over the moored boats, then travel to the fisherman and the two locals
  [{ f: 117, pos: [-9, 9, 16], target: [-1, 3, -22], fov: 80 },
   { f: 200, pos: [0.0, 5.2, 4.0], target: [-1.4, 1.8, -10], fov: 82 },
   { f: 276, pos: [-1.3, Y + 1.3, -6.4], target: [-0.7, Y + 0.75, -9.6], fov: 80 }],
  // 5 · the smithy: push in on the anvil
  [{ f: 276, pos: [-7.4, Y + 1.5, -20.8], target: [-9.3, Y + 0.95, -24.4], fov: 78 },
   { f: 344, pos: [-8.1, Y + 1.4, -21.4], target: [-9.5, Y + 0.95, -24.3], fov: 74 }],
  // 6 · the old ferry from the quay, Tobias hammering in the foreground left, a local facepalms
  [{ f: 344, pos: [-6.4, Y + 1.9, -24.2], target: [-12.2, Y - 0.1, -19.9], fov: 80 },
   { f: 408, pos: [-6.9, Y + 2.2, -23.6], target: [-12.6, Y - 0.4, -19.6], fov: 78 }],
  // 7-8 · hammering the iron boat (seen from the boat) → pull back and rise behind the crowd
  [{ f: 408, pos: [3.3, Y + 1.5, -11.7], target: [1.6, Y + 0.85, -9.3], fov: 80 },
   { f: 485, pos: [3.0, Y + 1.6, -10.9], target: [1.6, Y + 0.85, -9.1], fov: 80 },
   { f: 510, pos: [2.3, Y + 4.0, -9.8], target: [1.0, Y + 0.6, -2.5], fov: 82 },   // rise first, then pull back high over the crowd (no heads near the lens)
   { f: 543, pos: [-2.4, Y + 5.0, 3.4], target: [3.4, Y - 0.2, -7.0], fov: 82 }],
  // 9 · Barnaby on his boat: push to his face
  [{ f: 543, pos: [12.9, Y + 1.6, -12.4], target: [12.9, Y + 1.0, -18.1], fov: 78 },
   { f: 600, pos: [12.9, Y + 1.35, -15.4], target: [12.9, Y + 1.05, -18.1], fov: 72 }],
];
export const cam = (F: number): Shot => along(SHOTS[shot(F)], F);

