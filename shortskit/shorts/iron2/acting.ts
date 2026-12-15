// Iron2 · THE ACTING (part 2). Every word shows what it says; on a dialogue line the speaker is on screen and his lips follow exactly his words.
// Every pose is a pure function of the frame. Positions in D in the characters' group (origin on the quay at x = z = 0).
// An actor = a mark + timelines: faces, gestures (hands with overshoot), laughs (body bounce), jumps (crouch → air → squash), flinches.
import { local, DIM, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { blinkAt, faceChange, ramp, mix, mix3, stepWalk, talk, type StepPlan, type Word } from "../../kit/character/motion";
import { WORDS } from "./words";
import type { Style3 } from "../../kit/character/build";
import { NARRATOR, TOBIAS, BARNABY, PIP, CROWD } from "./cast";
import { MARKS, BEATS, IRON_BOAT, ROPE, SHOTS, TALKS, FPS, shot, m2D, D_SCALE, QUAY_Y, barnabyDeckY } from "./layout";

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
  deadpan: { eyes: "moon", lid: 0.62, mouth: "line", mouthScale: 0.8, brows: { ang: -0.05, height: -0.02 }, eyesY: 0.04 } as Face,
  silent: { eyes: "moon", lid: 0.35, mouth: "line", mouthScale: 0.7, mouthTilt: -0.05, brows: { ang: -0.3, height: -0.03 }, eyesY: 0.03 } as Face,
  angry: { eyes: "chevron", mouth: "teeth", mouthScale: 1.25, brows: { ang: -0.45, height: -0.04 }, eyesY: 0.03 } as Face,
  wow: { eyes: "O", mouth: "o", mouthScale: 1.2, mouthOpen: 0.8, brows: { ang: 0.3, height: 0.12 }, eyesY: -0.01 } as Face,
  sad: { eyes: "O", mouth: "wavy", mouthScale: 0.7, brows: { ang: 0.42, height: 0.1 }, eyesY: 0.03 } as Face,
  sly: { eyes: "line", mouth: "smile", mouthTilt: -0.15, brows: { ang: -0.2, height: 0.0 }, eyesY: 0.03 } as Face,
};

