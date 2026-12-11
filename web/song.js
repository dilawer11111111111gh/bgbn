// song.js v9 : SONGS & DANCE.  Beat clock + singing/dancing performance + beat-locked camera cuts (calm: hard cuts on the bar line, no wobble).
//   const clock = new BeatClock({ bpm: 100, offset: 0.4 })            // or new BeatClock({ beats: json.beats, bpm: json.bpm })   (tools/beats.cjs output)
//   clock.beat(t)  -> continuous beat number (0,1,2,...).  clock.t(beat) -> time.
//   songPose(name, t, {clock, sections, slotIndex, n, singing, energy}) -> pose additions (dance moves, mirrored per slot)
//   planSong(cine, S, o) -> camera plan: wide / lead close-up / group / low angle, cuts snapped to beats.
import { danceAt, DANCE_FOR, DANCES } from './dance.js';
import { T as CT } from './cine.js';
import { hash } from './motion.js';
export class BeatClock {
  constructor(o = {}) { this.bpm = o.bpm || 100; this.off = o.offset ?? 0; this.beats = o.beats && o.beats.length > 3 ? o.beats : null; this.spb = 60 / this.bpm; if (this.beats) { const d = this.beats.slice(1).map((b, i) => b - this.beats[i]).sort((a, b) => a - b); this.spb = d[Math.floor(d.length / 2)] || this.spb; this.bpm = 60 / this.spb; } }
  beat(t) { const B = this.beats; if (!B) return (t - this.off) / this.spb; if (t <= B[0]) return (t - B[0]) / this.spb; const n = B.length - 1; if (t >= B[n]) return n + (t - B[n]) / this.spb; let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (B[m] <= t) lo = m; else hi = m; } return lo + (t - B[lo]) / (B[hi] - B[lo]); }
  t(beat) { const B = this.beats; if (!B) return this.off + beat * this.spb; if (beat <= 0) return B[0] + beat * this.spb; const n = B.length - 1; if (beat >= n) return B[n] + (beat - n) * this.spb; const i = Math.floor(beat); return B[i] + (beat - i) * (B[i + 1] - B[i]); }
  snap(t, grid = 1) { return this.t(Math.round(this.beat(t) / grid) * grid); }
}
// sections: [{t0, t1?, kind:'verse'|'chorus'|'bridge'|'intro'|'outro', dance?:name, energy?:0.6..1.6}]   (scene-local seconds).  No sections -> one verse.
export function sectionAt(sections, t) { let s = sections[0]; for (const q of sections) if (t >= q.t0) s = q; return s; }
export const KIND = { intro: { dance: 'sway', energy: 0.8 }, verse: { dance: 'sway', energy: 0.9 }, pre: { dance: 'kidhop', energy: 1.0 }, chorus: { dance: 'bollywood', energy: 1.25 }, bridge: { dance: 'heart', energy: 0.9 }, outro: { dance: 'cheer', energy: 1.2 } };
export function songPose(name, t, o) {
  const sec = sectionAt(o.sections, t), kd = KIND[sec.kind] || KIND.verse, dn = (sec.who && sec.who[name]) || (o.singing && sec.singer ? sec.singer : null) || sec.dance || kd.dance, en = (sec.energy ?? kd.energy) * (o.energy ?? 1) * (o.singing ? 0.8 : 1);
  const lead = o.singing, side = (o.slotIndex % 2 ? -1 : 1), beat = o.clock.beat(t) + (o.slotIndex % 4 === 3 ? 0.0 : 0);   // same beat for everyone = synchronised; mirrored by side
  const d = danceAt(DANCES[dn] ? dn : 'sway', { beat, energy: en, side, seed: o.slotIndex });
  // singers keep one arm free for lyric gestures: soften arm travel while singing
  if (lead) { for (const k of ['armL', 'armR']) if (d[k]) d[k] = { f: d[k].f, o: 0.6 * d[k].o + 0.4 * 30, b: d[k].b }; d.jump = (d.jump || 0) * 0.5; }
  return { pose: d, dance: dn, section: sec };
}
// camera plan for a song scene.  S = { names, cast:{name:{P}}, lines:[{who,t0,t1}], dur, clock, sections, aspect, lead:[names] }
export function planSong(cine, S, o = {}) {
  const P = (n) => S.cast[n].P, names = S.names, asp = S.aspect ?? 1.7778, xs = names.map((n) => P(n).root.position.x), zs = names.map((n) => P(n).root.position.z);
  const spread = Math.max(...xs) - Math.min(...xs), depth = Math.max(...zs) - Math.min(...zs), cx = (Math.max(...xs) + Math.min(...xs)) / 2, cz = (Math.max(...zs) + Math.min(...zs)) / 2;
  const mid = CT.pt(cx, 1.05, cz), wideH = Math.max(3.4, (spread + 2.6) / asp), shake = o.shake ?? 0.02, calm = o.calm ?? true, shots = [];
  const wide = (t0, t1, k) => ({ t0, t1, rig: 'push', at: mid, size: [wideH * 1.06, wideH * (calm ? 0.99 : 0.9)], az: [k % 2 ? 7 : -7, k % 2 ? 4 : -4], el: [7, 7], fov: 30, shake, cut: true, ease: 'lin', focus: undefined });
  const low = (t0, t1, k) => ({ t0, t1, rig: 'push', at: mid, size: [wideH * 0.97, wideH * 0.92], az: [k % 2 ? 14 : -14, k % 2 ? 11 : -11], el: [-3, -3], fov: 30, shake, cut: true, ease: 'lin' });
  const single = (n, t0, t1, k, tight) => ({ t0, t1, rig: 'push', at: CT.mid(CT.face(P(n)), CT.chest(P(n)), tight ? 0.2 : 0.4), faceDir: CT.faceDir(P(n)), faceFollow: 0.6, size: tight ? [0.8, 0.76] : [1.3, 1.24], az: [k % 2 ? 10 : -10, k % 2 ? 8 : -8], el: [3, 3], fov: 30, shake, cut: true, ease: 'lin' });
  const group = (a, b, t0, t1, k) => { const A = P(a), B = P(b); return { t0, t1, rig: 'push', at: CT.mid(CT.chest(A), CT.chest(B)), size: [Math.max(2.2, (Math.abs(A.root.position.x - B.root.position.x) + 2.2) / asp) * 1.04, Math.max(2.2, (Math.abs(A.root.position.x - B.root.position.x) + 2.2) / asp)], az: [k % 2 ? 8 : -8, k % 2 ? 5 : -5], el: [5, 5], fov: 30, shake, cut: true, ease: 'lin' }; };
  const lead = S.lead && S.lead.length ? S.lead : [names[Math.floor(names.length / 2)]], bar = 4;                  // a cut every 4 beats in choruses, every 8 in verses
  let t = 0, k = 0; const cuts = [0];
  while (true) { const sec = sectionAt(S.sections, t), nb = (sec.kind === 'chorus' ? 4 : 8) * (sec.cutBeats ? sec.cutBeats / 4 : 1); const nt = S.clock.snap(t + nb * S.clock.spb, 1); if (nt >= S.dur - 0.5 || nt <= t + 0.5) break; cuts.push(nt); t = nt; k++; }
  cuts.push(S.dur); const lines = S.lines || [];
  for (let i = 0; i < cuts.length - 1; i++) { const t0 = cuts[i], t1 = cuts[i + 1], tm = (t0 + t1) / 2, sec = sectionAt(S.sections, tm), singer = (lines.find((l) => tm >= l.t0 && tm <= l.t1) || {}).who, kind = sec.kind;
    let sh; const r = hash(i * 3.3 + 1.1), pickLead = singer && lead.includes(singer) ? singer : lead[i % lead.length];
    if (i === 0 || kind === 'intro') sh = wide(t0, t1, i);
    else if (kind === 'chorus') sh = [wide, low, (a, b, c) => group(names[(i * 2) % names.length], names[(i * 2 + 1) % names.length], a, b, c), (a, b, c) => single(pickLead, a, b, c, false)][i % 4](t0, t1, i);
    else if (singer && r < 0.7) sh = single(singer, t0, t1, i, i % 3 === 0);
    else sh = i % 2 ? wide(t0, t1, i) : (names.length > 1 ? group(names[i % names.length], names[(i + 1) % names.length], t0, t1, i) : single(names[0], t0, t1, i, false));
    shots.push(sh); }
  shots[shots.length - 1] = { ...wide(cuts[cuts.length - 2], S.dur, 1), size: [wideH * 1.0, wideH * 1.08] };
  shots.forEach((s) => cine.shot(s.t0, s.t1, s)); return cine;
}
