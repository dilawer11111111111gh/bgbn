// dialogue.js v9 : the CARTOON-STUDIO dialogue system. Lip-sync (from the voice AUDIO) + speaking performance + listening performance + calm studio camera.
//   const D = new Dialogue({raza:{P:A}, beti:{P:B}, chacha:{P:C}}, [ {who:'raza', to:'beti', text:'...', t0:1, t1:3.2, emo:'happy', react:'curious'}, ... ],
//                          {audio: analysisJson /*tools/audio_analyze.cjs output, optional*/, lipEnergy: 1.25, speakScale: 1.15});
//   perfA.beats(D.beats('raza'));   per frame:  pose = D.apply('raza', t, {...place.pose, ...perfA.at(t,{walking, handsFree:!walking})}, {walking});   P.update(pose)
//   planDialogue(cine, D, {calm:true})  -> studio coverage: locked-off master / singles / over-the-shoulder with HARD CUTS, almost no camera movement (shake 0.02, 4% push).
//   Any number of speakers (2..8). line.to = who is being addressed (default: previous speaker / first other); everybody else listens and reacts (line.react).
import * as THREE from 'three';
import { LipSync } from './lipsync.js';
import { applyTimeline } from './acting.js';
import { EMOTIONS, speakList } from './perform.js';
import { T as CT } from './cine.js';
import { noise1, hash } from './motion.js';
export class Dialogue {
  constructor(cast, lines, o = {}) { this.cast = cast; this.lines = lines.slice().sort((a, b) => a.t0 - b.t0); this.lip = new LipSync({ energy: o.lipEnergy ?? 1.25 }); this.opt = o; this.names = Object.keys(cast);
    if (o.audio) this.lip.setAudio(o.audio); else if (o.envelope) this.lip.setEnvelope(o.envelope, o.envFps || 60);          // audio/envelope BEFORE the lines: alignment needs it
    this.lines.forEach((l, i) => { l.segLine = this.lip.line(l.who, l.text, l.t0, l.t1); if (!l.to) l.to = (this.lines[i - 1] && this.lines[i - 1].who !== l.who ? this.lines[i - 1].who : this.other(l.who)); }); }
  other(who) { return this.names.find((n) => n !== who) || who; }
  speaker(t) { return this.lip.who(t); }
  // Performer beats for one character: speaking = chosen emotion looking at the addressee; listening = reaction emotion looking at the speaker
  beats(name, base = []) {
    const out = base.slice();
    for (const l of this.lines) { const tgtTo = () => (l.to === 'cam' ? (this.opt.camPos ? this.opt.camPos() : new THREE.Vector3(0, 1.5, 9)) : this.cast[l.to].P.headWorld()), tgtMe = () => this.cast[l.who].P.headWorld();
      if (l.who === name) { out.push({ t: l.t0 - 0.2, emo: l.emo || 'calm', lookAt: tgtTo, accent: 1.2 }); out.push({ t: l.t1 + 0.15, emo: l.after || l.emo || 'calm', lookAt: tgtTo, accent: 0.5 }); }
      else out.push({ t: Math.min(l.t1 - 0.4, l.t0 + 0.5 + (l.reactDelay || 0.2) + 0.12 * this.names.indexOf(name)), emo: (l.reactTo && l.reactTo[name]) || l.react || 'calm', lookAt: tgtMe, accent: 0.8 }); }
    return out.sort((a, b) => a.t - b.t);
  }
  // pose additions: viseme, nods on stress, brow flashes, listener nods
  pose(name, t) {
    const p = { fx: {}, head: { pitch: 0, yaw: 0, roll: 0 } }, v = this.lip.at(name, t); if (v) p.viseme = v;
    for (const l of this.lines) { const L = l.segLine;
      if (l.who === name) { for (const st of L.stress) { const d = t - st; if (d > -0.02 && d < 0.4) { const e = Math.exp(-Math.max(0, d) / 0.12) * Math.sin(Math.min(1, (d + 0.02) / 0.06) * Math.PI / 2); p.head.pitch += 3.2 * e * (l.nod ?? 1); p.fx.brow = (p.fx.brow || 0) + 0.28 * e * (l.punch ?? 1); p.fx.browArc = (p.fx.browArc || 0) + 0.2 * e; p.fx.flare = (p.fx.flare || 0) + 0.25 * e; } }
        if (t > L.t0 && t < L.t1) { p.head.roll += 1.6 * noise1(t * 1.3, 3) * (l.sway ?? 1); p.head.yaw += 2.0 * noise1(t * 0.9 + 5, 4); } }
      else { const nodAt = [L.t1 - 0.1, L.t0 + (L.t1 - L.t0) * 0.45]; for (const n of nodAt) { const d = t - n; if (d > 0 && d < 0.6) p.head.pitch += 4.5 * Math.exp(-d / 0.2) * Math.sin(d * 11) * (l.listenNod ?? 1); } } }
    return p;
  }
  // one call per character per frame: merges speech + hand beats into the pose from place()/Performer
  apply(name, t, base, o = {}) { const dp = this.pose(name, t); if (dp.viseme) { base.viseme = dp.viseme; base.speakScale = o.speakScale ?? this.opt.speakScale ?? 1.15; } const h = base.head || {}; base.head = { pitch: (h.pitch || 0) + dp.head.pitch, yaw: (h.yaw || 0) + dp.head.yaw, roll: (h.roll || 0) + dp.head.roll }; base.fx = { ...(base.fx || {}) }; for (const k in dp.fx) base.fx[k] = (base.fx[k] || 0) + dp.fx[k]; if (!o.walking && o.gestures !== false) this.gestures(name, t, base); return base; }
  // hand beats while speaking: a gesture on every stressed syllable that is >= 0.85 s after the previous one, picked from the emotion's SPEAKING list; hands alternate; two-hand gestures use both.
  gestures(name, t, pose) {
    const cur = this.lines.find((l) => l.who === name && t >= l.t0 - 0.3 && t <= l.t1 + 0.3); if (!cur) return pose; const list = cur.sg || speakList(cur.emo || 'calm', !!(this.opt.faceCover || cur.faceCover)), keys = [];
    for (const l of this.lines) if (l.who === name) { let last = -9, n = 0; l.segLine.stress.forEach((st) => { if (st - last < 0.85) return; last = st; n++; const nm = list[Math.floor(hash(l.t0 * 3.7 + n * 1.9) * list.length)], hand = (n + Math.floor(l.t0)) % 2 ? 'L' : 'R';
      keys.push([st - 0.22, nm, hand, 0.2, 0.5 + 0.3 * hash(n + l.t0), 0.4]); }); }
    return applyTimeline(pose, keys, t, 0);
  }
}
// characters face each other at a distance (world positions on the ground)
export function faceEachOther(A, B, dist = 1.8, cx = 0, cz = 0, yaw = 0) { const dx = Math.cos(yaw), dz = Math.sin(yaw); A.root.position.set(cx - dx * dist / 2, A.root.position.y, cz - dz * dist / 2); B.root.position.set(cx + dx * dist / 2, B.root.position.y, cz + dz * dist / 2); A.root.rotation.y = Math.atan2(dx, dz); B.root.rotation.y = Math.atan2(-dx, -dz); }
const avg = (fns) => (t) => { const v = fns[0](t).clone(); for (let i = 1; i < fns.length; i++) v.add(fns[i](t)); return v.multiplyScalar(1 / fns.length); };
// v10: singles are shot from the PARTNER's side of the eyeline (face reads 3/4-front, Pixar style). AZK = 1 restores the v9 outer angle.
const AZK = (typeof location !== 'undefined' && new URLSearchParams(location.search).get('azk')) ? parseFloat(new URLSearchParams(location.search).get('azk')) : -0.75;
// ---- studio coverage: master shot, singles (180-degree rule), over-the-shoulder, reaction cut-aways, hard cuts. `moves` = dynamic shots for travel/reveal. calm (default) = nearly locked-off like a TV cartoon. ----
export function planDialogue(cine, D, o = {}) {
  const calm = o.calm ?? true, names = D.names, P = (n) => D.cast[n].P, L = D.lines, shots = [], shake = o.shake ?? (calm ? 0.02 : 0.12), push = calm ? 0.96 : 0.86;
  const mid = names.length === 2 ? CT.mid(CT.chest(P(names[0])), CT.chest(P(names[1]))) : avg(names.map((n) => CT.chest(P(n))));
  const xs = names.map((n) => ({ n, x: P(n).root.position.x })).sort((a, b) => a.x - b.x), side = {}; xs.forEach((q, i) => { side[q.n] = i < xs.length / 2 ? 1 : -1; });
  const spread = Math.max(...xs.map((q) => q.x)) - Math.min(...xs.map((q) => q.x)), asp = o.aspect ?? 0.5625, sz = o.twoShotSize ?? Math.max(o.minMaster ?? 3.0, (spread + 2.4) / asp), single = o.singleSize ?? 0.95;
  const faceShot = (name, t0, t1, tight, i) => ({ t0, t1, rig: 'push', at: CT.mid(CT.face(P(name)), CT.chest(P(name)), tight ? 0.15 : 0.35), faceDir: CT.faceDir(P(name)), faceFollow: names.length > 2 ? 0.5 : 1, size: tight ? [0.72, 0.72 * push] : [single, single * push], az: [side[name] * AZK * (24 + 4 * (i % 2)), side[name] * AZK * (calm ? 23 : 20)], el: [3, 3], fov: [30, calm ? 30 : 28], shake, cut: true, ease: 'lin' });
  const master = (t0, t1, wide) => ({ t0, t1, rig: 'push', at: mid, size: wide ? [sz * 1.1, sz * (calm ? 1.06 : 1)] : [sz, sz * (calm ? 0.96 : 0.88)], az: calm ? [-6, -6] : [-8, -4], el: [6, 6.5], fov: 30, shake, cut: true, ease: 'lin' });
  const moves = (o.moves || []).slice().sort((a, b) => a.t0 - b.t0), inMove = (t) => moves.find((m) => t >= m.t0 && t < m.t1);
  shots.push(master(Math.max(0, L[0].t0 - (o.lead ?? 1.4)), L[0].t0 + 0.6, true));
  L.forEach((l, i) => { const t0 = l.t0 + (i === 0 ? 0.6 : -0.15), t1 = (L[i + 1] ? L[i + 1].t0 - 0.15 : l.t1 + 0.6), dur = t1 - t0, om = l.to;
    if (inMove(t0)) return;
    if (i > 0 && L[i - 1].who !== l.who && (l.t0 - L[i - 1].t1) < 0.45 && i % 3 === 0) { shots.push(master(t0, t1, false)); return; }
    if (dur > 3.4 && l.react) { shots.push(faceShot(l.who, t0, t1 - 1.25, false, i)); shots.push({ ...faceShot(om, t1 - 1.25, t1, true, i + 1), react: true }); }
    else if (o.ots && names.length === 2 && dur > 2.6 && i % 2) shots.push({ ...faceShot(l.who, t0, t1, false, i), rig: 'ots', from: CT.head(P(om)), at: CT.face(P(l.who)), side: side[l.who], size: undefined });   // over-the-shoulder is OFF by default (the listener's hair fills a third of the frame at 30 deg fov); planDialogue(cine, D, {ots:true}) to try it
    else shots.push(faceShot(l.who, t0, t1, l.intense || false, i)); });
  const last = L[L.length - 1]; shots.push(master(last.t1 + 0.4, last.t1 + 2.6, true));
  for (const m of moves) shots.push({ ...m, cut: m.cut ?? false });
  shots.sort((a, b) => a.t0 - b.t0).forEach((s) => cine.shot(s.t0, s.t1, s));
  return cine;
}
