// Iron2 · LAYOUT: THE IRON BOAT (part 2, 59 s). Where everything is and when, as plain numbers and pure functions (no three.js).
// World in metres: y = 0 sea level, the quay is at y = QUAY_Y. Characters work in D (1 D = D_SCALE m). Frames come from the user's voice (words.ts × 30).
// User rules: every word shows what it says; a dialogue line = the speaking character on screen with lips on exactly his words; cuts only on word boundaries.
import { WORDS } from "./words";
export const FPS = 30, FRAMES = 1775, WIDTH = 1080, HEIGHT = 1920;
export const D_SCALE = 0.5;
export const m2D = (m: number) => m / D_SCALE;

// ---------- the harbour (m) ----------
export const QUAY_Y = 1.5;
export const QUAY_FRONT = -22;
export const PIER = { x0: -2, x1: 2, z0: -22, z1: 8 };
/** the iron boat: on a slipway on the quay (length along x), launched sideways into the sea */
export const IRON_BOAT = { slip: [7, -23.6] as [number, number], water: [7, -17.4] as [number, number], ry: 0, length: 9, beam: 3.2, slipY: 2.8 };
export const WOOD_BOATS = [
  { at: [-4.9, -4.5] as [number, number], ry: -Math.PI / 2, length: 8, beam: 2.9, hull: "#3f78c8", sail: "#f3e6cc", stripe: "#f0f0e6" },
  { at: [-4.9, -15] as [number, number], ry: -Math.PI / 2, length: 7.5, beam: 2.8, hull: "#2f9a6e", sail: "#f6d9b8", stripe: "#e64a36" },
  { at: [-22, 18] as [number, number], ry: -2.4, length: 9, beam: 3, hull: "#c8553a", sail: "#fff4e0", stripe: "#f2f2ea" },
];
/** Barnaby's big red wooden boat, east along the quay (bow towards −x) */
export const BARNABY_BOAT = { at: [20, -18.3] as [number, number], ry: Math.PI, length: 12, beam: 4.2 };
export const BARNABY_DEPTH = 0.95 * (BARNABY_BOAT.beam / 3.2);
export const FERRY = { at: [-15, -18.9] as [number, number], ry: 0, length: 10, beam: 3.6 };
export const SMITHY = { at: [-9.5, -27.5] as [number, number] };
export const ANVIL = { at: [-9.0, -24.3] as [number, number], top: 0.78 };
export const FORGE = { at: [-11.3, -27.9] as [number, number] };
export const STALL = { at: [1.2, -26.95] as [number, number] };
export const ROPE = { bollard: [5.3, -27.35] as [number, number], hull: [5.3, 2.75, -25.05] as [number, number, number] };

// ---------- cast marks (m) ----------
export const MARKS = {
  tobias: [6.4, -26.45] as [number, number],        // landward of the boat on the slipway, by the rope
  tobiasPost: [6.0, -22.75] as [number, number],    // after the launch: on the quay edge, the floating boat behind him
  finn: [1.0, -23.05] as [number, number], pip: [0.35, -22.7] as [number, number],
  crowd: [[-1.0, -23.25], [-2.2, -23.0], [-3.3, -23.4], [-1.6, -24.45], [-0.35, -24.65], [-2.85, -24.6], [-1.05, -25.8], [-2.3, -25.95]] as [number, number][],
  barnabyStall: [1.2, -27.75] as [number, number],
  cust: [[-0.15, -26.45], [2.65, -26.5]] as [number, number][],
  barnabyBoat: [18.0, -23.3] as [number, number],    // in front of his sign and his boat
  barnabyQuay: [15.6, -22.75] as [number, number],   // where he jumps from
  barnabyDeck: [17.4, -17.3] as [number, number],    // where he lands (and goes down)
  finnEnd: [15.0, -22.75] as [number, number], pipEnd: [14.35, -22.6] as [number, number],
};

