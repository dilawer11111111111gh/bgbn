// Iron20 · THE ACTING: every pose is a pure function of the frame. Positions in D in the characters' group (origin on the quay at x = z = 0).
// Every action: anticipation → strike → settle. Nobody freezes: breathing sway, head drift and blinks on everyone.
import { local, DIM, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { talk, blinkAt, faceChange, ramp, mix, mix3 } from "../../kit/character/motion";
import type { Style3 } from "../../kit/character/build";
import { TOBIAS, TOBIAS_PROUD, TOBIAS_WORRIED, TOBIAS_FOCUS, BARNABY, BARNABY_SMUG, FISHER, LOCAL_A, LOCAL_B, FACEPALM, CROWD } from "./cast";
import { MARKS, BEATS, ANVIL, IRON_BOAT, PLANK_DROP, SHOTS, CUTS, section, m2D, D_SCALE, QUAY_Y } from "./layout";

export const HAND_R = 0.08 * D_SCALE;
const D2 = (p: [number, number]): [number, number] => [m2D(p[0]), m2D(p[1])];
const towards = (p: [number, number], q: [number, number]) => Math.atan2(q[0] - p[0], q[1] - p[1]);
/** the camera of a section at its middle, in D (characters face it: a fixed point, so bodies don't spin with the moving camera) */
const SHOT_OF = [0, 1, 2, 4, 5];
const camShot = (i: number): [number, number] => { const k = SHOTS[i], c = k[Math.floor(k.length / 2)].pos; return [m2D(c[0]), m2D(c[2])]; };
const camMid = (s: number): [number, number] => { const k = SHOTS[SHOT_OF[s]], c = k[Math.floor(k.length / 2)].pos; return [m2D(c[0]), m2D(c[2])]; };
const dl = (turn: number, right: number, up: number, front: number): V3 => local([0, 0, 0], turn, right, up, front);

// ---------- a resting stance: weight on one leg, free foot on its toe (from the kit's example) ----------
type Stance = { at: [number, number]; turn: number; weight?: 1 | -1; open?: number; lean?: [number, number]; bend?: [number, number]; head?: Pose3["head"];
  handR: V3; handL: V3; handRAt?: V3; handLAt?: V3; elbowR?: V3; elbowL?: V3; face: Face; y?: number };
const FREE_TOE = 0.45, FREE_TOE_LIFT = DIM.foot * Math.sin(FREE_TOE);
export function stance(o: Stance): Pose3 {
  const g = o.turn, w = o.weight ?? 1, y = o.y ?? 0, c = local([o.at[0], 1.21 + y, o.at[1]], g, 0.1 * w, 0, 0), floor: V3 = [o.at[0], 0.034 + y, o.at[1]];
  const support = { p: local(floor, g, 0.3 * w, 0, 0), heading: g - 0.6 * w }, free = { p: local(floor, g, -(0.36 + (o.open ?? 0)) * w, FREE_TOE_LIFT, 0.22), heading: g + 0.55 * w, toe: FREE_TOE };
  const kneeA = dl(g, 0.9 * w, 0, 0.45), kneeB = dl(g, -0.25 * w, 0, 1);
  return { hips: c, turn: g, lean: o.lean, bend: o.bend, head: { ...(o.head ?? {}), turn: g + (o.head?.turn ?? 0) },   // head.turn is absolute in the kit: here it is relative to the body
    footR: w > 0 ? support : free, footL: w > 0 ? free : support, kneePoleR: w > 0 ? kneeA : kneeB, kneePoleL: w > 0 ? kneeB : kneeA,
    handR: o.handRAt ?? local(c, g, ...o.handR), handL: o.handLAt ?? local(c, g, ...o.handL), elbowPoleR: o.elbowR ?? dl(g, 1, -0.2, -0.3), elbowPoleL: o.elbowL ?? dl(g, -1, -0.2, -0.3), face: o.face };
}
/** life layer: slow breathing sway and head drift, seeded per character so nobody moves in sync */
const life = (f: number, seed: number) => ({ sway: 0.018 * Math.sin(f * 0.07 + seed), nod: 0.04 * Math.sin(f * 0.045 + seed * 2.1), tilt: 0.04 * Math.sin(f * 0.031 + seed * 1.3) });
const blinks = (seed: number) => Array.from({ length: 9 }, (_, i) => Math.round(20 + i * 67 + 23 * Math.sin(seed * 7.7 + i * 3.1)));
const withBlink = (fc: Face, f: number, seed: number): Face => ({ ...fc, blink: Math.max(fc.blink ?? 0, blinkAt(f, blinks(seed))) });

/** a hammer blow: rest → raise (anticipation, 7 f) → strike (3 f) → settle; returns 0 = raised, 1 = on the target, and whether it is mid-swing */
const blow = (f: number, hits: number[]) => { let best = { k: -1, d: 1e9 }; hits.forEach((h, i) => { const d = f - h; if (d > -10 && d < 12 && Math.abs(d) < Math.abs(best.d)) best = { k: i, d }; });
  if (best.k < 0) return { up: 0, down: 0 }; const d = best.d;
  return d < -3 ? { up: ramp(d, -10, -4), down: 0 } : d < 0 ? { up: 1, down: ramp(d, -3, 0) } : { up: 1 - ramp(d, 2, 11), down: 1 - ramp(d, 0, 9) }; };

// ---------- TOBIAS ----------
const T_PIER = D2(MARKS.tobiasPier), T_ANVIL = D2(MARKS.tobiasAnvil), T_HULL = D2(MARKS.tobiasHull);
/** the iron boat's rail top next to him (D, group space): the slap / knock / hammer target */
const RAIL_X = m2D(IRON_BOAT.at[0] - IRON_BOAT.beam / 2 + 0.22);
const railAt = (z: number): V3 => [RAIL_X, m2D(0.12), m2D(z)];
/** hand ball resting ON the anvil face: centre one hand radius (0.08 D) + 4 mm above the top */
export const ANVIL_TOP: V3 = [m2D(ANVIL.at[0] + 0.05), m2D(ANVIL.top + 0.004) + 0.08, m2D(ANVIL.at[1])];

export function tobiasPose(f: number): Pose3 {
  const s = section(f), L = life(f, 1);
  if (s === 0) {
    const turn = towards(T_PIER, camMid(0)) + 0.45;
    // slap the rail (f10), present the boat with both arms (32-44), knock twice (60, 73), then look down at the waterline, worried (92)
    const slap = blow(f, [BEATS.slap]), knock = blow(f, [BEATS.knock1, BEATS.knock2]);
    const pres = ramp(f, BEATS.present[0] - 6, BEATS.present[0] + 4) * (1 - ramp(f, BEATS.present[1] + 6, BEATS.knock1 - 10));
    const rail = railAt(MARKS.tobiasPier[1] - 0.15), rest: V3 = [0.55, 0.38, 0.12];
    const up = local([T_PIER[0], 1.21, T_PIER[1]], turn, 0.75, 1.15, 0.5);
    let hR = local([T_PIER[0], 1.21, T_PIER[1]], turn, ...rest);
    hR = mix3(hR, mix3(up, rail, slap.down), Math.max(slap.up, knock.up)); if (knock.up > 0) hR = mix3(mix3(hR, up, 0), mix3(up, rail, knock.down), knock.up);
    hR = mix3(hR, local([T_PIER[0], 1.21, T_PIER[1]], turn, 1.0, 1.25, 0.35), pres);
    const hL = local([T_PIER[0], 1.21, T_PIER[1]], turn, ...mix3([-0.55, 0.36, 0.12], [-1.0, 1.25, 0.35], pres));
    const worry = ramp(f, BEATS.worry - 4, BEATS.worry + 6);
    let face = faceChange(TOBIAS.face, TOBIAS_PROUD, ramp(f, 4, 12)); face = faceChange(face, TOBIAS_WORRIED, worry);
    return stance({ at: T_PIER, turn, weight: 1, open: 0.12 + 0.1 * pres, lean: [0.06 * slap.down + 0.05 * knock.down, -0.03 + 0.05 * pres], head: { turn: mix(0.25, 0.55, worry), tilt: L.tilt - 0.2 * worry + 0.05 * pres, dy: -0.04 * worry },
      handR: rest, handL: [-0.55, 0.36, 0.12], handRAt: hR, handLAt: hL, face: withBlink(face, f, 1) });
  }
  if (s === 2) {
    // at the anvil: hammer blows on the words, tongue-out focus
    const turn = towards(T_ANVIL, [m2D(ANVIL.at[0]), m2D(ANVIL.at[1])]) * 0.5 + towards(T_ANVIL, camMid(2)) * 0.5;
    const b = blow(f, BEATS.hits), c: V3 = [T_ANVIL[0], 1.21, T_ANVIL[1]], up = local(c, turn, 0.55, 1.45, 0.35);
    const hR = mix3(local(c, turn, 0.6, 0.55, 0.3), mix3(up, ANVIL_TOP, b.down), b.up);
    const hL = mix3(local(c, turn, -0.45, 0.45, 0.45), [ANVIL_TOP[0] - 0.35, ANVIL_TOP[1], ANVIL_TOP[2] - 0.1], 0.8);   // tongs hand holds the work on the anvil
    return stance({ at: T_ANVIL, turn, weight: -1, open: 0.2, lean: [0, -0.06 - 0.05 * b.down], bend: [0, -0.04], head: { turn: 0.2, tilt: -0.12 + 0.06 * b.down + L.tilt, dy: -0.03 * b.down },
      handR: [0.5, 0.4, 0.2], handL: [-0.5, 0.4, 0.2], handRAt: hR, handLAt: hL, face: withBlink(faceChange(TOBIAS.face, TOBIAS_FOCUS, ramp(f, CUTS[1], CUTS[1] + 6)), f, 1) });
  }
  // s === 3 (and 1/4 he is off camera at the boat): hammering plates on the hull
  const turn = towards(T_HULL, [RAIL_X, m2D(MARKS.tobiasHull[1])]) * 0.6 + towards(T_HULL, camMid(3)) * 0.4;
  const b = blow(f, BEATS.hullHits), c: V3 = [T_HULL[0], 1.21, T_HULL[1]], up = local(c, turn, 0.6, 1.4, 0.4), tgt = railAt(MARKS.tobiasHull[1] + 0.1);
  const hR = mix3(local(c, turn, 0.6, 0.5, 0.3), mix3(up, tgt, b.down), b.up), hL = mix3(local(c, turn, -0.5, 0.35, 0.3), [tgt[0] - 0.05, tgt[1] + 0.05, tgt[2] - 0.45], 0.85);
  const fc = faceChange(TOBIAS.face, TOBIAS_FOCUS, 1);
  return stance({ at: T_HULL, turn, weight: 1, open: 0.25, lean: [0.08 + 0.05 * b.down, 0], bend: [0.04, 0], head: { turn: 0.3, tilt: -0.1 + L.tilt, dy: -0.03 * b.down },
    handR: [0.5, 0.4, 0.2], handL: [-0.5, 0.4, 0.2], handRAt: hR, handLAt: hL, face: withBlink(fc, f, 1) });
}
/** Tobias's hammer: the grip is his right hand; the head points away from the shoulder along the swing (group space, D) */
export function tobiasHammer(f: number): { grip: V3; dir: V3 } | null {
  const s = section(f); if (s === 1 || s === 4) return null; if (s === 0 && f < 50) return null;
  const p = tobiasPose(f), sh = local(p.hips, p.turn, 0.42, 1.0, 0), h = p.handR, d: V3 = [h[0] - sh[0], h[1] - sh[1], h[2] - sh[2]], l = Math.hypot(...d) || 1;
  return { grip: h, dir: [d[0] / l, d[1] / l, d[2] / l] };
}

// ---------- the locals in the wide harbour shot: the fisherman drops a plank; two locals nod, smug ----------
const FISH = D2(MARKS.fisher), LA = D2(MARKS.localA), LB = D2(MARKS.localB);
export function fisherPose(f: number): Pose3 {
  const turn = towards(FISH, D2(PLANK_DROP.at)) * 0.55 + towards(FISH, camMid(1)) * 0.45, L = life(f, 2);
  const hold = 1 - ramp(f, BEATS.plankDrop, BEATS.plankDrop + 4), c: V3 = [FISH[0], 1.21, FISH[1]];
  const pk: V3 = [m2D(PLANK_DROP.at[0] + 0.4), m2D(0.9), m2D(PLANK_DROP.at[1])];
  const hR = mix3(local(c, turn, 0.5, 0.35, 0.15), [pk[0] + 0.5, pk[1], pk[2] + 0.25], hold), hL = mix3(local(c, turn, -0.5, 0.35, 0.15), [pk[0] + 0.5, pk[1], pk[2] - 0.25], hold);
  const smug = ramp(f, BEATS.plankHit + 4, BEATS.plankHit + 12);
  const face = faceChange(FISHER.face, { eyes: "arc", mouth: "smirk", brows: { ang: -0.15, height: 0.04 }, eyesY: 0.02 }, smug);
  return stance({ at: FISH, turn, weight: 1, lean: [-0.05 * hold, 0], head: { turn: mix(-0.3, 0.2, smug), tilt: L.tilt - 0.15 * (1 - smug) }, handR: [0.5, 0.35, 0.15], handL: [-0.5, 0.35, 0.15],
    handRAt: hR, handLAt: hL, face: withBlink(face, f, 2) });
}
const nodder = (at: [number, number], seed: number, base: Face, w: 1 | -1) => (f: number): Pose3 => {
  const turn = towards(at, camMid(1)) + 0.2 * w, L = life(f, seed), q = ramp(f, BEATS.nod - 10, BEATS.nod - 2), nod = Math.sin(Math.PI * 2 * ramp(f, BEATS.nod, BEATS.nod + 26)) * (1 - ramp(f, BEATS.nod + 20, BEATS.nod + 30));
  const face = faceChange(base, { eyes: "line", mouth: "smirk", mouthTilt: 0.15 * w, brows: { ang: -0.2, height: 0.05 }, eyesY: 0.02 }, q);
  // arms: crossed over the chest after the turn (smug); before, loose
  const c: V3 = [at[0], 1.21, at[1]], cross = ramp(f, BEATS.nod - 14, BEATS.nod - 4);
  return stance({ at, turn, weight: w, open: 0.08, lean: [0, -0.04 * cross], head: { turn: 0.15 * w + L.nod * 0.5, tilt: L.tilt + 0.1 * nod, dy: -0.05 * nod },
    handR: [0.5, 0.36, 0.12], handL: [-0.5, 0.36, 0.12], handRAt: mix3(local(c, turn, 0.52, 0.36 + L.sway, 0.12), local(c, turn, -0.28, 0.82, 0.42), cross), handLAt: mix3(local(c, turn, -0.52, 0.36 - L.sway, 0.12), local(c, turn, 0.28, 0.76, 0.46), cross),
    elbowR: dl(turn, 1, -0.3, 0.3), elbowL: dl(turn, -1, -0.3, 0.3), face: withBlink(face, f, seed) });
};
export const localAPose = nodder(LA, 3, LOCAL_A.face, 1), localBPose = nodder(LB, 4, LOCAL_B.face, -1);

// ---------- the facepalm when the ferry rots ----------
const FP = D2(MARKS.facepalm);
export function facepalmPose(f: number): Pose3 {
  const turn = towards(FP, camShot(3)) - 0.3, L = life(f, 5), k = ramp(f, BEATS.ferryRot + 2, BEATS.ferryRot + 9), c: V3 = [FP[0], 1.21, FP[1]];
  const face = faceChange(FACEPALM.face, { eyes: "line", mouth: "wavy", brows: { ang: 0.3, height: 0.06 }, eyesY: 0.03 }, k);
  return stance({ at: FP, turn, weight: -1, lean: [0, -0.06 * k], head: { turn: -0.2, tilt: -0.18 * k + L.tilt, dy: -0.06 * k }, handR: [0.5, 0.36, 0.12], handL: [-0.5, 0.36, 0.12],
    handRAt: mix3(local(c, turn, 0.52, 0.36 + L.sway, 0.12), local(c, turn, 0.12, 1.86, 0.5), k), face: withBlink(face, f, 5) });
}

// ---------- the crowd on the pier: all watching the iron boat; they lean in on "sink" ----------
export const crowdPose = (i: number) => (f: number): Pose3 => {
  const at = D2(MARKS.crowd[i]), boat = [m2D(IRON_BOAT.at[0]), m2D(IRON_BOAT.at[1])] as [number, number], L = life(f, 10 + i);
  const turn = towards(at, boat) * 0.75 + towards(at, camMid(3)) * 0.25, lean = ramp(f, BEATS.lean - 6, BEATS.lean + 4);
  const c: V3 = [at[0], 1.21, at[1]], pts = i % 3 === 0 ? ramp(f, 500 + i * 3, 512 + i * 3) * (1 - lean) : 0;
  const face = faceChange(CROWD[i].face, { eyes: "O", mouth: "o", brows: { ang: 0.2, height: 0.06 }, eyesY: 0.02 }, lean);
  return stance({ at, turn, weight: i % 2 ? 1 : -1, open: 0.05 * (i % 3), lean: [0, 0.1 * lean], head: { turn: 0.2 * Math.sin(i * 2.3) + L.nod * 0.6, tilt: L.tilt, dy: 0 },
    handR: [0.5, 0.36, 0.12], handL: [-0.5, 0.36, 0.12], handRAt: mix3(local(c, turn, 0.52, 0.36 + L.sway, 0.12), local(c, turn, 0.75, 1.3, 0.7), pts),
    face: withBlink(face, f, 10 + i) });
};

// ---------- BARNABY on his deck (boat-local D): arms crossed, chin up on "king" ----------
const BN: [number, number] = [m2D(MARKS.barnaby[0]), m2D(MARKS.barnaby[1])];
/** the camera in Barnaby's boat-local frame: his boat is turned by π, so the world camera (x, z) relative to the boat maps to (−dx, −dz) */
export function barnabyPose(f: number): Pose3 {
  const k = SHOTS[5][1].pos, b = [13.5, -18.3], camL: [number, number] = [m2D(-(k[0] - b[0])), m2D(-(k[2] - b[1]))];
  const turn = towards(BN, camL) + 0.25, L = life(f, 7), chin = ramp(f, BEATS.barnabyKing - 8, BEATS.barnabyKing + 2), c: V3 = [BN[0], 1.21, BN[1]];
  const face = faceChange(BARNABY.face, BARNABY_SMUG, ramp(f, 560, 568));
  const talkS = talk(f, []); void talkS;
  return stance({ at: BN, turn, weight: 1, open: 0.15, lean: [0, -0.06 - 0.05 * chin], head: { turn: 0.15 + L.nod * 0.5, tilt: 0.12 * chin + L.tilt * 0.5, dy: 0.02 * chin },
    handR: [0.5, 0.36, 0.12], handL: [-0.5, 0.36, 0.12], handRAt: local(c, turn, -0.3, 0.86 + L.sway, 0.44), handLAt: local(c, turn, 0.3, 0.8 - L.sway, 0.48),
    elbowR: dl(turn, 1, -0.3, 0.3), elbowL: dl(turn, -1, -0.3, 0.3), face: withBlink(face, f, 7) });
}

/** who is built in each frame (only those the section can see), on which group */
type Entry = { id: string; style: Style3; pose: (f: number) => Pose3; on: "quay" | "barnaby"; visible: (f: number) => boolean };
const inS = (...ss: number[]) => (f: number) => ss.includes(section(f));
export const POSES: Entry[] = [
  { id: "tobias", style: TOBIAS.style, pose: tobiasPose, on: "quay", visible: inS(0, 2, 3) },
  { id: "fisher", style: FISHER.style, pose: fisherPose, on: "quay", visible: inS(1) },
  { id: "localA", style: LOCAL_A.style, pose: localAPose, on: "quay", visible: inS(1) },
  { id: "localB", style: LOCAL_B.style, pose: localBPose, on: "quay", visible: inS(1) },
  { id: "facepalm", style: FACEPALM.style, pose: facepalmPose, on: "quay", visible: inS(2) },
  ...CROWD.map((c, i) => ({ id: c.id, style: c.style, pose: crowdPose(i), on: "quay" as const, visible: inS(3) })),
  { id: "barnaby", style: BARNABY.style, pose: barnabyPose, on: "barnaby", visible: inS(4) },
];
export { QUAY_Y };
