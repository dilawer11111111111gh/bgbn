// Iron20 · THE ACTING (v2, user notes: energy, big expressions, and everybody in frame REACTS when someone acts).
// Every pose is a pure function of the frame. Positions in D in the characters' group (origin on the quay at x = z = 0).
// An actor = a mark + timelines: faces, gestures (hands with overshoot), laughs (body bounce), jumps (crouch → air → squash), flinches.
import { local, DIM, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { blinkAt, faceChange, ramp, mix, mix3, stepWalk, talk, type StepPlan, type Word } from "../../kit/character/motion";
import { WORDS } from "./words";
import type { Style3 } from "../../kit/character/build";
import { NARRATOR, TOBIAS, BARNABY, FISHER, LOCAL_A, LOCAL_B, FACEPALM, CROWD } from "./cast";
import { MARKS, BEATS, ANVIL, IRON_BOAT, PLANK_DROP, SHOTS, BARNABY_BOAT, NARRATOR_TALKS, FPS, shot, section, m2D, D_SCALE, QUAY_Y } from "./layout";

export const HAND_R = 0.08 * D_SCALE;
const D2 = (p: [number, number]): [number, number] => [m2D(p[0]), m2D(p[1])];
const towards = (p: [number, number], q: [number, number]) => Math.atan2(q[0] - p[0], q[1] - p[1]);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** the camera of shot i at its middle (D, quay group) */
const camOf = (i: number): [number, number] => { const k = SHOTS[i], c = k[Math.floor(k.length / 2)].pos; return [m2D(c[0]), m2D(c[2])]; };
const dl = (turn: number, right: number, up: number, front: number): V3 => local([0, 0, 0], turn, right, up, front);

// ---------- faces (big, readable, 2D) ----------
export const F = {
  calm: { eyes: "moon", lid: 0.5, mouth: "smile", eyesY: 0.03 } as Face,
  curious: { eyes: "O", mouth: "line", brows: { ang: 0.15, height: 0.05 }, eyesY: 0.02 } as Face,
  grin: { eyes: "arc", mouth: "teeth", mouthScale: 1.25, brows: { ang: 0.18, height: 0.06 }, eyesY: 0.03 } as Face,
  proud: { eyes: "arc", mouth: "laugh", mouthOpen: 0.7, mouthScale: 1.2, brows: { ang: 0.2, height: 0.07 }, eyesY: 0.03 } as Face,
  shock: { eyes: "O", mouth: "o", mouthScale: 1.5, mouthOpen: 1, brows: { ang: 0.38, height: 0.12 }, eyesY: 0.0 } as Face,
  worried: { eyes: "O", mouth: "wavy", mouthScale: 0.9, brows: { ang: 0.34, height: 0.09 }, eyesY: 0.02 } as Face,
  laugh: { eyes: "arc", mouth: "laugh", mouthOpen: 1, mouthScale: 1.35, brows: { ang: 0.25, height: 0.08 }, eyesY: 0.04 } as Face,
  smug: { eyes: "line", mouth: "smirk", mouthTilt: -0.2, mouthScale: 1.1, brows: { ang: -0.28, height: 0.04 }, eyesY: 0.03 } as Face,
  fierce: { eyes: "moon", lid: 0.28, mouth: "teeth", mouthScale: 1.15, brows: { ang: -0.4, height: -0.03 }, eyesY: 0.03 } as Face,
  wince: { eyes: "chevron", mouth: "teeth", mouthScale: 0.9, brows: { ang: 0.3, height: 0.02 }, eyesY: 0.03 } as Face,
  dismay: { eyes: "line", mouth: "wavy", mouthScale: 1.1, brows: { ang: 0.35, height: 0.06 }, eyesY: 0.04 } as Face,
};

// ---------- gestures: hand targets in the body's own frame (right, up, front), D from the hips ----------
type Gest = "thumbBack" | "present" | "rest" | "up" | "pointR" | "head" | "palm" | "belly" | "cross" | "gasp" | "shrug" | "fists" | "hips" | "thumbs" | "rub" | "back" | "swingL" | "swingR";
const G: Record<Gest, { R: V3; L: V3 }> = {
  rest: { R: [0.55, 0.38, 0.12], L: [-0.55, 0.36, 0.12] },
  thumbBack: { R: [0.75, 1.55, -0.35], L: [-0.5, 0.45, 0.2] },   // thumb over the shoulder at what is behind him
  present: { R: [1.05, 1.15, 0.55], L: [-1.05, 1.15, 0.55] },    // both palms open to the side: "look at this"
  up: { R: [1.05, 1.55, 0.3], L: [-1.05, 1.55, 0.3] },          // arms thrown up and out
  pointR: { R: [0.95, 1.15, 0.85], L: [-0.5, 0.4, 0.15] },      // points ahead-right (at the camera side)
  head: { R: [0.42, 1.98, 0.28], L: [-0.42, 1.98, 0.28] },      // hands on the head
  palm: { R: [0.1, 1.84, 0.52], L: [-0.55, 0.4, 0.15] },        // facepalm
  belly: { R: [0.32, 0.6, 0.5], L: [-0.32, 0.58, 0.5] },        // holding the belly, laughing
  cross: { R: [-0.28, 0.84, 0.44], L: [0.28, 0.78, 0.48] },
  gasp: { R: [0.12, 1.62, 0.58], L: [-0.14, 1.58, 0.55] },      // both hands at the mouth
  shrug: { R: [0.85, 0.95, 0.35], L: [-0.85, 0.95, 0.35] },
  fists: { R: [0.55, 1.85, 0.3], L: [-0.6, 0.6, 0.3] },        // one fist up (cheer)
  hips: { R: [0.62, 0.58, -0.05], L: [-0.62, 0.58, -0.05] },    // hands on the hips (king pose)
  thumbs: { R: [0.62, 1.1, 0.7], L: [-0.62, 1.1, 0.7] },
  rub: { R: [0.08, 0.95, 0.55], L: [-0.08, 0.92, 0.55] },       // rubbing hands, can't wait
  back: { R: [0.4, 1.95, -0.25], L: [-0.4, 1.9, -0.25] },       // wind-up behind the head (throw)
  swingL: { R: [0.75, 0.45, 0.2], L: [-0.4, 0.5, 0.4] },        // arm swing while marching
  swingR: { R: [0.4, 0.5, 0.4], L: [-0.75, 0.45, 0.2] },
};
/** overshoot easing (back-out): arrives fast, passes the mark and settles */
const backOut = (t: number) => { const c = 1.9, u = Math.min(1, Math.max(0, t)) - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
type Act = { id: string; at: [number, number]; seed: number; weight?: 1 | -1; turnOff?: number;
  /** the head looks at this point (D) when given; else to the camera */ look?: (f: number) => [number, number] | null;
  faces: [number, Face][]; gests: [number, Gest][]; laughs?: [number, number][]; jumps?: [number, number][]; flinch?: number[]; leans?: [number, number, number][];
  /** lips follow the voice in these spans */ talks?: [number, number][]; /** a big nod (head down and up, 8 f) at these frames */ nods?: number[] };

/** the voice as frames (for the lips) */
const VOICE: Word[] = WORDS.map((w) => ({ t: w.t, f0: Math.round(w.s * FPS), f1: Math.round(w.e * FPS) }));
const keyAt = <T,>(keys: [number, T][], f: number) => { let i = 0; while (i < keys.length - 1 && f >= keys[i + 1][0]) i++; return i; };
const faceAt = (a: Act, f: number): Face => { const i = keyAt(a.faces, f), [k, cur] = a.faces[i], prev = a.faces[Math.max(0, i - 1)][1]; return i === 0 ? cur : faceChange(prev, cur, ramp(f, k, k + 6)); };
const gestAt = (a: Act, f: number) => { const i = keyAt(a.gests, f), [k, cur] = a.gests[i], prev = a.gests[Math.max(0, i - 1)][1], t = i === 0 ? 1 : backOut((f - k) / 7);
  return { R: mix3(G[prev].R, G[cur].R, t), L: mix3(G[prev].L, G[cur].L, t), name: cur }; };
const blinks = (seed: number) => Array.from({ length: 9 }, (_, i) => Math.round(18 + i * 61 + 23 * Math.sin(seed * 7.7 + i * 3.1)));
const inSpan = (sp: [number, number][] | undefined, f: number) => (sp ?? []).find(([a, b]) => f >= a && f < b);

/** one frame of an actor: stance + gesture + laugh bounce + jump arc + flinch, the head looking where it should */
export function actorPose(a: Act, f: number, o: { handR?: V3; handL?: V3; turn?: number; at?: [number, number]; walk?: ReturnType<typeof stepWalk>; heading?: number } = {}): Pose3 {
  const at = o.at ?? a.at, w = a.weight ?? 1, sh = shot(f);
  const turn = o.turn ?? towards(at, camOf(sh)) + (a.turnOff ?? 0);
  const sw = Math.sin(f * 0.11 + a.seed), sw2 = Math.sin(f * 0.07 + a.seed * 2.3);   // never frozen: breathing and drift
  // jump: crouch (5 f) → air (parabola, 0.65 D) → squash (5 f)
  let lift = 0, squash = 0; const J = inSpan(a.jumps, f);
  if (J) { const [j0, j1] = J, u = (f - j0) / (j1 - j0); lift = 0.65 * 4 * u * (1 - u); }
  for (const [j0, j1] of a.jumps ?? []) { if (f >= j0 - 5 && f < j0) squash = Math.max(squash, 0.18 * Math.sin(Math.PI * (f - j0 + 5) / 5)); if (f >= j1 && f < j1 + 6) squash = Math.max(squash, 0.2 * Math.sin(Math.PI * (f - j1) / 6)); }
  // laugh: the whole body bounces, head thrown back, lean back
  const Lg = inSpan(a.laughs, f), lk = Lg ? ramp(f, Lg[0], Lg[0] + 4) * (1 - ramp(f, Lg[1] - 5, Lg[1])) : 0, bounce = lk * 0.09 * Math.abs(Math.sin(f * 0.75 + a.seed));
  // flinch: a hit near them → snap back, shoulders up, eyes shut
  let fl = 0; for (const h of a.flinch ?? []) { const d = f - h; if (d >= 1 && d < 16) fl = Math.max(fl, Math.exp(-(d - 1) / 4)); }
  // lean spans: [f0, f1, amount] → lean forward (+) or back (−)
  let leanF = 0; for (const [l0, l1, amt] of a.leans ?? []) leanF += amt * ramp(f, l0, l0 + 6) * (1 - ramp(f, l1, l1 + 6));
  const g = gestAt(a, f), wob = (k: number): V3 => [0.03 * Math.sin(f * 0.21 + k + a.seed), 0.04 * Math.sin(f * 0.17 + k * 2 + a.seed), 0];
  const flUp: V3 = [0, 0.35 * fl, -0.1 * fl];
  const hips: V3 = o.walk ? o.walk.hips : [0, 0, 0];
  const c: V3 = o.walk ? [hips[0], hips[1] + lift - squash + bounce, hips[2]] : [at[0], 1.21 + lift - squash + bounce, at[1]];
  const H = (v: V3, k: number): V3 => local(c, turn, v[0] + wob(k)[0] + flUp[0] * (k ? -1 : 1), v[1] + wob(k)[1] + flUp[1], v[2] + flUp[2]);
  // head: towards its look point, limited to ±0.7 rad from the body; laughing throws it back; flinch pulls it in
  const lp = a.look?.(f); const hTurn = lp ? Math.max(-0.7, Math.min(0.7, wrap(towards(at, lp) - turn))) : 0.12 * sw2;
  let face = faceAt(a, f);
  if (lk > 0.3) face = { ...F.laugh, mouthOpen: 0.55 + 0.45 * Math.abs(Math.sin(f * 0.75 + a.seed)) };
  if (fl > 0.35) face = { ...face, blink: 1, mouth: face.mouth === "laugh" ? "laugh" : "teeth" };
  // TALKING: one mouth shape per syllable from the word times (the user's voice); the head accents every word
  let accent = 0;
  if (inSpan(a.talks, f)) { const T = talk(f, VOICE); if (T.talking) face = { ...face, mouth: "talk", talk: T.mouth };
    const w = VOICE.find((v) => f >= v.f0 && f < v.f1); if (w) accent = Math.exp(-(f - w.f0) / 4) * (w.t.length > 4 ? 1 : 0.5); }
  let nod = 0; for (const n of a.nods ?? []) { const d = f - n; if (d >= 0 && d < 10) nod = Math.max(nod, Math.sin(Math.PI * d / 10)); }
  face = { ...face, blink: Math.max(face.blink ?? 0, blinkAt(f, blinks(a.seed))) };
  const head = { turn: hTurn + 0.08 * accent * Math.sin(f * 0.9 + a.seed), tilt: 0.05 * sw + 0.22 * lk * (0.6 + 0.4 * Math.sin(f * 0.75)) - 0.1 * fl - 0.07 * accent - 0.32 * nod, dy: -0.06 * fl - 0.04 * squash - 0.05 * nod };
  const lean: [number, number] = [0.02 * sw2, -0.14 * lk - 0.12 * fl + 0.13 * leanF];
  if (o.walk) {
    const W = o.walk, up = lift; return { hips: c, turn, lean: [0, 0.05 * W.env + lean[1]], head: { ...head, turn: turn + head.turn },
      footR: { ...W.footR, p: [W.footR.p[0], W.footR.p[1] + up, W.footR.p[2]] }, footL: { ...W.footL, p: [W.footL.p[0], W.footL.p[1] + up, W.footL.p[2]] },
      handR: o.handR ?? H(g.R, 0), handL: o.handL ?? H(g.L, 1), elbowPoleR: dl(turn, 1, -0.3, -0.4), elbowPoleL: dl(turn, -1, -0.3, -0.4), kneePoleR: dl(turn, 0.2, 0, 1), kneePoleL: dl(turn, -0.2, 0, 1), face };
  }
  const p = stance({ at, turn, weight: w, open: 0.12 + 0.1 * Math.abs(sw2), lean, head, y: lift, handR: [0, 0, 0], handL: [0, 0, 0], handRAt: o.handR ?? H(g.R, 0), handLAt: o.handL ?? H(g.L, 1),
    elbowR: g.name === "hips" ? dl(turn, 1, 0, -0.6) : undefined, elbowL: g.name === "hips" ? dl(turn, -1, 0, -0.6) : undefined, face });
  p.hips = [p.hips[0], p.hips[1] - squash + bounce, p.hips[2]];
  return p;
}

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

/** a hammer blow: wind-up behind the head (8 f) → strike (3 f) → bounce back; up = how far wound up, down = how close to the target */
const blow = (f: number, hits: number[]) => { let best = { k: -1, d: 1e9 }; hits.forEach((h, i) => { const d = f - h; if (d > -11 && d < 11 && Math.abs(d) < Math.abs(best.d)) best = { k: i, d }; });
  if (best.k < 0) return { up: 0, down: 0 }; const d = best.d;
  return d < -3 ? { up: ramp(d, -11, -4), down: 0 } : d < 0 ? { up: 1, down: ramp(d, -3, 0) } : { up: 1 - ramp(d, 3, 10), down: 1 - ramp(d, 1, 8) }; };

// ---------- TOBIAS ----------
const T_PIER = D2(MARKS.tobiasPier), T_ANVIL = D2(MARKS.tobiasAnvil), T_HULL = D2(MARKS.tobiasHull);
const RAIL_X = m2D(IRON_BOAT.at[0] - IRON_BOAT.beam / 2 + 0.22);
const railAt = (z: number): V3 => [RAIL_X, m2D(0.12), m2D(z)];
/** hand ball resting ON the anvil face: centre one hand radius (0.08 D) + 4 mm above the top */
export const ANVIL_TOP: V3 = [m2D(ANVIL.at[0] + 0.05), m2D(ANVIL.top + 0.004) + 0.08, m2D(ANVIL.at[1])];
const BOAT_D: [number, number] = [m2D(IRON_BOAT.at[0]), m2D(IRON_BOAT.at[1])];
const TOB_PIER: Act = { id: "tobias", at: T_PIER, seed: 1, turnOff: 0.35, look: (f) => (f < 30 || (f >= 60 && f < 92) ? BOAT_D : null),
  faces: [[0, F.grin], [12, F.proud], [32, F.grin], [60, F.fierce], [80, F.grin], [92, F.shock], [100, F.worried]],
  gests: [[0, "rest"], [32, "up"], [58, "rest"], [92, "gasp"], [104, "head"]], jumps: [[34, 47]], leans: [[92, 117, 0.5]] };
const TOB_ANVIL: Act = { id: "tobias", at: T_ANVIL, seed: 1, weight: -1, turnOff: -0.3,
  faces: [[0, F.fierce], [286, F.grin], [292, F.fierce], [299, F.grin], [305, F.fierce], [314, F.grin], [321, F.smug], [328, F.fierce], [333, F.proud]], gests: [[0, "rest"], [336, "fists"]] };
const TOB_HULL: Act = { id: "tobias", at: T_HULL, seed: 1, turnOff: 0.3, look: (f) => (f < 8 || (f >= 26 && f < 60) || f >= 468 ? null : [RAIL_X, m2D(MARKS.tobiasHull[1])]),
  faces: [[0, F.grin], [8, F.fierce], [17, F.grin], [30, F.proud], [400, F.fierce], [413, F.grin], [420, F.fierce], [437, F.grin], [442, F.fierce], [468, F.proud]], gests: [[0, "rest"], [30, "up"], [400, "rest"]], jumps: [[34, 46], [474, 486]] };

export function tobiasPose(f: number): Pose3 {
  const s = section(f);
  if (s === 0) {
    const p0 = actorPose(TOB_PIER, f), turn = p0.turn, c = p0.hips;
    // the slap (f10) and two knocks (60, 73) with the right hand on the rail; wound up above the shoulder before each
    const b = blow(f, [BEATS.slap, BEATS.knock1, BEATS.knock2]);
    if (b.up > 0) { const up = local(c, turn, 0.6, 1.5, 0.2), rail = railAt(MARKS.tobiasPier[1] - 0.15 + (f > 55 ? 0.3 : 0));
      p0.handR = mix3(p0.handR, mix3(up, rail, b.down), b.up); p0.lean = [(p0.lean?.[0] ?? 0) + 0.1 * b.down, p0.lean?.[1] ?? 0]; }
    return p0;
  }
  if (s === 2) {
    const flick = f >= 336 ? 0 : 1, p0 = actorPose(TOB_ANVIL, f), turn = p0.turn, c = p0.hips;
    let b = blow(f, BEATS.hits); const up = local(c, turn, 0.35, 2.15, -0.2);
    if (f > 310 && f < 328) b = { up: 1, down: f < 318 ? 1 - ramp(f - 310, 1, 8) : 0 };   // "only knew …": the hammer held high, a grin at the lens, then the last blow on "iron"   // the hammer goes right over and behind his head
    if (flick) { p0.handR = mix3(local(c, turn, 0.55, 0.6, 0.35), mix3(up, ANVIL_TOP, b.down), b.up);
      p0.handL = mix3(local(c, turn, -0.45, 0.45, 0.45), [ANVIL_TOP[0] - 0.35, ANVIL_TOP[1], ANVIL_TOP[2] - 0.1], 0.85);
      p0.lean = [0, -0.1 * b.up * (1 - b.down) + 0.16 * b.down]; p0.hips = [c[0], c[1] - 0.08 * b.down, c[2]]; }
    return p0;
  }
  const p0 = actorPose(TOB_HULL, f), turn = p0.turn, c = p0.hips;
  const b = blow(f, BEATS.hullHits), up = local(c, turn, 0.4, 2.1, -0.2), tgt = railAt(MARKS.tobiasHull[1] + 0.1);
  if (f < 470 && !(f >= 26 && f < 60)) { p0.handR = mix3(local(c, turn, 0.6, 0.5, 0.3), mix3(up, tgt, b.down), b.up); p0.handL = mix3(local(c, turn, -0.5, 0.35, 0.3), [tgt[0] - 0.05, tgt[1] + 0.05, tgt[2] - 0.45], 0.85);
    p0.lean = [0.1 + 0.12 * b.down, -0.08 * b.up * (1 - b.down)]; p0.hips = [c[0], c[1] - 0.08 * b.down, c[2]]; }
  else if (f >= 26 && f < 60) { const k = ramp(f, 26, 32); p0.handR = mix3(p0.handR, local(c, turn, 0.75, 2.05, 0.25), k); }   // "out of iron": hammer up, arms out
  else { const k = ramp(f, 470, 476); p0.handR = mix3(p0.handR, local(c, turn, 0.6, 2.0, 0.2), k); }   // hammer raised in triumph
  return p0;
}
/** Tobias's hammer: grip in his right hand, head along the forearm direction away from the shoulder */
export function tobiasHammer(f: number): { grip: V3; dir: V3 } | null {
  const s = section(f); if (s !== 2 && s !== 4) return null;
  const p = tobiasPose(f), sh = local(p.hips, p.turn, 0.42, 1.0, 0), h = p.handR, d: V3 = [h[0] - sh[0], h[1] - sh[1], h[2] - sh[2]], l = Math.hypot(...d) || 1;
  return { grip: h, dir: [d[0] / l, d[1] / l, d[2] / l] };
}

// ---------- OLD FINN, the storyteller: he SAYS the lines to the lens (lips on the voice), points at what he talks about ----------
const NARR1: Act = { id: "narrator", at: D2(MARKS.narrator), seed: 9, talks: NARRATOR_TALKS,
  faces: [[0, F.calm], [12, F.grin], [36, { ...F.shock, mouth: "line" }], [44, F.grin], [113, F.calm], [119, F.grin], [134, F.proud]],
  gests: [[0, "rest"], [14, "thumbBack"], [34, "shrug"], [46, "rest"], [116, "present"], [140, "rest"]], nods: [21, 119] };
// ---------- the bystanders: EVERYONE in frame reacts 2-6 f after the action ----------
const TP = T_PIER;
const PIER_A: Act = { id: "pierA", at: D2(MARKS.pierA), seed: 11, look: () => TP,
  faces: [[0, F.curious], [13, F.shock], [38, F.shock], [62, F.wince], [80, F.curious], [95, F.laugh]],
  gests: [[0, "cross"], [13, "gasp"], [36, "shrug"], [62, "rest"], [95, "belly"]], laughs: [[96, 117]], flinch: [61, 74] };
const PIER_B: Act = { id: "pierB", at: D2(MARKS.pierB), seed: 12, weight: -1, look: () => TP,
  faces: [[0, F.smug], [14, F.shock], [40, F.dismay], [64, F.wince], [95, F.laugh]],
  gests: [[0, "rest"], [14, "head"], [40, "shrug"], [64, "rest"], [96, "pointR"]], laughs: [[98, 117]], flinch: [62, 75], jumps: [[16, 26]] };
const PLANK = D2(PLANK_DROP.at);
const FISH: Act = { id: "fisher", at: D2(MARKS.fisher), seed: 2, turnOff: -0.25, look: (f) => (f >= 222 && f < 238 ? PLANK : null),
  faces: [[0, F.grin], [222, F.proud], [236, F.laugh], [242, F.smug]], gests: [[0, "back"], [218, "up"], [228, "pointR"], [241, "cross"]], laughs: [[236, 241]], nods: [243, 253, 262] };
const LOC_A: Act = { id: "localA", at: D2(MARKS.localA), seed: 3, look: (f) => (f < 236 ? PLANK : null),
  faces: [[0, F.curious], [130, F.grin], [150, F.calm], [170, F.grin], [192, F.curious], [222, F.curious], [230, F.laugh], [242, F.smug], [262, { ...F.smug, eyes: "line" }]], gests: [[0, "rest"], [231, "pointR"], [242, "cross"]], laughs: [[230, 241]], nods: [245, 255, 264] };
const LOC_B: Act = { id: "localB", at: D2(MARKS.localB), seed: 4, weight: -1, look: (f) => (f < 236 ? PLANK : null),
  faces: [[0, F.calm], [138, F.grin], [158, F.calm], [180, F.smug], [205, F.curious], [223, F.curious], [231, F.laugh], [243, F.smug], [264, { ...F.smug, eyes: "line" }]], gests: [[0, "rest"], [231, "belly"], [243, "cross"]], laughs: [[231, 242]], nods: [244, 254, 263], leans: [[262, 276, -0.25]] };
const ANV = D2(MARKS.tobiasAnvil);
const APPR: Act = { id: "apprentice", at: D2(MARKS.apprentice), seed: 5, turnOff: 0.4, look: () => ANV,
  faces: [[0, F.curious], [287, F.wince], [300, F.shock], [314, F.wince], [321, F.smug]], gests: [[0, "rest"], [287, "gasp"], [300, "head"], [321, "shrug"]],
  flinch: BEATS.hits, jumps: [[300, 310]] };
const FERRY_PT = D2([-13, -19.5]);
const ferryWatcher = (id: string, at: [number, number], seed: number, faces: [number, Face][], gests: [number, Gest][], jumps: [number, number][] = []): Act =>
  ({ id, at: D2(at), seed, look: () => FERRY_PT, turnOff: 0.5, faces, gests, jumps });
const FER_A = ferryWatcher("ferryA", MARKS.ferryA, 21, [[0, F.curious], [352, F.grin], [366, F.curious], [376, F.worried], [386, F.shock], [398, F.dismay]], [[0, "rest"], [360, "pointR"], [386, "head"]], [[386, 398]]);
const FER_B = ferryWatcher("ferryB", MARKS.ferryB, 22, [[0, F.calm], [356, F.smug], [372, F.worried], [387, F.shock]], [[0, "cross"], [387, "gasp"]]);
const FER_C = ferryWatcher("ferryC", MARKS.ferryC, 23, [[0, F.curious], [360, F.grin], [378, F.worried], [388, F.dismay]], [[0, "rest"], [388, "palm"]]);
const HULL_T = T_HULL;
const HULL_A: Act = { id: "hullA", at: D2(MARKS.hullA), seed: 31, look: () => HULL_T, faces: [[0, F.curious], [15, F.wince], [26, F.smug], [36, F.shock], [44, F.dismay], [400, F.smug], [413, F.wince], [440, F.smug], [470, F.shock]],
  gests: [[0, "rest"], [15, "gasp"], [26, "cross"], [36, "head"], [400, "cross"], [470, "up"]], flinch: BEATS.hullHits, jumps: [[470, 481]] };
const HULL_B: Act = { id: "hullB", at: D2(MARKS.hullB), seed: 32, weight: -1, look: () => HULL_T, faces: [[0, F.smug], [16, F.wince], [28, F.curious], [37, F.laugh], [400, F.curious], [414, F.wince], [455, F.dismay], [470, F.laugh]],
  gests: [[0, "cross"], [16, "gasp"], [28, "rest"], [37, "belly"], [400, "rest"], [414, "gasp"], [455, "shrug"], [470, "belly"]], flinch: BEATS.hullHits, laughs: [[37, 47], [472, 488]] };

// ---------- the crowd: marches in at the lens (excited), stops and leans in on "sink", rubbing hands ----------
const CROWD_STEPS = 4, CROWD_DIST = 3.6;   // D
const crowdAct = (i: number): Act => ({ id: CROWD[i].id, at: D2(MARKS.crowd[i]), seed: 40 + i, look: (f) => (f > 520 ? BOAT_D : null),
  faces: [[0, i % 2 ? F.grin : F.proud], [518 + (i % 3), F.smug], [532 + (i % 4), i % 3 === 0 ? F.laugh : F.grin]],
  gests: [[0, "rest"], [520 + (i % 3) * 2, i % 2 ? "rub" : "pointR"]], leans: [[518 + (i % 3), 560, 0.6]], laughs: i % 3 === 0 ? [[533, 560]] : [] });
const CROWD_ACTS = CROWD.map((_, i) => crowdAct(i));
const crowdWalk = (i: number): StepPlan => { const to = D2(MARKS.crowd[i]); return { f0: BEATS.walkIn - 6 + (i % 4) * 3, origin: [to[0], to[1] - CROWD_DIST], heading: 0, L: (CROWD_DIST - 0.14) / (CROWD_STEPS - 1), width: 0.17, steps: CROWD_STEPS, height: 1.21, drop: 0.16 }; };
export const crowdPose = (i: number) => (f: number): Pose3 => {
  const a = CROWD_ACTS[i], W = stepWalk(crowdWalk(i), f), end = crowdWalk(i).f0 + Math.ceil(CROWD_STEPS * 10.6);
  if (f < end) { const sw = 0.5 + 0.5 * W.forwardR, g = sw > 0.5 ? "swingL" : "swingR", turn = 0;   // marching straight at the camera, arms pumping
    const c = W.hips, hR = local(c, turn, 0.55, 0.5 + 0.25 * W.forwardR, 0.25 * W.forwardR + 0.1), hL = local(c, turn, -0.55, 0.5 - 0.25 * W.forwardR, -0.25 * W.forwardR + 0.1); void g;
    return actorPose(a, f, { walk: W, turn, handR: hR, handL: hL }); }
  return actorPose(a, f);
};

// ---------- BARNABY on his deck (boat-local D) and his mate: he laughs at the iron boat, then the "king" pose ----------
const camLocal = (): [number, number] => { const k = SHOTS[10][1].pos, b = BARNABY_BOAT.at; return [m2D(-(k[0] - b[0])), m2D(-(k[2] - b[1]))]; };
const BARN: Act = { id: "barnaby", at: D2(MARKS.barnaby), seed: 7, faces: [[0, F.smug], [548, { ...F.smug, eyes: "line", lid: 0.3 }], [558, F.laugh], [578, F.smug], [588, F.proud]],
  gests: [[0, "cross"], [558, "belly"], [580, "hips"]], laughs: [[558, 578]], leans: [[586, 600, -0.45]], nods: [594] };
const MATE: Act = { id: "mate", at: D2(MARKS.barnabyMate), seed: 8, weight: -1, faces: [[0, F.grin], [560, F.laugh], [580, F.proud]], gests: [[0, "rest"], [560, "belly"], [582, "present"]], laughs: [[561, 579]] };
const onBoat = (a: Act) => (f: number) => actorPose(a, f, { turn: towards(a.at, camLocal()) + 0.2 });

type Entry = { id: string; style: Style3; pose: (f: number) => Pose3; on: "quay" | "barnaby"; visible: (f: number) => boolean };
const inShot = (...ss: number[]) => (f: number) => ss.includes(shot(f));
const inS = (...ss: number[]) => (f: number) => ss.includes(section(f));
const A = (a: Act) => (f: number) => actorPose(a, f);
export const POSES: Entry[] = [
  { id: "tobias", style: TOBIAS.style, pose: tobiasPose, on: "quay", visible: inS(0, 2, 4) },
  { id: "pierA", style: CROWD[0].style, pose: A(PIER_A), on: "quay", visible: inS(0) },
  { id: "pierB", style: CROWD[4].style, pose: A(PIER_B), on: "quay", visible: inS(0) },
  { id: "fisher", style: FISHER.style, pose: A(FISH), on: "quay", visible: inShot(5) },
  { id: "localA", style: LOCAL_A.style, pose: A(LOC_A), on: "quay", visible: inS(1) },
  { id: "localB", style: LOCAL_B.style, pose: A(LOC_B), on: "quay", visible: inS(1) },
  { id: "apprentice", style: CROWD[1].style, pose: A(APPR), on: "quay", visible: inS(2) },
  { id: "ferryA", style: FACEPALM.style, pose: A(FER_A), on: "quay", visible: inS(3) },
  { id: "ferryB", style: CROWD[2].style, pose: A(FER_B), on: "quay", visible: inS(3) },
  { id: "ferryC", style: CROWD[5].style, pose: A(FER_C), on: "quay", visible: inS(3) },
  { id: "hullA", style: CROWD[3].style, pose: A(HULL_A), on: "quay", visible: inS(4) },
  { id: "hullB", style: CROWD[6].style, pose: A(HULL_B), on: "quay", visible: inS(4) },
  ...CROWD.map((c, i) => ({ id: c.id, style: c.style, pose: crowdPose(i), on: "quay" as const, visible: inS(5) })),
  { id: "barnaby", style: BARNABY.style, pose: onBoat(BARN), on: "barnaby", visible: inS(6) },
  { id: "mate", style: LOCAL_A.style, pose: onBoat(MATE), on: "barnaby", visible: inS(6) },
];
/** for checks: the acts (marks, jumps) by id */
export const ACTS: Record<string, Act> = { pierA: PIER_A, pierB: PIER_B, fisher: FISH, localA: LOC_A, localB: LOC_B, apprentice: APPR, ferryA: FER_A, ferryB: FER_B, ferryC: FER_C, hullA: HULL_A, hullB: HULL_B, barnaby: BARN, mate: MATE };
export const TOBIAS_ACTS = [TOB_PIER, TOB_ANVIL, TOB_HULL];
export { QUAY_Y, mix };