// ---------- timing (frames, the user's voice) ----------
export const BEATS = {
  boatReveal: 47, sink0: 57, slapHull: 127, knockIron: 162,
  ha: 209, anchor: 271, crowdLaugh: 279, tickets: 361, frontRow: 401, coin: 432, watchSink: 465,
  nod: 640, axeUp: 742, chop: 784, slide: [796, 834] as [number, number], splash: 836, float: 884, floats: 922, impossible: 959,
  shape: 1310, luck: 1346, jump: [1458, 1476] as [number, number], stomp: 1531, snap: 1541, help: 1580, didnt: 1725,
};
/** who speaks which words (lips), from the script */
export const TALKS: Record<string, [number, number][]> = {
  barnaby: [[195, 290], [400, 482], [959, 982], [1346, 1442], [1580, 1592]],
  pip: [[493, 551], [917, 942]],
  finn: [[561, 666], [1601, 1694]],
  tobias: [[1255, 1324]],
};
export const SHAKES = [127, 162, 784, 836, 842, 884, 959, 1531, 1541, 1546];
export const PUNCHES = [47, 162, 209, 271, 401, 432, 784, 884, 922, 959, 1310, 1346, 1541, 1580];

/** the iron boat over time: on the slipway, sliding sideways, splash, deep dip, then up and floating on "floated" */
export const ironBoat = (F: number) => {
  const [s0, s1] = BEATS.slide, S = IRON_BOAT;
  if (F < s0) return { x: S.slip[0], z: S.slip[1], y: S.slipY, rx: 0, onWater: 0 };
  if (F < s1) { const u = Math.pow((F - s0) / (s1 - s0), 2), z = S.slip[1] + (S.water[1] - S.slip[1]) * u;
    const fall = Math.max(0, (u - 0.32) / 0.68), y = S.slipY - (S.slipY + 1.1) * fall * fall;
    return { x: S.slip[0], z, y, rx: 0.42 * Math.sin(Math.PI * Math.min(1, fall * 1.1)) + 0.1 * fall, onWater: 0 }; }
  const d = F - s1, fl = F - BEATS.float, hold = F < BEATS.float ? Math.min(1, d / 12) : Math.exp(-fl / 4);
  const y = -1.1 * Math.exp(-d / 14) - 0.55 * hold + (fl >= 0 ? 0.32 * Math.exp(-fl / 10) * Math.sin(fl * 0.3) : 0);
  return { x: S.water[0], z: S.water[1], y, rx: 0.1 * Math.exp(-d / 20) + 0.16 * Math.exp(-d / 30) * Math.sin(d * 0.3), onWater: 1 };
};
/** Barnaby's boat: steady; a dip when he lands; on "snapped" it breaks and goes under (the mast tip under on "didn't") */
export const barnabyBoatSink = (F: number) => {
  const land = BEATS.jump[1], dl = F - land, kick = dl >= 0 && dl < 40 ? -0.12 * Math.exp(-dl / 10) * Math.cos(dl * 0.5) : 0;
  if (F < BEATS.snap) return { dy: kick, rx: kick * 0.5, rz: 0 };
  const k = Math.min(1, (F - BEATS.snap) / 18), d = Math.max(0, F - BEATS.snap - 18), dy = -2.4 * (1 - Math.pow(1 - k, 2)) - 0.035 * Math.min(d, 131) - 0.14 * Math.max(0, d - 131);
  return { dy, rx: -0.22 * k, rz: 0.12 * k };
};
/** the deck height of Barnaby's boat (world y) at frame F (the boat does not ride the waves) */
export const barnabyDeckY = (F: number) => -0.05 + BARNABY_DEPTH + barnabyBoatSink(F).dy;

