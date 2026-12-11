// dance.js v9 : beat-locked dance moves for Person.  danceAt('bhangra', {t, beat, phase, energy, side, seed}) -> pose additions { armL, armR, lean, twist, hipYaw, shiftX, crouch, pelDrop, sway, shrug, chest, head, jump, spin, fx, walk?, gait? }
//   beat  = continuous beat count (0,1,2,... fractional)    phase = beat - floor(beat)    side = -1|1 (mirror dancers for symmetry)   energy 0.5..1.6
// All moves are pure functions of the beat, so dancers stay in sync with the music and with each other.  Arm angles: f forward-up (deg), o outward, b elbow bend.
const TAU = Math.PI * 2, S = Math.sin, C = Math.cos, ease = (x) => 0.5 - 0.5 * C(Math.PI * Math.max(0, Math.min(1, x)));
const pulse = (ph, w = 0.5) => Math.exp(-Math.pow((ph - 0.0) / w, 2) * 2) ;           // sharp on the beat
const bounce = (beat) => Math.abs(S(beat * Math.PI));                                // 0 at the beat (feet down), 1 mid-beat
const down = (beat) => 1 - Math.abs(S(beat * Math.PI));                              // 1 on the beat: knees bent (the "dip")
export const DANCES = {
  // arm = { f: swing forward (deg), o: swing OUTWARD in the camera plane (deg, 90 = horizontal, 160 = overhead), b: elbow bend }.  Use o (not f) for anything that must read from a front camera.
  sway(o) { const b = o.beat, e = o.energy, w = S(b * Math.PI / 2); return { shiftX: 0.05 * w * e, sway: 3 * w * e, twist: 5 * w * e, hipYaw: 6 * w * e, crouch: 0.06 + 0.04 * down(b), armL: { f: 8, o: 38 + 22 * S(b * Math.PI / 2 + 0.5), b: 26 }, armR: { f: 8, o: 38 + 22 * S(b * Math.PI / 2 + 2.6), b: 26 }, head: { roll: 4 * w } }; },
  clap(o) { const b = o.beat, e = o.energy, hit = down(b * 2), cl = 0.5 - 0.5 * C(b * Math.PI * 2); return { crouch: 0.08 * hit, shiftX: 0.03 * S(b * Math.PI), sway: 2 * S(b * Math.PI), armL: { f: 62, o: 16 - 14 * cl, b: 85 }, armR: { f: 62, o: 16 - 14 * cl, b: 85 }, head: { pitch: 3 * hit }, lean: -2 }; },
  bhangra(o) { const b = o.beat, e = o.energy, up = (b % 2) < 1, dd = down(b * 2), fl = 8 * S(b * 6); return { crouch: 0.14 + 0.2 * dd * e, pelDrop: 0.02 * dd, lean: -3 + 3 * S(b * Math.PI), shiftX: 0.05 * S(b * Math.PI), twist: 10 * S(b * Math.PI), shrug: 0.5 * dd, chest: 0.8,
    armL: up ? { f: 6, o: 152 + fl, b: 10 } : { f: 22, o: 48, b: 70 }, armR: up ? { f: 22, o: 48, b: 70 } : { f: 6, o: 152 + fl, b: 10 }, head: { roll: 6 * S(b * Math.PI), pitch: -2 }, walk: b * 0.5, gait: 0.35 * e }; },
  bollywood(o) { const b = o.beat, e = o.energy, a = S(b * Math.PI / 2); return { hipYaw: 14 * S(b * Math.PI) * e, twist: 14 * S(b * Math.PI + 0.6), shiftX: 0.07 * S(b * Math.PI), sway: 5 * S(b * Math.PI), crouch: 0.1 + 0.08 * down(b), lean: 2 * a,
    armL: { f: 14, o: 78 + 62 * a, b: 18 }, armR: { f: 14, o: 78 - 62 * a, b: 18 }, head: { roll: 8 * S(b * Math.PI), yaw: 6 * a }, walk: b * 0.5, gait: 0.28 * e }; },
  jump(o) { const b = o.beat, e = o.energy, h = bounce(b); return { jump: 0.16 * h * e, crouch: 0.3 * down(b) * e, armL: { f: 6, o: 30 + 125 * h, b: 16 }, armR: { f: 6, o: 30 + 125 * h, b: 16 }, lean: -3 * h, head: { pitch: -4 * h }, chest: 0.9 * h }; },
  kidhop(o) { const b = o.beat, e = o.energy, h = bounce(b), sw = S(b * Math.PI); return { jump: 0.1 * h * e, crouch: 0.2 * down(b), sway: 6 * sw, twist: 10 * sw, armL: { f: 10, o: 40 + 70 * h * (sw > 0 ? 1 : 0.3), b: 36 }, armR: { f: 10, o: 40 + 70 * h * (sw < 0 ? 1 : 0.3), b: 36 }, head: { roll: 8 * sw } }; },
  march(o) { const b = o.beat, e = o.energy, st = S(b * Math.PI); return { walk: b * 0.5, gait: 0.7 * e, crouch: 0.04, armL: { f: 30 + 34 * st, o: 12, b: 34 }, armR: { f: 30 - 34 * st, o: 12, b: 34 }, chest: 0.6 }; },
  wave(o) { const b = o.beat, e = o.energy, w = S(b * Math.PI / 2), q = S(b * Math.PI); return { sway: 5 * w, shiftX: 0.05 * w, crouch: 0.06 + 0.05 * down(b), twist: 6 * w, armL: { f: 6, o: 132 + 22 * q, b: 12 }, armR: { f: 6, o: 132 - 22 * q, b: 12 }, head: { roll: 6 * w } }; },
  twirl(o) { const b = o.beat, ph = b % 4, sp = ph < 2 ? ease(ph / 2) * TAU : TAU; return { spin: sp + Math.floor(b / 4) * TAU, crouch: 0.08, armL: { f: 8, o: 92, b: 10 }, armR: { f: 8, o: 92, b: 10 }, lean: -2, head: { roll: 5 } }; },
  robot(o) { const b = o.beat, k = Math.floor(b * 2) % 4; return { crouch: 0.02, twist: k < 2 ? 12 : -12, armL: { f: 0, o: k % 2 ? 100 : 40, b: 88 }, armR: { f: 0, o: k % 2 ? 40 : 100, b: 88 }, head: { yaw: k < 2 ? 14 : -14 } }; },
  heart(o) { const b = o.beat, w = S(b * Math.PI / 2); return { sway: 4 * w, shiftX: 0.04 * w, crouch: 0.07 + 0.03 * down(b), armL: { f: 70, o: 4, b: 105 }, armR: { f: 70, o: 4, b: 105 }, head: { roll: 6 * w, pitch: 3 }, chest: 0.5 }; },
  cheer(o) { const b = o.beat, e = o.energy, h = bounce(b * 0.5); return { jump: 0.06 * h * e, crouch: 0.16 * down(b), armL: { f: 4, o: 150 + 10 * S(b * 4), b: 12 }, armR: { f: 4, o: 150 + 10 * S(b * 4 + 2), b: 12 }, lean: -3, chest: 1, head: { pitch: -6 } }; },
  idle(o) { return { crouch: 0.04, sway: 2 * S(o.beat * Math.PI / 2), armL: { f: 8, o: 12, b: 14 }, armR: { f: 8, o: 12, b: 14 } }; },
};
export const DANCE_NAMES = Object.keys(DANCES);
// mirror helper: arms swap when side = -1 (so a line of dancers can mirror each other)
export function danceAt(name, o) {
  const f = DANCES[name] || DANCES.sway, e = o.energy ?? 1, r = f({ beat: o.beat, phase: o.beat - Math.floor(o.beat), energy: e, side: o.side ?? 1, seed: o.seed ?? 0 });
  if ((o.side ?? 1) < 0) { const t = r.armL; r.armL = r.armR; r.armR = t; if (r.twist) r.twist *= -1; if (r.hipYaw) r.hipYaw *= -1; if (r.shiftX) r.shiftX *= -1; if (r.sway) r.sway *= -1; }
  return r;
}
// choose a dance for a mood / section
export const DANCE_FOR = { calm: 'sway', verse: 'sway', happy: 'kidhop', chorus: 'bollywood', festival: 'bhangra', love: 'heart', parade: 'march', kids: 'kidhop', fun: 'jump', finale: 'cheer', sing: 'sway', clap: 'clap' };