// ---------- gestures: hand targets in the body's own frame (right, up, front), D from the hips ----------
type Gest = "thumbBack" | "present" | "rest" | "up" | "pointR" | "head" | "palm" | "belly" | "cross" | "gasp" | "shrug" | "fists" | "hips" | "thumbs" | "rub" | "back" | "swingL" | "swingR"
  | "drop" | "fan" | "coin" | "thumbDown" | "chest" | "wag" | "pointDown" | "wave" | "flail" | "pay" | "fistShake";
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
  drop: { R: [0.35, 0.55, 0.75], L: [-0.35, 0.55, 0.75] },       // both hands let a heavy thing fall ("an anchor!")
  fan: { R: [0.55, 1.6, 0.72], L: [-0.5, 0.45, 0.2] },          // a fan of tickets held up
  coin: { R: [0.6, 1.8, 0.72], L: [-0.55, 0.42, 0.15] },        // one coin held up between the fingers
  thumbDown: { R: [0.55, 0.85, 0.65], L: [-0.62, 0.58, -0.05] },
  chest: { R: [0.12, 1.28, 0.42], L: [-0.6, 0.45, 0.15] },       // thumb on his own chest ("I'll show you")
  wag: { R: [0.42, 1.68, 0.6], L: [-0.55, 0.42, 0.15] },         // a finger up, wagging ("not the iron")
  pointDown: { R: [0.6, 0.75, 0.9], L: [-0.55, 0.42, 0.15] },    // points down at the water
  wave: { R: [0.75, 2.1, 0.2], L: [-0.55, 0.42, 0.15] },
  flail: { R: [0.8, 2.25, 0.35], L: [-0.8, 2.2, 0.35] },        // arms up out of the water
  pay: { R: [0.2, 1.0, 0.8], L: [-0.55, 0.42, 0.15] },           // hand out over the counter
  fistShake: { R: [0.5, 1.6, 0.55], L: [-0.5, 1.5, 0.55] },      // both fists up, shaking (furious)
};
/** overshoot easing (back-out): arrives fast, passes the mark and settles */
const backOut = (t: number) => { const c = 2.6, u = Math.min(1, Math.max(0, t)) - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
type Act = { id: string; at: [number, number]; seed: number; weight?: 1 | -1; turnOff?: number;
  /** the head looks at this point (D) when given; else to the camera */ look?: (f: number) => [number, number] | null;
  faces: [number, Face][]; gests: [number, Gest][]; laughs?: [number, number][]; jumps?: [number, number][]; flinch?: number[]; leans?: [number, number, number][];
  /** lips follow the voice in these spans */ talks?: [number, number][]; /** a big nod (head down and up, 8 f) at these frames */ nods?: number[];
  /** shakes the head no (furious / "not the iron") */ noes?: [number, number][] };

/** the voice as frames (for the lips) */
const VOICE: Word[] = WORDS.map((w) => ({ t: w.t, f0: Math.round(w.s * FPS), f1: Math.round(w.e * FPS) }));
const keyAt = <T,>(keys: [number, T][], f: number) => { let i = 0; while (i < keys.length - 1 && f >= keys[i + 1][0]) i++; return i; };
const faceAt = (a: Act, f: number): Face => { const i = keyAt(a.faces, f), [k, cur] = a.faces[i], prev = a.faces[Math.max(0, i - 1)][1]; return i === 0 ? cur : faceChange(prev, cur, ramp(f, k, k + 2)); };
const gestAt = (a: Act, f: number) => { const i = keyAt(a.gests, f), [k, cur] = a.gests[i], prev = a.gests[Math.max(0, i - 1)][1], t = i === 0 ? 1 : backOut((f - k) / 3.5);
  return { R: mix3(G[prev].R, G[cur].R, t), L: mix3(G[prev].L, G[cur].L, t), name: cur }; };
const blinks = (seed: number) => Array.from({ length: 9 }, (_, i) => Math.round(18 + i * 61 + 23 * Math.sin(seed * 7.7 + i * 3.1)));
const inSpan = (sp: [number, number][] | undefined, f: number) => (sp ?? []).find(([a, b]) => f >= a && f < b);

/** one frame of an actor: stance + gesture + laugh bounce + jump arc + flinch, the head looking where it should */
export function actorPose(a: Act, f: number, o: { handR?: V3; handL?: V3; turn?: number; at?: [number, number]; walk?: ReturnType<typeof stepWalk>; heading?: number } = {}): Pose3 {
  const at = o.at ?? a.at, w = a.weight ?? 1, sh = shot(f);
  const turn = o.turn ?? towards(at, camOf(sh)) + (a.turnOff ?? 0);
  const sw = Math.sin(f * 0.19 + a.seed), sw2 = Math.sin(f * 0.13 + a.seed * 2.3);   // never frozen: breathing and drift
  // ENERGY (user note v5 "zero energy, slow motion"): every face change is a TAKE: a quick jolt of the whole body (pop up, snap back, head jerk)
  const fk = a.faces[keyAt(a.faces, f)][0], gk = a.gests[keyAt(a.gests, f)][0], dTake = f - Math.max(fk, gk), take = fk > 0 && dTake >= 0 && dTake < 12 ? Math.exp(-dTake / 3) * Math.sin(Math.min(Math.PI, dTake * 0.9 + 0.6)) : 0;
  // jump: crouch (5 f) → air (parabola, 0.65 D) → squash (5 f)
  let lift = 0, squash = 0; const J = inSpan(a.jumps, f);
  if (J) { const [j0, j1] = J, u = (f - j0) / (j1 - j0); lift = 0.65 * 4 * u * (1 - u); }
  for (const [j0, j1] of a.jumps ?? []) { if (f >= j0 - 5 && f < j0) squash = Math.max(squash, 0.18 * Math.sin(Math.PI * (f - j0 + 5) / 5)); if (f >= j1 && f < j1 + 6) squash = Math.max(squash, 0.2 * Math.sin(Math.PI * (f - j1) / 6)); }
  // laugh: the whole body bounces, head thrown back, lean back
  const Lg = inSpan(a.laughs, f), lk = Lg ? ramp(f, Lg[0], Lg[0] + 4) * (1 - ramp(f, Lg[1] - 5, Lg[1])) : 0, bounce = lk * 0.16 * Math.abs(Math.sin(f * 0.95 + a.seed));
  // flinch: a hit near them → snap back, shoulders up, eyes shut
  let fl = 0; for (const h of a.flinch ?? []) { const d = f - h; if (d >= 1 && d < 16) fl = Math.max(fl, Math.exp(-(d - 1) / 4)); }
  // lean spans: [f0, f1, amount] → lean forward (+) or back (−)
  let leanF = 0; for (const [l0, l1, amt] of a.leans ?? []) leanF += amt * ramp(f, l0, l0 + 6) * (1 - ramp(f, l1, l1 + 6));
  const g = gestAt(a, f), wob = (k: number): V3 => [0.06 * Math.sin(f * 0.33 + k + a.seed), 0.08 * Math.sin(f * 0.29 + k * 2 + a.seed), 0];
  // TALKING: the head, the body and the hands punch every word (strong words more)
  let accent = 0; const talking = !!inSpan(a.talks, f);
  if (talking) { const w = VOICE.find((v) => f >= v.f0 - 1 && f < v.f1); if (w) accent = Math.exp(-Math.max(0, f - w.f0 + 1) / 3) * (w.t.replace(/[^a-z]/gi, "").length > 3 ? 1 : 0.6); }
  const flUp: V3 = [0.12 * accent, 0.35 * fl + 0.32 * accent + 0.15 * take, -0.1 * fl + 0.38 * accent];
  const hips: V3 = o.walk ? o.walk.hips : [0, 0, 0];
  const c: V3 = o.walk ? [hips[0], hips[1] + lift - squash + bounce, hips[2]] : [at[0], 1.21 + lift - squash + bounce, at[1]];
  const H = (v: V3, k: number): V3 => local(c, turn, v[0] + wob(k)[0] + flUp[0] * (k ? -1 : 1), v[1] + wob(k)[1] + flUp[1], v[2] + flUp[2]);
  // head: towards its look point, limited to ±0.7 rad from the body; laughing throws it back; flinch pulls it in
  const lp = a.look?.(f); const hTurn = lp ? Math.max(-0.7, Math.min(0.7, wrap(towards(at, lp) - turn))) : 0.12 * sw2;
  let face = faceAt(a, f);
  if (lk > 0.3) face = { ...F.laugh, mouthOpen: 0.55 + 0.45 * Math.abs(Math.sin(f * 0.75 + a.seed)) };
  if (fl > 0.35) face = { ...face, blink: 1, mouth: face.mouth === "laugh" ? "laugh" : "teeth" };
  // one mouth shape per syllable from the word times (the user's voice); brows pop on every word
  if (talking) { const T = talk(f, VOICE); if (T.talking) face = { ...face, mouth: "talk", talk: T.mouth, mouthScale: (face.mouthScale ?? 1) * (1 + 0.25 * accent),
    brows: { ang: (face.brows?.ang ?? 0) + 0.12 * accent, height: (face.brows?.height ?? 0) + 0.07 * accent } }; }
  let nod = 0; for (const n of a.nods ?? []) { const d = f - n; if (d >= 0 && d < 10) nod = Math.max(nod, Math.sin(Math.PI * d / 10)); }
  const no = inSpan(a.noes, f) ? 0.28 * Math.sin((f - inSpan(a.noes, f)![0]) * 0.7) : 0;
  face = { ...face, blink: Math.max(face.blink ?? 0, blinkAt(f, blinks(a.seed))) };
  const head = { turn: hTurn + no + 0.3 * accent * Math.sin(f * 1.7 + a.seed) + 0.25 * take * Math.sin(fk + a.seed), tilt: 0.1 * sw + 0.3 * lk * (0.6 + 0.4 * Math.sin(f * 0.75)) - 0.1 * fl - 0.22 * accent + 0.2 * take - 0.4 * nod, dy: -0.06 * fl - 0.04 * squash - 0.07 * nod + 0.06 * take };
  const lean: [number, number] = [0.06 * sw2 + 0.08 * accent * Math.sin(f * 1.3 + a.seed), -0.2 * lk - 0.12 * fl + 0.18 * leanF + 0.28 * accent - 0.18 * take];
  if (o.walk) {
    const W = o.walk, up = lift; return { hips: c, turn, lean: [0, 0.05 * W.env + lean[1]], head: { ...head, turn: turn + head.turn },
      footR: { ...W.footR, p: [W.footR.p[0], W.footR.p[1] + up, W.footR.p[2]] }, footL: { ...W.footL, p: [W.footL.p[0], W.footL.p[1] + up, W.footL.p[2]] },
      handR: o.handR ?? H(g.R, 0), handL: o.handL ?? H(g.L, 1), elbowPoleR: dl(turn, 1, -0.3, -0.4), elbowPoleL: dl(turn, -1, -0.3, -0.4), kneePoleR: dl(turn, 0.2, 0, 1), kneePoleL: dl(turn, -0.2, 0, 1), face };
  }
  const p = stance({ at, turn, weight: w, open: 0.12 + 0.1 * Math.abs(sw2), lean, head, y: lift, handR: [0, 0, 0], handL: [0, 0, 0], handRAt: o.handR ?? H(g.R, 0), handLAt: o.handL ?? H(g.L, 1),
    elbowR: g.name === "hips" ? dl(turn, 1, 0, -0.6) : undefined, elbowL: g.name === "hips" ? dl(turn, -1, 0, -0.6) : undefined, face });
  p.hips = [p.hips[0], p.hips[1] - squash + bounce - 0.07 * accent + 0.1 * take, p.hips[2]];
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

/** a blow: wind-up (8 f) → strike (3 f) → bounce back */
const blow = (f: number, hits: number[]) => { let best = { k: -1, d: 1e9 }; hits.forEach((h, i) => { const d = f - h; if (d > -11 && d < 11 && Math.abs(d) < Math.abs(best.d)) best = { k: i, d }; });
  if (best.k < 0) return { up: 0, down: 0 }; const d = best.d;
  return d < -3 ? { up: ramp(d, -11, -4), down: 0 } : d < 0 ? { up: 1, down: ramp(d, -3, 0) } : { up: 1 - ramp(d, 3, 10), down: 1 - ramp(d, 1, 8) }; };
const norm = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const addS = (a: V3, b: V3, k: number): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
/** world metres → the characters' group (D, y from the quay) */
const W2D = (p: [number, number, number]): V3 => [m2D(p[0]), m2D(p[1] - QUAY_Y), m2D(p[2])];
const talksOf = (id: string) => TALKS[id] ?? [];

// the shots by name (layout.SHOTS order)
export const S = { crowd: 0, reveal: 1, tob: 2, stall: 3, boat: 4, tickets: 5, pip: 6, finn: 7, silent: 8, axe: 9, launch: 10, floats: 11, impossible: 12, science: 13, shape: 14, luck: 15, jump: 16, deck: 17, help: 18, finnEnd: 19, wide: 20 };
const BOAT_SLIP = D2(IRON_BOAT.slip), BOAT_WATER = D2(IRON_BOAT.water), boatAt = (f: number) => (f < BEATS.slide[0] + 20 ? BOAT_SLIP : BOAT_WATER);

// ---------- TOBIAS ----------
const T_AT = D2(MARKS.tobias), T_POST = D2(MARKS.tobiasPost);
/** where the hammer strikes the hull ("built", "iron") and where the axe cuts the rope */
const HULL_HIT = W2D([6.75, QUAY_Y + 1.45, IRON_BOAT.slip[1] - IRON_BOAT.beam / 2 + 0.06]);
const ROPE_MID = W2D([ROPE.bollard[0], (QUAY_Y + 0.55 + ROPE.hull[1]) / 2 - 0.05, (ROPE.bollard[1] + ROPE.hull[2]) / 2]);
const HAMMER_LEN = m2D(0.72), AXE_LEN = m2D(0.85);
const TOB: Act = { id: "tobias", at: T_AT, seed: 1, turnOff: 0.15, look: (f) => (f >= 806 && f < 917 ? BOAT_WATER : f >= 40 && f < 60 ? BOAT_SLIP : null), talks: talksOf("tobias"),
  faces: [[0, F.calm], [14, F.grin], [47, F.proud], [62, F.smug], [76, F.grin],
    [91, F.grin], [100, F.proud], [112, { ...F.grin, eyes: "line" }], [121, F.fierce], [131, F.grin], [137, F.proud], [150, F.grin], [158, F.fierce], [166, F.proud], [180, F.grin],
    [675, F.silent], [684, { ...F.silent, eyes: "line" }], [694, F.deadpan], [703, { ...F.silent, brows: { ang: -0.4, height: -0.05 } }], [712, F.fierce], [722, F.silent],
    [729, F.silent], [740, F.fierce], [757, { ...F.fierce, mouth: "teeth", mouthScale: 1.3 }], [779, F.wince], [790, F.fierce], [797, F.grin],
    [806, F.worried], [836, F.shock], [850, F.worried], [866, { ...F.worried, eyes: "line" }], [884, F.laugh], [900, F.proud]],
  gests: [[0, "cross"], [47, "present"], [62, "cross"], [91, "cross"], [100, "chest"], [112, "hips"], [121, "rest"], [137, "present"], [152, "rest"], [170, "fists"], [182, "hips"],
    [675, "cross"], [806, "rest"], [836, "head"], [866, "gasp"], [884, "up"]],
  laughs: [[884, 900]], jumps: [[887, 899]], nods: [694, 712] };
const TOB_POST: Act = { id: "tobias", at: T_POST, seed: 1, talks: talksOf("tobias"),
  faces: [[0, F.proud], [998, F.grin], [1008, F.proud], [1020, F.sly], [1048, F.deadpan], [1062, F.sly], [1083, F.grin], [1106, F.proud], [1118, F.grin], [1140, { ...F.proud, eyes: "line" }],
    [1162, F.sly], [1180, F.grin], [1204, F.proud], [1225, F.grin], [1237, F.laugh], [1255, F.calm], [1262, F.sly], [1275, F.grin], [1297, F.calm], [1310, F.proud], [1324, F.grin], [1694, F.laugh], [1712, F.proud], [1730, F.laugh]],
  gests: [[0, "present"], [998, "present"], [1020, "hips"], [1255, "rest"], [1262, "wag"], [1288, "rest"], [1694, "wave"], [1720, "up"], [1740, "wave"]],
  noes: [[1262, 1276]], nods: [1310], laughs: [[1694, 1712], [1730, 1760]], jumps: [[1722, 1734]] };
const toolHand = (sh: V3, hit: V3, len: number): V3 => { const d = sub(hit, sh), l = Math.hypot(...d); return addS(sh, d, Math.max(0.35, l - len) / l); };
export function tobiasPose(f: number): Pose3 {
  const sh = shot(f);
  if ([S.science, S.shape, S.wide].includes(sh)) {
    const p = actorPose(TOB_POST, f), c = p.hips, t = p.turn;
    if (f >= 1300 && f < 1335) { const k = ramp(f, 1304, 1322), y = 1.35 - 0.45 * Math.sin(Math.PI * k), x = 0.12 + 0.85 * k;   // "the shape": both hands draw the round of the hull
      p.handR = local(c, t, x, y + 0.2 * k * k, 0.62); p.handL = local(c, t, -x, y + 0.2 * k * k, 0.62); }
    return p;
  }
  // turn to the hull for the blows ("built", "iron"); to the rope for the axe
  const camTurn = towards(T_AT, camOf(sh)) + 0.15, hullTurn = towards(T_AT, [HULL_HIT[0], HULL_HIT[2]]), ropeTurn = towards(T_AT, [ROPE_MID[0], ROPE_MID[2]]);
  let turn = camTurn;
  if (sh === S.tob) { const k = ramp(f, 119, 127) * (1 - ramp(f, 164, 172)); turn = camTurn + wrap(hullTurn + 0.5 - camTurn) * k; }
  if (sh === S.axe) turn = ropeTurn + 0.35 * (1 - ramp(f, 740, 760));
  const p = actorPose(TOB, f, { turn }), c = p.hips, shoulder = local(c, turn, 0.42, 1.0, 0);
  if (sh === S.tob) {
    const b = blow(f, [BEATS.slapHull, BEATS.knockIron]);
    if (b.up > 0 && sh === S.tob) { const up = local(c, turn, 0.45, 2.1, -0.25), at = toolHand(shoulder, HULL_HIT, HAMMER_LEN); p.handR = mix3(p.handR, mix3(up, at, b.down), b.up);
      p.lean = [0.1 * b.down, (p.lean?.[1] ?? 0) - 0.08 * b.up * (1 - b.down)]; }
  }
  if (sh === S.axe) {
    const up = ramp(f, 738, 752), chop = ramp(f, 779, 784), hi = local(c, turn, 0.12, 2.45, -0.15), at = toolHand(shoulder, ROPE_MID, AXE_LEN);
    const R = mix3(mix3(p.handR, hi, up), at, chop); p.handR = R; p.handL = addS(R, norm(sub(c, R)), 0.25);
    p.lean = [0, -0.15 * up * (1 - chop) + 0.28 * chop * (1 - ramp(f, 796, 806))]; p.hips = [c[0], c[1] - 0.12 * chop * (1 - ramp(f, 796, 806)), c[2]];
  }
  return p;
}
/** the tool in Tobias's right hand: the hammer (opening, "built", "iron") or the axe (the rope) — grip and direction, D */
export function tobiasTool(f: number): { kind: "hammer" | "axe"; grip: V3; dir: V3 } | null {
  const sh = shot(f); if (sh !== S.tob && sh !== S.axe && sh !== S.reveal && sh !== S.silent) return null;
  const p = tobiasPose(f), shoulder = local(p.hips, p.turn, 0.42, 1.0, 0), h = p.handR;
  if (sh === S.axe) { const up = ramp(f, 738, 752), chop = ramp(f, 779, 784);
    const dUp = norm(sub(local(p.hips, p.turn, 0.0, 3.6, -0.9), h)), dDown = norm(sub(ROPE_MID, h)), dRest = norm(sub(h, shoulder));
    return { kind: "axe", grip: h, dir: norm(mix3(mix3(dRest, dUp, up), dDown, chop)) }; }
  // the hammer hangs head-down in his hand, and swings up along the forearm only for a blow (never across his face)
  const b = sh === S.tob ? blow(f, [BEATS.slapHull, BEATS.knockIron]) : { up: 0, down: 0 };
  return { kind: "hammer", grip: h, dir: norm(mix3([0.15 * Math.sin(p.turn), -1, 0.15 * Math.cos(p.turn)], norm(sub(h, shoulder)), b.up)) };
}

// ---------- OLD FINN and PIP ----------
const FINN_AT = D2(MARKS.finn), PIP_AT = D2(MARKS.pip), FINN_END = D2(MARKS.finnEnd), PIP_END = D2(MARKS.pipEnd), B_DECK = D2(MARKS.barnabyDeck);
const PIP_HEAD: V3 = [PIP_AT[0], 2.35, PIP_AT[1]];
const FINN: Act = { id: "finn", at: FINN_AT, seed: 9, talks: talksOf("finn"), look: (f) => (f >= 520 && f < 562 ? PIP_AT : f >= 606 && f < 622 ? PIP_AT : f < 98 || (f >= 806 && f < 960) ? boatAt(f) : null),
  faces: [[0, F.calm], [47, F.sly], [70, F.calm], [493, F.calm], [520, { ...F.calm, eyes: "line" }], [536, F.sly],
    [561, F.sly], [571, { ...F.calm, brows: { ang: 0.25, height: 0.08 } }], [590, F.deadpan], [611, F.calm], [631, F.sly], [652, F.deadpan],
    [806, F.calm], [836, F.sly], [884, F.shock], [900, F.wow], [917, F.shock], [940, F.dismay]],
  gests: [[0, "cross"], [493, "rest"], [561, "rest"], [571, "wag"], [588, "thumbDown"], [606, "rest"], [631, "shrug"], [652, "cross"], [806, "cross"], [884, "head"]],
  nods: [640, 652, 662] };
const FINN2: Act = { id: "finn", at: FINN_END, seed: 9, talks: talksOf("finn"), look: (f) => (f < 1694 ? B_DECK : null),
  faces: [[0, F.deadpan], [1612, { ...F.deadpan, brows: { ang: 0.1, height: 0.04 } }], [1634, F.deadpan], [1657, F.sly], [1681, F.deadpan], [1694, F.laugh]],
  gests: [[0, "cross"], [1601, "pointDown"], [1630, "cross"], [1657, "shrug"], [1681, "cross"]], nods: [1667, 1681], laughs: [[1700, 1740]] };
export function finnPose(f: number): Pose3 {
  const sh = shot(f); if (sh >= S.finnEnd) return actorPose(FINN2, f);
  const p = actorPose(FINN, f);
  if (f >= 606 && f < 628) { const k = ramp(f, 606, 612) * (1 - ramp(f, 622, 628)); p.handR = mix3(p.handR, [PIP_HEAD[0], PIP_HEAD[1] + 0.25 + 0.05 * Math.sin(f * 0.9), PIP_HEAD[2]], k); }   // "lad": a pat on Pip's head
  return p;
}
const PIP_ACT: Act = { id: "pip", at: PIP_AT, seed: 13, talks: talksOf("pip"), look: (f) => ((f >= 493 && f < 680) ? FINN_AT : f >= 806 && f < 960 ? boatAt(f) : null),
  faces: [[0, F.wow], [47, F.curious], [70, F.worried], [493, F.curious], [509, F.worried], [527, F.wow], [536, F.sad], [561, F.curious], [611, F.grin], [631, F.worried],
    [806, F.wow], [836, F.worried], [884, F.wow], [917, F.wow], [928, F.laugh], [945, F.grin]],
  gests: [[0, "rest"], [493, "pay"], [527, "gasp"], [561, "rest"], [806, "rest"], [836, "gasp"], [884, "up"], [917, "up"], [936, "pointR"]],
  jumps: [[888, 900], [918, 930], [934, 946]], laughs: [[928, 934]] };
const PIP2: Act = { id: "pip", at: PIP_END, seed: 13, look: () => B_DECK, faces: [[0, F.wow], [1612, F.laugh], [1640, F.grin], [1694, F.laugh]], gests: [[0, "gasp"], [1612, "belly"], [1694, "up"]], laughs: [[1612, 1630], [1700, 1740]], jumps: [[1726, 1738]] };
/** Pip is built at 0.75 size around his feet: hand targets in the world are mapped into his unscaled frame */
const PIP_SIZE = 0.75;
const toPip = (at: [number, number], w: V3): V3 => [at[0] + (w[0] - at[0]) / PIP_SIZE, w[1] / PIP_SIZE, at[1] + (w[2] - at[1]) / PIP_SIZE];
export function pipPose(f: number): Pose3 {
  const sh = shot(f); if (sh >= S.finnEnd) return actorPose(PIP2, f);
  const p = actorPose(PIP_ACT, f);
  if (f >= 490 && f < 530) { const k = ramp(f, 490, 496) * (1 - ramp(f, 524, 530)), tug = 0.12 * Math.max(0, Math.sin(f * 0.55));   // "Grandpa,": tugging his coat
    const coat: V3 = [FINN_AT[0] - 0.25, 1.35, FINN_AT[1] + 0.25]; p.handR = mix3(p.handR, toPip(PIP_AT, addS(coat, norm(sub(coat, [PIP_AT[0], 1.3, PIP_AT[1]])), -tug)), k); }
  return p;
}

// ---------- BARNABY ----------
const B_STALL = D2(MARKS.barnabyStall), B_BOAT = D2(MARKS.barnabyBoat), B_QUAY = D2(MARKS.barnabyQuay);
const BARN: Act = { id: "barnaby", at: B_STALL, seed: 7, talks: talksOf("barnaby"), look: (f) => (f >= 228 && f < 262 ? BOAT_SLIP : null),
  faces: [[0, F.smug], [195, { ...F.smug, brows: { ang: -0.4, height: 0.06 } }], [209, F.laugh], [221, F.smug], [243, { ...F.smug, eyes: "chevron" }], [262, F.sly], [271, F.grin], [279, F.laugh],
    [354, F.sly], [373, F.proud], [400, F.grin], [415, F.smug], [425, F.grin], [444, F.sly], [461, F.smug], [470, F.fierce], [480, F.laugh],
    [959, F.shock], [970, F.wow], [985, F.dismay]],
  gests: [[0, "cross"], [195, "shrug"], [209, "belly"], [221, "pointR"], [243, "fists"], [262, "rest"], [271, "drop"], [282, "belly"],
    [354, "fan"], [400, "pointR"], [425, "coin"], [450, "fan"], [461, "thumbDown"], [480, "belly"], [959, "head"]],
  laughs: [[209, 221], [281, 302], [482, 493]], leans: [[271, 284, 0.4], [959, 975, -0.5]], jumps: [[960, 970]], nods: [271, 432] };
const BARN_BOAT: Act = { id: "barnaby", at: B_BOAT, seed: 7, look: (f) => (f >= 318 && f < 340 ? D2(MARKS.barnabyDeck) : null),
  faces: [[0, F.grin], [302, F.proud], [311, F.grin], [320, F.sly], [337, F.proud], [346, { ...F.proud, eyes: "line" }]],
  gests: [[0, "rest"], [302, "present"], [318, "thumbBack"], [337, "hips"]], leans: [[337, 354, -0.45]], nods: [337] };
const BARN_QUAY: Act = { id: "barnaby", at: B_QUAY, seed: 7, talks: talksOf("barnaby"),
  faces: [[0, F.angry], [1346, F.angry], [1360, { ...F.angry, eyes: "line" }], [1367, F.angry], [1393, F.fierce], [1411, F.smug], [1426, F.proud], [1442, F.fierce]],
  gests: [[0, "fists"], [1346, "fistShake"], [1360, "cross"], [1393, "chest"], [1416, "thumbBack"], [1442, "hips"]], noes: [[1360, 1382]], jumps: [[1347, 1357]] };
const BARN_JUMP: Act = { id: "barnaby", at: B_QUAY, seed: 7, talks: talksOf("barnaby"),
  faces: [[0, F.fierce], [1458, F.proud], [1476, F.grin], [1483, F.proud], [1502, F.smug], [1520, F.fierce], [1531, F.angry], [1541, F.shock], [1556, F.wow],
    [1580, F.sad], [1592, F.dismay], [1601, F.sad], [1634, { ...F.sad, eyes: "line" }], [1657, F.dismay], [1694, F.sad], [1725, F.dismay]],
  gests: [[0, "rest"], [1450, "back"], [1458, "up"], [1476, "hips"], [1528, "fists"], [1541, "up"], [1556, "flail"], [1601, "rest"], [1694, "flail"]] };
const deckD = (f: number) => m2D(barnabyDeckY(f) - QUAY_Y);
/** the water line for his body: only the head and hat stay above the sea */
const WATER_Y = m2D(-1.45 - QUAY_Y);
export function barnabyPose(f: number): Pose3 {
  const sh = shot(f);
  if (sh === S.boat) return actorPose(BARN_BOAT, f);
  if (sh === S.luck) return actorPose(BARN_QUAY, f);
  if (sh < S.jump) return actorPose(BARN, f);
  // the leap (1458 → 1476): crouch, arc, squash on the deck; the deck snaps (1541): he falls with it into the sea
  const [j0, j1] = BEATS.jump, u = ramp(f, j0, j1), lin = Math.min(1, Math.max(0, (f - j0) / (j1 - j0)));
  const at: [number, number] = [B_QUAY[0] + (B_DECK[0] - B_QUAY[0]) * u, B_QUAY[1] + (B_DECK[1] - B_QUAY[1]) * u];
  let y = f < j0 ? 0 : f < j1 ? deckD(j1) * lin + 2.6 * 4 * lin * (1 - lin) : deckD(f);
  if (f >= j0 - 6 && f < j0) y -= 0.25 * Math.sin(Math.PI * (f - j0 + 6) / 6);
  if (f >= j1 && f < j1 + 7) y -= 0.3 * Math.sin(Math.PI * (f - j1) / 7);
  if (f >= BEATS.stomp - 4 && f < BEATS.stomp + 6) y -= 0.18 * Math.sin(Math.PI * (f - BEATS.stomp + 4) / 10);
  if (f >= BEATS.snap) { const d = (f - BEATS.snap) / 30, fall = deckD(BEATS.snap) - m2D(4.9 * d * d); y = Math.max(WATER_Y + 0.12 * Math.sin(f * 0.13), fall); }
  const camAt = camOf(sh), turn = f < j1 ? towards(B_QUAY, B_DECK) : towards(B_DECK, camAt);
  const p = actorPose({ ...BARN_JUMP, at }, f, { at, turn });
  p.hips = [p.hips[0], p.hips[1] + y, p.hips[2]];
  for (const k of ["footR", "footL"] as const) p[k] = { ...p[k], p: [p[k].p[0], p[k].p[1] + y, p[k].p[2]] };
  if (p.handR) p.handR = [p.handR[0], p.handR[1] + y, p.handR[2]]; if (p.handL) p.handL = [p.handL[0], p.handL[1] + y, p.handL[2]];
  if (f >= BEATS.snap && f < BEATS.snap + 30) p.lean = [0.2 * Math.sin(f * 0.6), -0.3];
  if (f >= 1556) { const s1 = Math.sin(f * 0.5), s2 = Math.sin(f * 0.43 + 1); p.handR = [p.handR[0] + 0.15 * s1, p.handR[1] + 0.2 * s1, p.handR[2]]; p.handL = [p.handL[0] - 0.15 * s2, p.handL[1] + 0.2 * s2, p.handL[2]]; }
  return p;
}
/** props in Barnaby's hand: the fan of tickets (until "Impossible!"), the coin on "One coin!" */
export function barnabyProp(f: number): { kind: "tickets" | "coin"; at: V3; turn: number } | null {
  const sh = shot(f); if (sh !== S.tickets && sh !== S.stall) return null;
  const p = barnabyPose(f); if (f >= 354 && f < 425) return { kind: "tickets", at: p.handR, turn: p.turn };
  if (f >= 425 && f < 450) return { kind: "coin", at: p.handR, turn: p.turn };
  if (f >= 450 && f < 461) return { kind: "tickets", at: p.handR, turn: p.turn };
  return null;
}

// ---------- the crowd and the two customers ----------
const crowdAct = (i: number): Act => ({ id: CROWD[i].id, at: D2(MARKS.crowd[i]), seed: 40 + i, turnOff: i % 2 ? 0.35 : -0.25,
  look: (f) => (f >= 195 && f < 302 ? B_STALL : f >= 561 && f < 675 ? FINN_AT : boatAt(f)),
  faces: [[0, i % 2 ? F.grin : F.curious], [14 + i, F.grin], [47 + (i % 3), F.smug], [57 + (i % 3), F.laugh], [80, F.grin],
    [195, F.curious], [209 + (i % 3), F.grin], [271 + (i % 4), F.laugh],
    [561, F.curious], [590 + i, F.smug], [631, { ...F.smug, eyes: "line" }], [652 + (i % 3), F.sly],
    [806, F.grin], [836 + (i % 3), F.laugh], [850, F.smug], [884 + (i % 3), F.shock], [900, i % 2 ? F.wow : F.dismay], [917, F.shock], [935, F.wow]],
  gests: [[0, "rest"], [14 + 2 * i, "rub"], [47 + (i % 3), i % 2 ? "pointR" : "rub"], [57 + (i % 4), i % 3 ? "thumbDown" : "belly"], [195, "cross"], [271 + (i % 3), "belly"],
    [561, "cross"], [806, "rub"], [836, i % 2 ? "thumbDown" : "belly"], [884 + (i % 3), i % 3 === 0 ? "head" : "gasp"], [917, i % 2 ? "head" : "up"]],
  laughs: [[57 + (i % 3), 80], [272 + (i % 4), 300], [837 + (i % 3), 850]], nods: [640 + (i % 3), 652 + (i % 2), 662], jumps: i % 3 === 1 ? [[886, 898]] : [] });
const CROWD_ACTS = CROWD.map((_, i) => crowdAct(i));
const custAct = (i: number): Act => ({ id: `cust${i}`, at: D2(MARKS.cust[i]), seed: 60 + i, look: () => B_STALL, turnOff: i ? 0.6 : -0.6,
  faces: [[0, F.grin], [195, F.curious], [209 + i, F.grin], [228, F.sly], [262 + 2 * i, F.curious], [272 + i, F.laugh], [302, F.grin],
    [401 + 3 * i, F.curious], [432 + 2 * i, F.grin], [465 + i, F.laugh], [959, F.shock], [975, F.wow]],
  gests: [[0, "rest"], [209, "belly"], [228, "cross"], [272 + i, "belly"], [302, "rest"], [403 + 4 * i, "pay"], [440, "rub"], [466 + i, "belly"], [959, "gasp"]],
  laughs: [[210 + i, 221], [273 + i, 302], [466 + i, 493]] });
const CUST = [custAct(0), custAct(1)];

type Entry = { id: string; style: Style3; pose: (f: number) => Pose3; on: "quay" | "barnaby"; visible: (f: number) => boolean };
const inShot = (...ss: number[]) => (f: number) => ss.includes(shot(f));
const A = (a: Act) => (f: number) => actorPose(a, f);
export const POSES: Entry[] = [
  { id: "tobias", style: TOBIAS.style, pose: tobiasPose, on: "quay", visible: inShot(S.reveal, S.tob, S.silent, S.axe, S.launch, S.science, S.shape, S.wide) },
  { id: "finn", style: NARRATOR.style, pose: finnPose, on: "quay", visible: inShot(S.crowd, S.reveal, S.pip, S.finn, S.launch, S.floats, S.finnEnd, S.wide) },
  { id: "pip", style: { ...PIP.style, size: PIP_SIZE }, pose: pipPose, on: "quay", visible: inShot(S.crowd, S.reveal, S.pip, S.finn, S.launch, S.floats, S.finnEnd, S.wide) },
  { id: "barnaby", style: BARNABY.style, pose: barnabyPose, on: "quay", visible: inShot(S.stall, S.boat, S.tickets, S.impossible, S.luck, S.jump, S.deck, S.help, S.finnEnd, S.wide) },
  ...CROWD.map((c, i) => ({ id: c.id, style: c.style, pose: A(CROWD_ACTS[i]), on: "quay" as const, visible: inShot(S.crowd, S.reveal, S.stall, S.finn, S.launch, S.floats) })),
  ...CUST.map((a, i) => ({ id: a.id, style: CROWD[i ? 5 : 3].style, pose: A(a), on: "quay" as const, visible: inShot(S.stall, S.tickets, S.impossible) })),
];
export { QUAY_Y, mix };