// ---------- the camera: pure function of the frame ----------
export type Shot = { pos: [number, number, number]; target: [number, number, number]; fov: number; roll: number };
type V = [number, number, number];
type Key = { f: number; pos: V; target: V; fov: number; roll?: number };
const ease = (t: number) => t * t * (3 - 2 * t);
const expo = (t: number) => 1 - Math.pow(1 - t, 3);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const along = (keys: Key[], F: number): Shot => {
  let i = 0; while (i < keys.length - 2 && F > keys[i + 1].f) i++;
  const a = keys[i], b = keys[i + 1], k = Math.min(1, Math.max(0, (F - a.f) / (b.f - a.f)));
  const e = b.f - a.f <= 12 ? expo(k) : 0.6 * expo(k) + 0.4 * ease(k);   // v5: every move starts fast
  return { pos: [0, 1, 2].map((j) => lerp(a.pos[j], b.pos[j], e)) as V, target: [0, 1, 2].map((j) => lerp(a.target[j], b.target[j], e)) as V,
    fov: lerp(a.fov, b.fov, e), roll: lerp(a.roll ?? 0, b.roll ?? 0, e) };
};
const Y = QUAY_Y;
const K = (f: number, pos: V, target: V, fov: number, roll = 0): Key => ({ f, pos, target, fov, roll });
/** face of a grown man standing on the quay at mark m (world) */
const face = (m: [number, number], up = 1.5): V => [m[0], Y + up, m[1]];
const M = MARKS;
export const SHOTS: Key[][] = [
  // 0 · "Everyone | came to watch | his boat | sink.": along the faces of the crowd → whip onto the iron boat on its slipway → crane up, the crowd mocks in the front
  [K(0, [-3.6, Y + 1.55, -20.9], [-2.4, Y + 1.4, -24.2], 56), K(40, [-0.2, Y + 1.5, -20.9], [-0.2, Y + 1.35, -24.4], 60)],
  // 1 · "his boat | sink.": cut to the pier: the whole iron boat on its slipway, the lens rises over it
  [K(40, [2.6, Y + 2.2, -14.6], [6.8, Y + 1.6, -24.0], 74), K(52, [3.4, Y + 1.5, -17.2], [6.8, Y + 1.8, -24.0], 66), K(91, [2.2, Y + 3.6, -13.0], [6.8, Y + 1.1, -24.0], 58, 3)],
  // 1 · "Tobias | the blacksmith | had built | a boat | out of iron.": his face (land side, the hull behind him) → pull back → down to his hand on the hull → crane up over the whole boat → back down, the knock on "iron"
  [K(91, [6.7, Y + 1.55, -27.75], face(M.tobias, 1.48), 46), K(100, [6.75, Y + 1.5, -27.85], face(M.tobias, 1.45), 48), K(121, [7.3, Y + 1.3, -28.25], face(M.tobias, 1.2), 64),
   K(131, [7.2, Y + 1.25, -27.55], [6.6, Y + 1.1, -25.4], 56), K(160, [7.6, Y + 7.2, -28.3], [7.0, Y + 1.6, -23.2], 84),
   K(170, [7.4, Y + 1.8, -28.0], [6.6, Y + 1.55, -26.0], 58), K(195, [7.25, Y + 1.7, -27.9], face(M.tobias, 1.45), 52)],
  // 2 · Barnaby at his ticket stall: "Iron? Ha! That's not a boat! That's an anchor!" (lips), the crowd laughs on the pull-out
  [K(195, [1.40, Y + 1.8, -23.9], face(M.barnabyStall, 1.45), 66), K(204, [1.30, Y + 1.58, -26.1], face(M.barnabyStall, 1.48), 46),
   K(262, [1.75, Y + 1.5, -26.0], face(M.barnabyStall, 1.4), 52), K(275, [1.60, Y + 1.55, -25.4], face(M.barnabyStall, 1.25), 62),
   K(302, [1.20, Y + 2.0, -24.0], [1.20, Y + 1.0, -26.9], 72)],
  // 3 · "Barnaby, | the wood boat | king,": crash in on him at his big red boat → pan onto the wooden hull → back to him, chest out
  [K(302, [12.2, Y + 1.6, -20.6], face(M.barnabyBoat, 1.4), 74), K(311, [16.1, Y + 1.5, -21.6], face(M.barnabyBoat, 1.45), 52),
   K(322, [15.9, Y + 1.4, -21.5], [19.0, Y - 0.2, -19.6], 66), K(337, [15.8, Y + 1.3, -21.5], [19.5, Y - 0.1, -19.4], 68),
   K(346, [16.3, Y + 1.15, -21.7], face(M.barnabyBoat, 1.4), 54), K(354, [16.4, Y + 1.05, -21.8], face(M.barnabyBoat, 1.45), 50)],
  // 4 · "even sold tickets. | Front row! One coin! Watch it sink!": the ticket fan in his hand → his face shouting (lips), customers pay
  [K(354, [1.55, Y + 1.55, -26.15], [1.0, Y + 1.4, -27.5], 54), K(372, [1.5, Y + 1.6, -26.1], [1.0, Y + 1.45, -27.5], 56),
   K(395, [1.80, Y + 1.55, -25.6], face(M.barnabyStall, 1.35), 62), K(430, [1.45, Y + 1.55, -25.9], face(M.barnabyStall, 1.45), 54),
   K(462, [1.30, Y + 1.6, -26.15], face(M.barnabyStall, 1.5), 48), K(493, [1.20, Y + 1.65, -26.25], face(M.barnabyStall, 1.5), 44)],
  // 5 · Pip, at a kid's height, tugs his grandpa's coat: "Grandpa, will it really sink?" (lips)
  [K(493, [1.35, Y + 0.95, -20.7], [0.45, Y + 1.05, -22.7], 58), K(561, [1.15, Y + 1.0, -21.15], [0.45, Y + 1.1, -22.7], 50)],
  // 6 · Old Finn: "Iron always sinks, lad. Everybody knows that." (lips) → pull back: the whole crowd nods
  [K(561, [-0.4, Y + 1.7, -21.5], face(M.finn, 1.45), 50), K(625, [2.55, Y + 1.6, -21.55], face(M.finn, 1.42), 44),
   K(675, [1.6, Y + 2.2, -20.3], [-1.2, Y + 1.2, -24.0], 70)],
  // 7 · "Tobias didn't say a word.": a slow push into his silent face
  [K(675, [5.6, Y + 1.5, -28.1], face(M.tobias, 1.48), 52), K(729, [5.9, Y + 1.5, -27.6], face(M.tobias, 1.5), 36)],
  // 8 · "He just | raised his axe | and cut | the rope.": low, the axe up against the sky → the chop → down to the rope snapping
  [K(729, [5.0, Y + 0.55, -28.1], [6.3, Y + 2.0, -26.4], 62), K(770, [5.1, Y + 0.5, -28.05], [6.25, Y + 2.6, -26.35], 66),
   K(786, [4.5, Y + 1.0, -28.1], [5.4, Y + 0.85, -26.45], 60), K(806, [4.55, Y + 0.95, -28.05], [5.45, Y + 0.75, -26.55], 56)],
  // 9 · "The boat | hit the water, | and it | floated!": from the sea, the boat slides off the quay at the lens → splash → it dips deep … and pops up
  [K(806, [7.8, 4.2, -2.0], [7.0, 2.6, -22.5], 62), K(834, [7.5, 2.6, -5.8], [7.0, 1.4, -19.5], 68, -3),
   K(846, [7.4, 2.2, -6.4], [7.0, 0.6, -18.0], 64), K(884, [7.3, 1.4, -8.2], [7.0, 1.0, -17.6], 66, 2), K(917, [8.6, 3.6, -6.6], [7.0, 1.4, -17.6], 60)],
  // 10 · Pip jumps: "It floats!" (lips)
  [K(917, [1.9, Y + 0.85, -20.8], [0.4, Y + 1.1, -22.7], 56), K(959, [1.75, Y + 0.9, -21.0], [0.4, Y + 1.15, -22.7], 50)],
  // 11 · crash zoom on Barnaby: "Impossible!" (lips), his tickets fly
  [K(959, [1.50, Y + 2.2, -23.2], face(M.barnabyStall, 1.4), 82), K(967, [1.30, Y + 1.6, -25.9], face(M.barnabyStall, 1.45), 52), K(998, [1.25, Y + 1.6, -26.0], face(M.barnabyStall, 1.45), 50)],
  // 12 · "See? A lump of iron sinks, but a hollow iron hull …": Tobias presents his boat; the drawn diagram plays over it (Diagram.tsx)
  [K(998, [10.6, 2.5, -11.2], [6.2, 2.4, -20.5], 60), K(1255, [11.6, 3.3, -10.4], [6.6, 1.8, -19.5], 66)],
  // 13 · Tobias: "It's not the iron. It's the shape." (lips), his hands draw the curve of the hull
  [K(1255, [5.5, Y + 1.5, -25.0], face(M.tobiasPost, 1.45), 50), K(1300, [5.6, Y + 1.45, -24.85], face(M.tobiasPost, 1.35), 56), K(1346, [5.75, Y + 1.5, -24.7], face(M.tobiasPost, 1.4), 50)],
  // 14 · Barnaby at his boat, furious: "Luck! Pure luck! I'll show you a real ship." (lips) → he points at his ship
  [K(1346, [13.6, Y + 1.5, -25.0], face(M.barnabyQuay, 1.45), 46), K(1410, [13.5, Y + 1.55, -25.2], face(M.barnabyQuay, 1.45), 52),
   K(1450, [13.1, Y + 1.9, -25.6], [17.0, Y + 1.0, -20.6], 66)],
  // 15 · "He jumped | onto his old wooden boat, | and the deck | snapped.": side view of the leap → down to the old planks under his boots → the snap
  [K(1450, [12.6, 3.4, -14.2], [16.4, 2.3, -21.0], 60), K(1483, [12.9, 3.2, -14.0], [16.9, 1.9, -18.6], 58)],
  // 15b · "old wooden boat, | and the deck | snapped.": above his deck: proud on the old planks → the stomp → the snap, the lens pulls up as it goes down
  [K(1483, [16.6, 3.4, -14.6], [17.4, 2.0, -17.3], 54), K(1520, [16.7, 3.5, -14.5], [17.4, 1.9, -17.3], 56), K(1541, [16.75, 3.4, -14.55], [17.4, 1.6, -17.3], 56),
   K(1580, [16.2, 4.8, -11.6], [17.4, 0.3, -17.3], 60)],
  // 16 · "Help?": only his head and hat above the water (lips)
  [K(1580, [19.5, 0.65, -16.1], [17.4, 0.4, -17.3], 46), K(1601, [19.4, 0.7, -16.2], [17.4, 0.45, -17.3], 42)],
  // 17 · Old Finn on the quay, deadpan: "Wood floats, Barnaby. Everybody knows that." (lips); a plank floats by Barnaby's head
  [K(1601, [18.6, 1.0, -15.2], [16.2, 1.6, -20.6], 58), K(1634, [18.2, 1.0, -16.0], [15.8, 1.9, -21.2], 54), K(1694, [18.7, 1.3, -15.0], [15.6, 2.1, -21.4], 52)],
  // 18 · "Barnaby didn't.": wide: the iron boat floats proud, Barnaby's mast goes under
  [K(1694, [10.5, 5.5, -1.0], [14.5, 1.4, -20.0], 62), K(1725, [13.2, 2.8, -9.0], [18.0, -0.6, -18.4], 62), K(1775, [13.8, 2.5, -10.6], [17.8, -0.7, -18.0], 56, 3)],
];
/** declared whip pans (not cuts) */
export const SWEEPS: { f0: number; f1: number }[] = [];
export const CUTS = SHOTS.slice(1).map((k) => k[0].f);
export const shot = (F: number) => CUTS.filter((c) => F >= c).length;
const hsh = (i: number) => { const v = Math.sin(i * 91.7 + 13.1) * 43758.5; return v - Math.floor(v); };
export const shake = (F: number) => { let x = 0, y = 0, r = 0; for (const h of SHAKES) { const d = F - h; if (d < 0 || d > 14) continue; const a = Math.exp(-d / 3.5);
  x += 0.05 * a * Math.sin(d * 2.9 + hsh(h)); y += 0.06 * a * Math.cos(d * 3.3 + h); r += 0.9 * a * Math.sin(d * 1.1 + h * 0.7); } return { x, y, r }; };
