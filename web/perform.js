// perform.js v9 (adds 22 emotions, per-part BODY LANGUAGE table, speaking-gesture lists) / v6.1 : the ACTING layer. Turns "what the character feels" into face + whole-body performance with follow-through (no puppet stiffness).
//   const perf = new Performer(seed, {mood:'tense'});
//   perf.beats([{t:0, emo:'worried'}, {t:4.2, emo:'afraid', gaze:[-0.6,0.1]}, {t:9, emo:'relief', g:[['chin','R',0.4,1.2,0.5]]}]);
//   per frame:  P.update({ ...place.pose, ...perf.at(t, {walking:true}), t })           (walking:true keeps arms free for the walk swing)
// An emotion = expression + posture (lean, shoulders, head pose, arm rest, breathing) + mood (blink/gaze/tremble). Transitions take 0.3-0.4 s with spring overshoot.
import { clamp, lerp, sstep, EASE, hash, noise1 } from './motion.js';
import { Actor, MOODS, applyGest, applyTimeline } from './acting.js';

// ---- posture = whole-body attitude. lean(deg,+fwd) shrug(0..1) hp(head pitch,+down) hr(head roll) hy(head yaw bias) twist sway chest(0..1 puff) arms rest {f,o,b} per side ----
const AR = (f, o, b) => ({ f, o, b });
export const POSTURES = {
  relaxed:  { lean: 0,  shrug: 0,    hp: 0,   hr: 0,  hy: 0, twist: 0, sway: 0, breath: 1.0, rate: 1.4, arms: [AR(3, 9, 10), AR(3, 9, 10)] },
  proud:    { lean: -4, shrug: -0.3, hp: -5,  hr: 0,  hy: 0, twist: 0, sway: 0, breath: 1.3, rate: 1.3, arms: [AR(2, 14, 12), AR(2, 14, 12)] },
  tense:    { lean: 2,  shrug: 0.6,  hp: -2,  hr: 0,  hy: 0, twist: 0, sway: 0, breath: 1.2, rate: 2.2, arms: [AR(10, 5, 28), AR(10, 5, 28)] },
  cower:    { lean: 9,  shrug: 1.0,  hp: 8,   hr: 4,  hy: 0, twist: 4, sway: 0, breath: 2.0, rate: 3.6, arms: [AR(38, 12, 78), AR(34, 10, 82)] },
  sad:      { lean: 8,  shrug: -0.3, hp: 14,  hr: 5,  hy: 0, twist: 0, sway: 2, breath: 0.9, rate: 1.0, arms: [AR(-2, 4, 4), AR(-2, 4, 4)] },
  tired:    { lean: 7,  shrug: -0.4, hp: 10,  hr: 3,  hy: 0, twist: 0, sway: 3, breath: 1.1, rate: 1.0, arms: [AR(-3, 3, 5), AR(-3, 3, 5)] },
  angry:    { lean: 5,  shrug: 0.8,  hp: -6,  hr: 0,  hy: 0, twist: 0, sway: 0, breath: 1.6, rate: 2.6, arms: [AR(12, 6, 58), AR(12, 6, 58)] },
  shy:      { lean: 4,  shrug: 0.5,  hp: 8,   hr: 7,  hy: 0, twist: 6, sway: 0, breath: 1.0, rate: 1.6, arms: [AR(24, 8, 50), AR(24, 8, 50)] },
  curious:  { lean: 6,  shrug: 0.1,  hp: 2,   hr: 8,  hy: 0, twist: 3, sway: 0, breath: 1.1, rate: 1.7, arms: [AR(6, 8, 16), AR(6, 8, 16)] },
  disgust:  { lean: -7, shrug: 0.4,  hp: -4,  hr: -3, hy: 0, twist: -5, sway: 0, breath: 1.0, rate: 1.6, arms: [AR(14, 14, 30), AR(8, 8, 20)] },
  joy:      { lean: -2, shrug: -0.2, hp: -4,  hr: 3,  hy: 0, twist: 0, sway: 0, breath: 1.5, rate: 2.0, arms: [AR(8, 22, 24), AR(8, 22, 24)] },
  shock:    { lean: -9, shrug: 0.9,  hp: -3,  hr: 0,  hy: 0, twist: 0, sway: 0, breath: 2.2, rate: 3.0, arms: [AR(20, 18, 38), AR(20, 18, 38)] },
  defeated: { lean: 12, shrug: -0.6, hp: 18,  hr: 4,  hy: 0, twist: 0, sway: 3, breath: 0.8, rate: 0.9, arms: [AR(-4, 2, 2), AR(-4, 2, 2)] },
  sneaky:   { lean: 8,  shrug: 0.4,  hp: 4,   hr: 2,  hy: 0, twist: 6, sway: 0, breath: 0.8, rate: 1.2, arms: [AR(8, 5, 22), AR(8, 5, 22)] },
  alert:    { lean: 1,  shrug: 0.4,  hp: -1,  hr: 0,  hy: 0, twist: 0, sway: 0, breath: 1.3, rate: 2.0, arms: [AR(6, 6, 18), AR(6, 6, 18)] },
  // v9
  excited:  { lean: -3, shrug: -0.1, hp: -5,  hr: 4,  hy: 0, twist: 0, sway: 0, breath: 1.7, rate: 2.4, arms: [AR(10, 30, 34), AR(10, 30, 34)] },
  shout:    { lean: 6, shrug: 0.5,  hp: -8,  hr: 0,  hy: 0, twist: 0, sway: 0, breath: 1.9, rate: 2.8, arms: [AR(14, 20, 52), AR(14, 20, 52)] },
  cheeky:   { lean: -1, shrug: 0.1, hp: -3,  hr: 9,  hy: 0, twist: 4, sway: 1, breath: 1.2, rate: 1.8, arms: [AR(8, 24, 30), AR(4, 10, 14)] },
  bossy:    { lean: -5, shrug: -0.2, hp: -7, hr: 2,  hy: 0, twist: 0, sway: 0, breath: 1.3, rate: 1.5, arms: [AR(6, 34, 46), AR(6, 34, 46)] },
  sing:     { lean: -3, shrug: -0.3, hp: -6, hr: 5,  hy: 0, twist: 0, sway: 3, breath: 1.7, rate: 1.8, arms: [AR(10, 26, 26), AR(10, 26, 26)] },
  sulk:     { lean: 7,  shrug: 0.2,  hp: 9,  hr: -3, hy: 0, twist: 4, sway: 0, breath: 1.0, rate: 1.4, arms: [AR(26, 6, 60), AR(26, 6, 60)] },
  snooty:   { lean: -8, shrug: -0.4, hp: -9, hr: 4,  hy: 0, twist: 4, sway: 0, breath: 1.2, rate: 1.3, arms: [AR(10, 10, 40), AR(10, 10, 40)] },
  bored:    { lean: 4,  shrug: -0.3, hp: 6,  hr: 6,  hy: 0, twist: 3, sway: 2, breath: 1.0, rate: 1.0, arms: [AR(0, 4, 8), AR(0, 4, 8)] },
};
// ---- BODY LANGUAGE per posture: shoulders (shL/shR lift -1..1), elbows (elbowL/R flare 0..1, used by IK gestures), chest (expansion -1..1), wrist {flex deg}. Blended with the posture, scaled by intensity. ----
const BODY_LANGUAGE = {
  relaxed: {}, proud: { shL: -0.15, shR: -0.15, elbowL: 0.25, elbowR: 0.25, chest: 0.7 }, tense: { shL: 0.5, shR: 0.5, elbowL: 0.1, elbowR: 0.1, chest: 0.1 },
  cower: { shL: 1, shR: 1, chest: -0.6, wrist: -25 }, sad: { shL: -0.4, shR: -0.4, chest: -0.4, wrist: -30 }, tired: { shL: -0.3, shR: -0.3, chest: -0.3, wrist: -20 },
  angry: { shL: 0.8, shR: 0.8, elbowL: 0.6, elbowR: 0.6, chest: 0.5, wrist: 10 }, shy: { shL: 0.4, shR: 0.4, chest: -0.2, wrist: -10 }, curious: { shL: 0.1, elbowL: 0.1 },
  disgust: { shL: 0.5, shR: 0.2, chest: -0.3 }, joy: { shL: -0.1, shR: -0.1, elbowL: 0.5, elbowR: 0.5, chest: 0.6 }, shock: { shL: 0.9, shR: 0.9, chest: 0.6, elbowL: 0.4, elbowR: 0.4 },
  defeated: { shL: -0.6, shR: -0.6, chest: -0.7, wrist: -35 }, sneaky: { shL: 0.3, shR: 0.3, chest: -0.2 }, alert: { shL: 0.3, shR: 0.3, chest: 0.2 },
  excited: { shL: -0.1, shR: -0.1, elbowL: 0.8, elbowR: 0.8, chest: 0.8, wrist: 5 }, shout: { shL: 0.7, shR: 0.7, elbowL: 0.7, elbowR: 0.7, chest: 0.9 }, cheeky: { shL: 0.2, shR: -0.1, elbowL: 0.5, elbowR: 0.3, chest: 0.3 },
  bossy: { shL: -0.1, shR: -0.1, elbowL: 0.8, elbowR: 0.8, chest: 0.8 }, sing: { shL: -0.2, shR: -0.2, elbowL: 0.5, elbowR: 0.5, chest: 0.9 }, sulk: { shL: 0.2, shR: 0.2, chest: -0.3 },
  snooty: { shL: -0.3, shR: -0.3, chest: 0.6 }, bored: { shL: -0.4, shR: -0.4, chest: -0.3 },
};
for (const k in BODY_LANGUAGE) POSTURES[k].bl = BODY_LANGUAGE[k];
// ---- emotion -> expression + posture + mood + typical gestures (auto-gestures pick from these) ----
export const EMOTIONS = {
  neutral:   { expr: 'neutral',   post: 'relaxed',  mood: 'calm',  g: ['hips', 'open', 'cross'] },
  calm:      { expr: 'calm',      post: 'relaxed',  mood: 'calm',  g: ['hips', 'open', 'chin'] },
  happy:     { expr: 'smile',     post: 'joy',      mood: 'calm',  g: ['open', 'chest', 'hips'] },
  joy:       { expr: 'joy',       post: 'joy',      mood: 'calm',  g: ['open', 'chest', 'fist'] },
  laugh:     { expr: 'laugh',     post: 'joy',      mood: 'calm',  g: ['chest', 'open'] },
  love:      { expr: 'love',      post: 'shy',      mood: 'calm',  g: ['heart', 'clasp'] },
  worried:   { expr: 'worried',   post: 'tense',    mood: 'tense', g: ['chin', 'neckBack', 'clasp', 'mouth'] },
  nervous:   { expr: 'nervous',   post: 'tense',    mood: 'tense', g: ['neckBack', 'clasp', 'mouth', 'chin'] },
  afraid:    { expr: 'scared',    post: 'cower',    mood: 'afraid', g: ['chest', 'mouth', 'shield'] },
  terrified: { expr: 'terrified', post: 'cower',    mood: 'afraid', g: ['shield', 'mouth', 'chest'] },
  panic:     { expr: 'panic',     post: 'cower',    mood: 'afraid', g: ['shield', 'fist', 'mouth'] },
  shock:     { expr: 'shock',     post: 'shock',    mood: 'alert', g: ['mouth', 'chest', 'shield'] },
  sad:       { expr: 'sad',       post: 'sad',      mood: 'sad',   g: ['eyes', 'chest', 'brow'] },
  cry:       { expr: 'cry',       post: 'sad',      mood: 'sad',   g: ['eyes', 'mouth', 'chest'] },
  grief:     { expr: 'grief',     post: 'defeated', mood: 'sad',   g: ['eyes', 'heart', 'mouth'] },
  tired:     { expr: 'tired',     post: 'tired',    mood: 'tired', g: ['brow', 'eyes', 'neckBack'] },
  angry:     { expr: 'angry',     post: 'angry',    mood: 'angry', g: ['fist', 'point', 'hips'] },
  stern:     { expr: 'stern',     post: 'proud',    mood: 'alert', g: ['cross', 'hips', 'point'] },
  suspicious:{ expr: 'suspicious',post: 'alert',    mood: 'alert', g: ['chin', 'cross', 'mouth'] },
  curious:   { expr: 'curious',   post: 'curious',  mood: 'alert', g: ['chin', 'reach', 'point'] },
  pensive:   { expr: 'pensive',   post: 'curious',  mood: 'calm',  g: ['chin', 'mouth', 'brow'] },
  relief:    { expr: 'relief',    post: 'relaxed',  mood: 'calm',  g: ['brow', 'chest', 'open'] },
  hopeful:   { expr: 'hopeful',   post: 'curious',  mood: 'calm',  g: ['heart', 'clasp', 'open'] },
  proud:     { expr: 'proud',     post: 'proud',    mood: 'calm',  g: ['hips', 'chest', 'cross'] },
  shy:       { expr: 'embarrassed', post: 'shy',    mood: 'tense', g: ['neckBack', 'clasp', 'mouth'] },
  disgust:   { expr: 'disgust',   post: 'disgust',  mood: 'alert', g: ['mouth', 'shield'] },
  evil:      { expr: 'evil',      post: 'proud',    mood: 'sneaky', g: ['cross', 'chin', 'open'] },
  sneaky:    { expr: 'creep',     post: 'sneaky',   mood: 'sneaky', g: ['chin', 'mouth'] },
  defeated:  { expr: 'sad',       post: 'defeated', mood: 'sad',   g: ['brow', 'eyes'] },
  sleepy:    { expr: 'sleepy',    post: 'tired',    mood: 'tired', g: ['eyes', 'brow'] },
  determined:{ expr: 'determined',post: 'proud',    mood: 'alert', g: ['fist', 'hips'] },
  // v9 (emotion names for beats: {t, emo:'excited'}). expr = face, post = whole-body attitude, g = idle gestures, sg = SPEAKING gestures (dialogue picks from these on stressed syllables)
  excited:   { expr: 'excited',   post: 'excited',  mood: 'alert', g: ['wide', 'fistPump', 'handsUp', 'open'] },
  shout:     { expr: 'shout',     post: 'shout',    mood: 'angry', g: ['chop', 'point', 'fist'] },
  angry_shout:{ expr: 'angry_shout', post: 'shout', mood: 'angry', g: ['chop', 'fist', 'point'] },
  cheeky:    { expr: 'cheeky',    post: 'cheeky',   mood: 'calm',  g: ['thumbsUp', 'hips', 'open'] },
  naughty:   { expr: 'naughty',   post: 'sneaky',   mood: 'sneaky', g: ['shush', 'chin', 'pocket'] },
  bossy:     { expr: 'bossy',     post: 'bossy',    mood: 'alert', g: ['point', 'hips', 'wag', 'cross'] },
  singing:   { expr: 'sing_aah',  post: 'sing',     mood: 'calm',  g: ['wide', 'heart', 'handsUp', 'open'] },
  cheer:     { expr: 'cheer',     post: 'excited',  mood: 'calm',  g: ['handsUp', 'fistPump', 'wave'] },
  proud_laugh:{ expr: 'laugh_big',post: 'proud',    mood: 'calm',  g: ['hips', 'chest', 'open'] },
  laugh_big: { expr: 'laugh_big', post: 'joy',      mood: 'calm',  g: ['chest', 'open', 'clap'] },
  sulk:      { expr: 'sulk',      post: 'sulk',     mood: 'sad',   g: ['cross', 'eyes'] },
  pout:      { expr: 'pout',      post: 'sulk',     mood: 'sad',   g: ['cross', 'neckBack'] },
  surprised_happy: { expr: 'double_take', post: 'excited', mood: 'alert', g: ['mouth', 'open', 'handsUp'] },
  evil_laugh:{ expr: 'evil_laugh',post: 'proud',    mood: 'sneaky', g: ['cross', 'chin', 'wide'] },
  bored:     { expr: 'bored',     post: 'bored',    mood: 'tired', g: ['chin', 'brow', 'neckBack'] },
  dizzy:     { expr: 'dizzy',     post: 'tired',    mood: 'tired', g: ['brow', 'eyes'] },
  shy_smile: { expr: 'shy_smile', post: 'shy',      mood: 'tense', g: ['neckBack', 'clasp'] },
  snooty:    { expr: 'snooty',    post: 'snooty',   mood: 'alert', g: ['cross', 'chin', 'wag'] },
  tearful_smile: { expr: 'tearful_smile', post: 'shy', mood: 'sad', g: ['eyes', 'heart'] },
  determined_grin: { expr: 'determined_grin', post: 'proud', mood: 'alert', g: ['fist', 'fistPump', 'hips'] },
  innocent:  { expr: 'innocent',  post: 'shy',      mood: 'calm',  g: ['clasp', 'heart', 'palmUp'] },
  adoring:   { expr: 'adoring',   post: 'shy',      mood: 'calm',  g: ['heart', 'heartBoth', 'clasp'] },
  jealous:   { expr: 'jealous',   post: 'tense',    mood: 'alert', g: ['cross', 'chin'] },
  gloat:     { expr: 'gloat',     post: 'proud',    mood: 'sneaky', g: ['hips', 'cross', 'wag'] },
  smirk:     { expr: 'smirk',     post: 'cheeky',   mood: 'calm',  g: ['hips', 'chin'] },
  yawn:      { expr: 'yawn',      post: 'tired',    mood: 'tired', g: ['brow', 'neckBack'] },
};
const SPEAK_DEFAULT = ['palmUp', 'open', 'chop', 'wide', 'point', 'heart', 'shrugPalms', 'count', 'wag'];
const SPEAK = {   // what hands do WHILE TALKING in each emotion (stress-synchronised)
  happy: ['open', 'wide', 'palmUp', 'heart', 'fistPump'], joy: ['wide', 'open', 'palmUp', 'handsUp'], laugh: ['open', 'chest', 'clap'], excited: ['wide', 'fistPump', 'handsUp', 'palmUp', 'open'], cheer: ['handsUp', 'fistPump', 'wave', 'wide'],
  angry: ['chop', 'point', 'wag', 'count'], shout: ['chop', 'point', 'fistPump', 'wag'], stern: ['point', 'chop', 'count', 'wag'], bossy: ['point', 'wag', 'chop', 'count'],
  sad: ['palmUp', 'heart', 'shrugPalms'], cry: ['palmUp', 'heart'], afraid: ['shield', 'palmUp', 'handsUp'], terrified: ['shield', 'handsUp', 'palmUp'], panic: ['handsUp', 'shield', 'palmUp'],
  love: ['heart', 'heartBoth', 'open'], adoring: ['heart', 'heartBoth', 'palmUp'], proud: ['open', 'chest', 'fistPump', 'palmUp'], determined: ['fistPump', 'chop', 'count'], curious: ['palmUp', 'count', 'point', 'open'],
  suspicious: ['palmUp', 'point', 'count'], evil: ['wide', 'wag', 'open'], naughty: ['palmUp', 'wag', 'shrugPalms'], cheeky: ['thumbsUp', 'palmUp', 'wag', 'open'], singing: ['wide', 'heart', 'handsUp', 'open'], shy: ['palmUp', 'heart'], worried: ['palmUp', 'shrugPalms', 'heart'],
};
// ---- spring dynamics: deterministic (simulated from t=0 and cached) so random-access stills match the video ----
class Dyn {
  constructor(n, freq = 4.5, zeta = 0.55) { this.n = n; this.w = 2 * Math.PI * freq; this.z = zeta; this.t = 0; this.x = new Array(n).fill(0); this.v = new Array(n).fill(0); this.cache = []; this.init = false; }
  get(t, target) {
    const dt = 1 / 60, N = Math.max(0, Math.round(t * 60));
    if (!this.init) { this.x = target(0).slice(); this.v = this.x.map(() => 0); this.cache = [this.x.slice()]; this.init = true; }
    while (this.cache.length - 1 < N) { const k = (this.cache.length) * dt, tg = target(k); for (let i = 0; i < this.n; i++) { const a = this.w * this.w * (tg[i] - this.x[i]) - 2 * this.z * this.w * this.v[i]; this.v[i] += a * dt; this.x[i] += this.v[i] * dt; } this.cache.push(this.x.slice()); }
    return this.cache[N];
  }
}
// accent = an impulse at the START of a beat (decays in ~0.3 s; the springs make it overshoot): [lean, shrug, headPitch, headRoll, headYaw, twist]
const ACCENT = { shock: [-5, 0.6, -9, 3, 0, 0], afraid: [-4, 0.5, -7, 3, 0, 0], terrified: [-6, 0.7, -10, 4, 0, 0], panic: [-6, 0.8, -10, 5, 0, 0], angry: [4, 0.3, 3, 0, 0, 0], stern: [2, 0.2, 2, 0, 0, 0], determined: [3, 0.2, 2, 0, 0, 0], sad: [2, -0.5, 10, 4, 0, 0], cry: [3, -0.6, 12, 4, 0, 0], grief: [4, -0.7, 14, 5, 0, 0], defeated: [4, -0.7, 12, 3, 0, 0], happy: [-2, -0.3, -6, 5, 0, 0], joy: [-3, -0.4, -9, 6, 0, 0], laugh: [-3, -0.5, -10, 7, 0, 0], proud: [-3, -0.4, -6, 0, 0, 0], relief: [3, -0.7, 5, 2, 0, 0], worried: [1, 0.3, 3, 4, 0, 0], nervous: [1, 0.4, 3, 5, 0, 0], curious: [3, 0.1, 2, 9, 0, 2], pensive: [2, 0, 5, 6, 0, 2], suspicious: [1, 0.1, 0, -5, 0, 3], hopeful: [1, -0.2, -3, 4, 0, 0], love: [1, -0.2, 3, 6, 0, 0], shy: [3, 0.3, 8, 7, 0, 4], disgust: [-5, 0.4, -4, -3, 0, -5] };
Object.assign(ACCENT, { excited: [-3, 0.3, -7, 4, 0, 0], shout: [5, 0.6, -6, 0, 0, 0], cheeky: [-1, 0.2, -3, 6, 0, 3], bossy: [-3, 0.3, -5, 2, 0, 0], singing: [-2, 0.2, -5, 4, 0, 0], cheer: [-4, 0.4, -9, 4, 0, 0], evil_laugh: [-3, 0.4, -6, 4, 0, 0], sulk: [4, 0.4, 7, -3, 0, 3], laugh_big: [-3, 0.3, -9, 5, 0, 0] });
const NOBLINK = new Set(['shock', 'afraid', 'terrified', 'panic', 'angry', 'stern', 'determined']);   // these stare; everything else blinks when the feeling changes
const PK = ['lean', 'shrug', 'hp', 'hr', 'hy', 'twist', 'sway', 'breath', 'rate'];
// walk styles (applied automatically while walking, chosen from the current emotion's posture; override with at(t,{walkStyle:'happy'}))
export const WALK_STYLES = { normal: {}, tired: { lean: 8, armAmp: 0.5, bounce: -0.3, head: { pitch: 12 }, hipSway: 0.7 }, proud: { lean: -3, armAmp: 1.15, bounce: 0.25, head: { pitch: -4 }, hipSway: 1.1 }, afraid: { lean: 6, armAmp: 0.55, head: { pitch: 6 }, pelDrop: 0.05, hipSway: 0.8 }, happy: { bounce: 1.0, armAmp: 1.4, hipSway: 1.2, head: { pitch: -3 } }, angry: { lean: 5, armAmp: 1.3, bounce: 0.1, hipSway: 1.15, head: { pitch: -4 } }, sneaky: { lean: 10, armAmp: 0.3, pelDrop: 0.14, hipSway: 0.7, head: { pitch: 4 } }, sad: { lean: 7, armAmp: 0.45, bounce: -0.4, head: { pitch: 14 }, hipSway: 0.6 } };
const POST2WALK = { relaxed: 'normal', proud: 'proud', tense: 'normal', cower: 'afraid', sad: 'sad', tired: 'tired', angry: 'angry', shy: 'normal', curious: 'normal', disgust: 'normal', joy: 'happy', shock: 'afraid', defeated: 'sad', sneaky: 'sneaky', alert: 'normal', excited: 'happy', shout: 'angry', cheeky: 'happy', bossy: 'proud', sing: 'happy', sulk: 'sad', snooty: 'proud', bored: 'tired' };
export class Performer {
  // o.energy: 0.5 calm/subtle .. 1 normal .. 1.5-1.8 HIGH ENERGY (faster, bigger, springier, more gestures, bouncier walk)
  constructor(seed = 1, o = {}) { this.seed = seed; this.energy = o.energy ?? 1; const e = this.energy; this.actor = new Actor(seed, { mood: o.mood || 'calm' }); this.list = [{ t: 0, emo: o.emo || 'neutral' }]; this.dyn = new Dyn(6, (o.freq ?? 4.2) * (0.8 + 0.25 * e), clamp(o.zeta ?? (0.55 - 0.12 * (e - 1)), 0.3, 0.75)); this.trans = (o.trans ?? 0.35) / (0.65 + 0.35 * e); this.auto = o.auto ?? true; this.noCover = o.noCover ?? false; this.intensity = (o.intensity ?? 1) * (0.75 + 0.3 * this.energy); this.gaze = null; this._moodName = null; }
  beats(list) { this.list = list.slice().sort((a, b) => a.t - b.t); this.dyn = new Dyn(6, this.dyn.w / (2 * Math.PI), this.dyn.z); return this; }
  _state(t) {                                              // current + previous emotion and blend 0..1
    const L = this.list; let i = 0; while (i < L.length - 1 && t >= L[i + 1].t) i++; const cur = L[i], nxt = L[i + 1]; let a = cur, b = cur, k = 0;
    if (nxt) { const tr = nxt.trans ?? this.trans, u = clamp((t - (nxt.t - tr)) / tr, 0, 1); if (u > 0) { a = cur; b = nxt; k = EASE.inOut(u); } }
    return { a, b, k, cur, i };
  }
  _post(name) { return POSTURES[(EMOTIONS[name] || EMOTIONS.neutral).post] || POSTURES.relaxed; }
  _targets(t) {                                            // pure function of t: values the springs chase
    const { a, b, k } = this._state(t), pa = this._post(a.emo), pb = this._post(b.emo), I = this.intensity * ((a.int ?? 1) * (1 - k) + (b.int ?? 1) * k);
    const g = (key) => lerp(pa[key], pb[key], k) * (key === 'breath' || key === 'rate' ? 1 : I);
    const out = [g('lean'), g('shrug'), g('hp'), g('hr'), g('hy'), g('twist')];
    const cur = this._state(t).cur, dt = t - cur.t, ac = ACCENT[cur.emo];
    if (ac && dt >= 0 && dt < 1.2) { const env = Math.exp(-dt / 0.2) * this.energy * (cur.accent ?? 1) * (cur.t === 0 ? 0 : 1); for (let i = 0; i < 6; i++) out[i] += ac[i] * env; }
    return out;
  }
  at(t, o = {}) {
    const { a, b, k, cur } = this._state(t), ea = EMOTIONS[a.emo] || EMOTIONS.neutral, eb = EMOTIONS[b.emo] || EMOTIONS.neutral, pa = this._post(a.emo), pb = this._post(b.emo);
    const mood = (k > 0.5 ? eb : ea).mood; if (mood !== this._moodName) { this.actor.setMood(mood); this._moodName = mood; }
    const sp = this.dyn.get(t, (tt) => this._targets(tt)); const life = this.actor.life(t, cur.gaze || (k > 0.5 ? b.gaze : a.gaze) || this.gaze);
    const E = this.energy, ls = 0.7 + 0.5 * E; life.head.yaw *= ls; life.head.pitch *= ls; life.head.roll *= ls; life.lean *= ls; life.twist *= ls;
    { const dtb = t - cur.t; if (cur.t > 0 && dtb > 0.04 && dtb < 0.24 && !NOBLINK.has(cur.emo)) life.blink = Math.max(life.blink, dtb < 0.1 ? sstep(0.04, 0.1, dtb) : 1 - sstep(0.1, 0.24, dtb)); }   // blink on every change of feeling
    life.fx.asym = (life.fx.asym || 0) + 0.12 * noise1(t * 0.5 + 40, this.seed);                                                                                      // faces are never perfectly symmetric
    const pose = { expr: ea.expr, expr2: eb.expr, mix: k, t, look: life.look, blink: life.blink, fx: life.fx, exScale: 0.85 + 0.2 * E };
    { const kA = a.lookAt ? 1 : 0, kB = b.lookAt ? 1 : 0, kk = lerp(kA, kB, k), tgt = kB > 0.0 ? b.lookAt : a.lookAt; if (kk > 0.001 && tgt) pose.lookAt = { w: (typeof tgt === 'function' ? tgt(t) : tgt).clone(), k: kk * (cur.lookK ?? 1) }; }
    pose.lean = sp[0] + life.lean; pose.shrug = sp[1] + life.shrug; pose.head = { pitch: sp[2] + life.head.pitch, roll: sp[3] + life.head.roll, yaw: sp[4] + life.head.yaw };
    pose.twist = sp[5] + life.twist; pose.sway = lerp(pa.sway, pb.sway, k) + life.sway; pose.breath = lerp(pa.breath, pb.breath, k); pose.breathRate = lerp(pa.rate, pb.rate, k) + (life.breathRate - 1.4);
    if (!o.walking) { pose.armL = lerpArm(pa.arms[0], pb.arms[0], k); pose.armR = lerpArm(pa.arms[1], pb.arms[1], k); }
    { const A = pa.bl || {}, Bb = pb.bl || {}, I2 = this.intensity * (0.8 + 0.3 * E), bk = (key) => lerp(A[key] || 0, Bb[key] || 0, k) * I2, wr = bk('wrist');
      pose.shL = bk('shL') + 0.12 * noise1(t * 0.7 + 3, this.seed); pose.shR = bk('shR') + 0.12 * noise1(t * 0.7 + 9, this.seed); pose.elbowL = bk('elbowL'); pose.elbowR = bk('elbowR'); pose.chest = bk('chest'); pose.wristL = { flex: wr }; pose.wristR = { flex: wr }; }
    if (o.walking) { pose.lean = (pose.lean || 0) * 0.6; const ws = WALK_STYLES[o.walkStyle || POST2WALK[(k > 0.5 ? eb : ea).post] || 'normal'] || {}, sc2 = 0.6 + 0.4 * E;
      pose.bounce = ((ws.bounce ?? 0) + 0.3 * (E - 1)) ; pose.armAmp = (ws.armAmp ?? 1) * (0.8 + 0.2 * E); pose.hipSway = ws.hipSway ?? 1; pose.lean = (pose.lean || 0) + (ws.lean || 0) * sc2; pose.head.pitch += (ws.head ? ws.head.pitch : 0) * sc2; if (ws.pelDrop) pose.pelDrop = ws.pelDrop; }
    // hands: manual gestures (beat.g = [[dt,name,hand,in,hold,out],...]) else automatic mood-driven ones. Skipped when handsFree === false (holding props, hands on table...)
    if (o.handsFree !== false && !o.walking) {
      const trem = (this.actor.mood.tremble || 0);
      if (cur.g) applyTimeline(pose, cur.g.map(([dt, n, h, di, ho, dout]) => [cur.t + dt, n, h, di, ho, dout]), t, trem);
      else if (this.auto) this._auto(pose, t, ea, trem);
      pose.gripL = pose.gripL || { curl: 0.3 + 0.1 * trem, thumb: 0.35, wiggle: trem * 0.8 }; pose.gripR = pose.gripR || { curl: 0.3 + 0.1 * trem, thumb: 0.35, wiggle: trem * 0.8 };
    }
    return pose;
  }
  // automatic gesture rhythm: every 2.4-5 s one hand does a mood-appropriate gesture (deterministic)
  _auto(pose, t, emo, trem) {
    const cyc = 3.4 / this.energy, n = Math.floor(t / cyc + this.seed * 0.37), t0 = (n - this.seed * 0.37) * cyc + hash(n * 1.7 + this.seed) * 0.8;
    const q = hash(n * 3.1 + this.seed); if (q < 0.18) return;                              // some beats: no gesture (stillness reads as thought)
    let list = emo.g || ['hips']; if (this.noCover) { list = list.filter((q) => !FACE_COVER.has(q)); if (!list.length) list = ['hips', 'clasp']; } const name = list[Math.floor(hash(n * 5.3 + this.seed) * list.length) % list.length], hand = hash(n * 2.9 + this.seed) < 0.5 ? 'L' : 'R';
    const din = 0.35 / (0.7 + 0.3 * this.energy), hold = (0.9 + hash(n * 9.1) * 1.2) / (0.7 + 0.3 * this.energy), dout = 0.5 / (0.7 + 0.3 * this.energy);
    applyTimeline(pose, [[t0, name, hand, din, hold, dout]], t, trem);
  }
}
export const FACE_COVER = new Set(['mouth', 'eyes', 'brow', 'chin', 'facepalm', 'shush', 'scratchHead']);   // gestures that put a hand in front of the face when seen from a front camera: dropped in dialogue scenes unless {faceCover:true}
export const speakList = (emo, keepCover = false) => { const l = SPEAK[emo] || SPEAK_DEFAULT, f = keepCover ? l : l.filter((n) => !FACE_COVER.has(n)); return f.length ? f : ['open', 'palmUp']; };
const lerpArm = (a, b, k) => ({ f: lerp(a.f, b.f, k), o: lerp(a.o, b.o, k), b: lerp(a.b, b.b, k) });
