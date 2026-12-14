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
  narrator: [0.3, -3.4] as [number, number],      // old Finn, the storyteller, on the pier in front of the iron boat (shots 0 and 2)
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

// ---------- timing (frames, from the word times: iron/words.json × 30) ----------
// v3 (user notes: "acting must match the script", "lips on the dialogue", "too many cuts"): ONE shot per line of the script, every action on its word.
export const BEATS = {
  slap: 60, jump: [34, 46] as [number, number], present: [32, 56] as [number, number], knock1: 60, knock2: 73, worry: 92, laughA: 97,   // "solid" 60 slap, "heavy" 73 fist, "sinking" 92, "iron." 97
  plankDrop: 218, plankHit: 228, nod: 242,                     // "Wood" 220: thrown, lands on "floats" 228; "everybody knows that" 242-271
  hits: [285, 298, 310, 331], ferryRot: 383,                   // "Tobias" 285, "black-" 298, "-smith" 310, "iron" 331; "rotted" 383
  hullHits: [14, 412, 424, 436, 453, 467], walkIn: 488, lean: 518, barnabyLaugh: 558, barnabyKing: 588,   // "built" 14; "hammered" 412 … "plates" 467; "watch" 518; "Barnaby" 558
};
/** the camera kicks only on the hits (shake) and punches in on a few strong words */
export const SHAKES = [14, 60, 73, 228, 285, 298, 310, 331, 383, 389, 412, 424, 436, 453, 467, 594];
export const PUNCHES = [38, 60, 73, 152, 331, 532, 594];
/** v4: no narrator on screen (the pictures show the words) */
export const NARRATOR_TALKS: [number, number][] = [];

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
// v4 (user note: "He → his face, built → down to his hands and the tools, a boat → the whole boat, iron → his face"): EVERY WORD SHOWS WHAT IT SAYS.
// The camera moves from picture to picture inside a place; cuts only where the place changes (on a word boundary).
export const SHOTS: Key[][] = [
  // 0 · "He | built | a boat | out of iron,": his face → tilt down to the hammer on the rivets (blow on "built") → crane up and back over the whole iron boat → swoop to him, arms up on "iron"
  [{ f: 0, pos: [2.55, Y + 1.45, -10.0], target: [1.55, Y + 1.5, -9.3], fov: 48 }, { f: 9, pos: [2.6, Y + 1.4, -10.0], target: [1.6, Y + 1.45, -9.3], fov: 46 },
   { f: 15, pos: [3.1, Y + 1.3, -10.4], target: [2.15, Y + 0.5, -9.25], fov: 58 }, { f: 16, pos: [3.1, Y + 1.3, -10.38], target: [2.15, Y + 0.49, -9.25], fov: 58 },
   { f: 33, pos: [-3.0, Y + 6.0, -2.6], target: [3.6, Y + 0.0, -7.5], fov: 66 }],
  // 1 · "out of iron,": cut to a low hero angle, he throws his arms up, the locals gasp
  [{ f: 33, pos: [1.6, Y + 0.5, -11.7], target: [1.55, Y + 1.5, -9.3], fov: 66 }, { f: 47, pos: [1.6, Y + 0.6, -11.1], target: [1.55, Y + 1.55, -9.3], fov: 60 }],
  // 2 · "solid, heavy, sinking iron.": low by the hull; slap on "solid", fist on "heavy"; on "sinking" the lens crashes into his face; on "iron." it pulls back: the locals behind laugh
  [{ f: 47, pos: [1.0, Y + 0.3, -4.3], target: [1.7, Y + 1.2, -6.6], fov: 66 }, { f: 86, pos: [1.15, Y + 0.4, -4.7], target: [1.65, Y + 1.25, -6.6], fov: 60 },
   { f: 93, pos: [1.05, Y + 1.3, -5.25], target: [1.5, Y + 1.5, -6.4], fov: 46 }, { f: 99, pos: [1.03, Y + 1.31, -5.2], target: [1.5, Y + 1.5, -6.4], fov: 45 },
   { f: 107, pos: [0.7, Y + 1.45, -3.6], target: [0.7, Y + 1.15, -8.6], fov: 64 }, { f: 113, pos: [0.65, Y + 1.5, -3.4], target: [0.7, Y + 1.15, -8.6], fov: 62 }],
  // 2 · "You see, in the harbor town of Saltmouth,": from the sky down over the harbour onto the SALTMOUTH arch
  [{ f: 113, pos: [-10, 13, 18], target: [-1, 3, -22], fov: 84 }, { f: 165, pos: [-0.3, Y + 2.6, -13.4], target: [0.4, Y + 3.3, -22], fov: 70 }],
  // 3 · "every boat was made of wood.": racing low past the wooden hulls ("every boat"), ending on the planks of one ("wood")
  [{ f: 165, pos: [-2.65, Y - 0.55, 2.5], target: [-4.6, Y + 0.6, -4.5], fov: 90, roll: -5 }, { f: 198, pos: [-2.8, Y - 0.5, -9.0], target: [-4.6, Y + 0.5, -15], fov: 80, roll: 2 },
   { f: 212, pos: [-3.0, Y - 0.7, -12.3], target: [-3.75, Y - 0.85, -14.2], fov: 58 }],
  // 4 · "Wood floats, everybody knows that.": the plank tossed on "Wood", followed into the water on "floats"; up to the three locals nodding, arms crossed
  [{ f: 212, pos: [-3.0, Y + 1.25, -5.3], target: [-1.6, Y + 1.55, -8.6], fov: 58 }, { f: 222, pos: [-2.9, Y + 1.2, -5.5], target: [-2.0, Y + 1.4, -8.6], fov: 60 },
   { f: 230, pos: [-2.7, Y + 0.9, -5.9], target: [-2.6, 0.3, -8.7], fov: 62 }, { f: 238, pos: [-2.7, Y + 0.85, -6.0], target: [-2.6, 0.35, -8.7], fov: 60 },
   { f: 246, pos: [-2.4, Y + 1.2, -5.7], target: [-0.6, Y + 1.35, -9.2], fov: 62 }, { f: 276, pos: [-1.9, Y + 1.25, -6.3], target: [-0.6, Y + 1.35, -9.2], fov: 52 }],
  // 5 · "And Tobias | the blacksmith | only knew | iron,": his face → pull back to the whole smithy, blows on "black-" "-smith" → push in, hammer held up, a grin → down to the glowing iron on the anvil, the last blow
  [{ f: 276, pos: [-9.3, Y + 1.45, -22.35], target: [-9.55, Y + 1.4, -23.55], fov: 58 }, { f: 289, pos: [-9.32, Y + 1.45, -22.5], target: [-9.55, Y + 1.4, -23.55], fov: 54 },
   { f: 297, pos: [-7.9, Y + 0.5, -21.3], target: [-9.4, Y + 1.25, -24.0], fov: 90 }, { f: 312, pos: [-8.3, Y + 0.6, -21.5], target: [-9.4, Y + 1.3, -24.0], fov: 84 },
   { f: 320, pos: [-9.15, Y + 1.5, -22.35], target: [-9.5, Y + 1.6, -23.55], fov: 62 }, { f: 327, pos: [-8.75, Y + 1.15, -23.0], target: [-8.95, Y + 0.8, -24.3], fov: 56 },
   { f: 344, pos: [-8.78, Y + 1.12, -23.1], target: [-8.95, Y + 0.8, -24.3], fov: 52, roll: 3 }],
  // 6 · "so when the town's last ferry | rotted | away,": behind the townsfolk at the old ferry; on "rotted" the lens whips down to the water as it goes under
  [{ f: 344, pos: [-5.2, Y + 2.0, -23.4], target: [-11.6, Y + 0.2, -20.8], fov: 80 }, { f: 379, pos: [-6.3, Y + 1.6, -23.6], target: [-12.6, Y + 0.0, -20.2], fov: 72 },
   { f: 387, pos: [-6.2, 0.7, -18.6], target: [-12.6, 0.9, -20.2], fov: 94, roll: -4 }, { f: 408, pos: [-6.6, 0.9, -18.9], target: [-12.6, 0.7, -20.4], fov: 90, roll: -2 }],
  // 7 · "he hammered | a new one together | out of iron plates.": the hammer on the rivets → pull out to the hull and him → along the riveted plates → up to his proud face on "plates"
  [{ f: 408, pos: [3.1, Y + 1.3, -10.4], target: [2.15, Y + 0.5, -9.25], fov: 58 }, { f: 420, pos: [3.1, Y + 1.32, -10.45], target: [2.15, Y + 0.52, -9.25], fov: 60 },
   { f: 432, pos: [3.4, Y + 1.8, -12.3], target: [1.9, Y + 0.9, -9.3], fov: 80 }, { f: 440, pos: [3.3, Y + 1.7, -12.0], target: [1.9, Y + 0.9, -9.3], fov: 78 },
   { f: 456, pos: [3.05, Y + 0.55, -7.6], target: [2.45, Y + 0.1, -9.0], fov: 62 }, { f: 461, pos: [3.0, Y + 0.6, -7.8], target: [2.45, Y + 0.1, -9.0], fov: 60 },
   { f: 475, pos: [2.65, Y + 1.4, -10.1], target: [1.55, Y + 1.4, -9.3], fov: 62 }, { f: 488, pos: [2.6, Y + 1.45, -10.0], target: [1.55, Y + 1.55, -9.3], fov: 58 }],
  // 8 · "The whole harbor came | to watch it sink,": the crowd marches at the lens; on "watch" they stop and lean in, rubbing their hands
  [{ f: 488, pos: [0.2, Y + 1.2, 2.2], target: [0.0, Y + 0.9, -4.5], fov: 84 }, { f: 543, pos: [-1.3, Y + 3.0, 3.9], target: [2.6, Y + 0.2, -6.0], fov: 86 }],
  // 9 · "his rival | Barnaby, | the wood boat king,": crash zoom to Barnaby; he laughs on his own name; hands on hips, chest out on "king"
  [{ f: 543, pos: [12.9, Y + 2.6, -10.2], target: [12.9, Y + 1.2, -18.1], fov: 92 }, { f: 552, pos: [12.9, Y + 1.45, -15.0], target: [12.9, Y + 1.05, -18.1], fov: 70 },
   { f: 580, pos: [13.3, Y + 1.25, -15.3], target: [12.9, Y + 1.05, -18.1], fov: 66 }, { f: 600, pos: [13.4, Y + 0.95, -15.7], target: [12.9, Y + 1.2, -18.1], fov: 58, roll: 3 }],
];
export const CUTS = SHOTS.slice(1).map((k) => k[0].f);
export const shot = (F: number) => CUTS.filter((c) => F >= c).length;
/** the place each shot is in (acting): 0 pier, 1 harbour/plank, 2 smithy, 3 ferry, 4 hull, 5 crowd, 6 Barnaby */
export const PLACE_OF_SHOT = [4, 4, 0, 1, 1, 1, 2, 3, 4, 5, 6];
export const section = (F: number) => PLACE_OF_SHOT[shot(F)];
const hsh = (i: number) => { const v = Math.sin(i * 91.7 + 13.1) * 43758.5; return v - Math.floor(v); };
/** shake: a decaying kick after every hit (pos jitter m, roll deg); punch: a quick fov dip on the strong words */
export const shake = (F: number) => { let x = 0, y = 0, r = 0; for (const h of SHAKES) { const d = F - h; if (d < 0 || d > 14) continue; const a = Math.exp(-d / 3.5);
  x += 0.05 * a * Math.sin(d * 2.9 + hsh(h)); y += 0.06 * a * Math.cos(d * 3.3 + h); r += 0.9 * a * Math.sin(d * 1.1 + h * 0.7); } return { x, y, r }; };
export const punch = (F: number) => { let k = 0; for (const p of PUNCHES) { const d = F - p; if (d >= -2 && d < 12) k = Math.max(k, d < 1 ? (d + 2) / 3 : Math.exp(-(d - 1) / 4)); } return k; };
export const cam = (F: number): Shot => { const s = along(SHOTS[shot(F)], F), k = shake(F), p = punch(F);
  return { pos: [s.pos[0] + k.x, s.pos[1] + k.y, s.pos[2]], target: s.target, fov: s.fov * (1 - 0.12 * p), roll: s.roll + k.r }; };