export const punch = (F: number) => { let k = 0; for (const p of PUNCHES) { const d = F - p; if (d >= -2 && d < 12) k = Math.max(k, d < 1 ? (d + 2) / 3 : Math.exp(-(d - 1) / 4)); } return k; };
/** v5 (user: "zero energy"): the lens KICKS IN on every strong word of the voice (a short dolly toward the subject + a zoom punch), and is always handheld */
const KICKS = WORDS.filter((w) => w.t.replace(/[^a-z]/gi, "").length >= 4).map((w) => Math.round(w.s * FPS));
const kick = (F: number) => { let k = 0; for (const h of KICKS) { const d = F - h; if (d >= 0 && d < 14 && shot(h) === shot(F)) k = Math.max(k, d < 2 ? (d + 1) / 2 : Math.exp(-(d - 1) / 4)); } return k; };
export const cam = (F: number): Shot => { const s = along(SHOTS[shot(F)], F), k = shake(F), p = punch(F), q = kick(F);
  const dx = s.target[0] - s.pos[0], dy = s.target[1] - s.pos[1], dz = s.target[2] - s.pos[2], L = Math.hypot(dx, dy, dz) || 1, step = Math.min(0.55, 0.16 * L) * q / L;
  const hx = 0.025 * Math.sin(F * 0.23) + 0.015 * Math.sin(F * 0.61), hy = 0.02 * Math.sin(F * 0.19 + 1) + 0.012 * Math.sin(F * 0.53);
  return { pos: [s.pos[0] + k.x + hx + dx * step, s.pos[1] + k.y + hy + dy * step, s.pos[2] + dz * step], target: s.target, fov: s.fov * (1 - 0.14 * p - 0.06 * q), roll: s.roll + k.r + 0.6 * Math.sin(F * 0.17) };
};
/** the science diagram is on screen in these frames */
export const DIAGRAM = { f0: 1008, f1: 1252 };
