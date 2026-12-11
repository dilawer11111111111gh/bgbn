// lipsync.js v9 : speech -> lip shapes. Works from TEXT + TIMES alone, and becomes frame-accurate when it also gets the AUDIO ANALYSIS of the recorded voice.
//
//   node tools/audio_analyze.cjs voice.mp3 audio/voice.json            (once per voice file)
//   const L = new LipSync({ energy: 1.25 });                            // energy 0.8 (subtle) .. 1.6 (big cartoon mouth, Chhota-Bheem style)
//   L.setAudio(await (await fetch('../audio/voice.json')).json());      // optional but recommended: pins every vowel of the script to a real syllable of the voice
//   L.line('raza', 'Aao beta, dekho yeh kya hai', 2.0, 4.6);            // who, text, start s, end s   (Roman Urdu / Hindi / English spelling)
//   per frame:  pose.viseme = L.at('raza', t)                           // -> {open, round, wide, teeth, bite, jaw, tongue}  or null when not speaking
//
// HOW IT ALIGNS: the script text is split into vowel / consonant / pause tokens. TEXT decides WHICH mouth shape (aa = wide open, oo = round, m/b/p = lips closed,
// f/v = lower lip under teeth), AUDIO decides WHEN (vowels are pinned to the detected syllable nuclei inside [t0,t1], monotonic, evenly spread when counts differ)
// and HOW WIDE (loudness + first formant). Without audio, the vowels are spread evenly over [t0,t1] (v8 behaviour). Mouth closes in silence.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const KEYS = ['open', 'round', 'wide', 'teeth', 'bite', 'jaw', 'tongue'];
const S = (open, round, wide, teeth, bite = 0, tongue = 0) => ({ open, round, wide, teeth, bite, jaw: open * 0.9, tongue });
const VOW = { a: S(0.9, 0, 0.1, 0.25), e: S(0.55, 0, 0.6, 0.45), i: S(0.3, 0, 0.8, 0.5), o: S(0.62, 0.85, 0, 0), u: S(0.34, 1.0, 0, 0), y: S(0.3, 0, 0.7, 0.4) };
const CLOSED = S(0, 0, 0, 0), BITE = S(0.14, 0, 0.2, 0.9, 1), WROUND = S(0.22, 0.9, 0, 0), SOFT = S(0.2, 0, 0.3, 0.55), BACK = S(0.3, 0, 0.1, 0.2), SH = S(0.22, 0.55, 0, 0.3), TH = S(0.2, 0, 0.2, 0.9, 0, 1), LT = S(0.2, 0, 0.3, 0.6, 0, 0.9), REST = S(0, 0, 0, 0);

// ---- text -> tokens {v: viseme, w: relative duration, kind: 'V' vowel | 'C' consonant | 'P' pause, stress, close: lips must be shut} ----
export function textToVisemes(text) {
  const t = text.toLowerCase().replace(/[^a-z\s,.!?;:'-]/g, ''), out = []; let i = 0;
  const push = (v, w, kind = 'C', stress = false, close = false) => out.push({ v, w, kind, stress, close });
  const at2 = (s) => t.substr(i, s.length) === s;
  while (i < t.length) {
    const c = t[i], c2 = t.substr(i, 2), c3 = t.substr(i, 3);
    if (c === ' ') { push(REST, 0.35, 'P'); i++; continue; }
    if (',;:'.includes(c)) { push(REST, 1.3, 'P'); i++; continue; }
    if ('.!?'.includes(c)) { push(REST, 2.0, 'P'); i++; continue; }
    if (c === '-' || c === "'") { i++; continue; }
    if (c3 === 'chh') { push(SH, 1.0); i += 3; continue; }
    if (c2 === 'aa') { push(S(1.0, 0, 0.1, 0.2), 2.2, 'V', true); i += 2; continue; }
    if (c2 === 'ee') { push(S(0.3, 0, 0.9, 0.5), 2.0, 'V', true); i += 2; continue; }
    if (c2 === 'oo') { push(S(0.34, 1, 0, 0), 2.0, 'V', true); i += 2; continue; }
    if (c2 === 'ai' || c2 === 'ay' || c2 === 'ei') { push(VOW.a, 1.2, 'V', true); push(VOW.i, 1.0, 'V'); i += 2; continue; }
    if (c2 === 'au' || c2 === 'ou' || c2 === 'ow') { push(VOW.a, 1.2, 'V', true); push(VOW.u, 1.0, 'V'); i += 2; continue; }
    if (c2 === 'oy') { push(VOW.o, 1.2, 'V', true); push(VOW.i, 1.0, 'V'); i += 2; continue; }
    if (c2 === 'th') { push(TH, 0.8); i += 2; continue; }
    if (c2 === 'sh' || c2 === 'ch' || c2 === 'zh' || c2 === 'jh') { push(SH, 0.9); i += 2; continue; }
    if (c2 === 'ph' || c2 === 'bh') { push(CLOSED, 0.9, 'C', false, true); i += 2; continue; }       // aspirated p/b: lips shut
    if (c2 === 'kh' || c2 === 'gh' || c2 === 'qh') { push(BACK, 0.8); i += 2; continue; }
    if (c2 === 'dh') { push(LT, 0.8); i += 2; continue; }
    if (c2 === 'ng') { push(BACK, 0.7); i += 2; continue; }
    if (VOW[c]) { push(VOW[c], 1.5, 'V', true); i++; continue; }
    if ('mbp'.includes(c)) { push(CLOSED, 0.8, 'C', false, true); i++; continue; }
    if ('fv'.includes(c)) { push(BITE, 0.8); i++; continue; }
    if (c === 'w') { push(WROUND, 0.8); i++; continue; }
    if ('ltdn'.includes(c)) { push(LT, 0.65); i++; continue; }
    if ('kgqx'.includes(c)) { push(BACK, 0.65); i++; continue; }
    if (c === 'h') { push(S(0.28, 0, 0.1, 0.1), 0.5); i++; continue; }
    push(SOFT, 0.65); i++;
  }
  return out;
}

export class LipSync {
  constructor(o = {}) { this.lines = {}; this.env = null; this.envFps = 60; this.all = []; this.audio = null; this.energy = o.energy ?? 1.2; this.tuneOpen = o.open ?? 1; }
  setEnvelope(arr, fps = 60) { this.env = arr; this.envFps = fps; return this; }                    // arr: 0..1 loudness per 1/fps second (tools/audio_env.cjs)
  setAudio(a) { this.audio = a; this.env = a.env; this.envFps = a.fps; return this; }                // a = JSON from tools/audio_analyze.cjs
  line(who, text, t0, t1) {
    const tok = textToVisemes(text), segs = [], stress = [];
    const vIdx = tok.map((k, i) => (k.kind === 'V' ? i : -1)).filter((i) => i >= 0);
    const nuc = this.audio ? this.audio.syll.filter((s) => s >= t0 - 0.12 && s <= t1 + 0.12) : [];
    const anchored = nuc.length >= 2 && vIdx.length >= 2;
    if (anchored) {
      // monotonic anchor pairs (vowel index <-> nucleus time), evenly spread when the counts differ; vowels in between are interpolated in time
      const nA = Math.min(nuc.length, vIdx.length), A = [];
      for (let k = 0; k < nA; k++) A.push({ vi: Math.round((k * (vIdx.length - 1)) / Math.max(1, nA - 1)), t: nuc[Math.round((k * (nuc.length - 1)) / Math.max(1, nA - 1))] });
      const vt = vIdx.map((_, j) => { let a = A[0], b = A[A.length - 1]; for (let k = 0; k < A.length - 1; k++) if (j >= A[k].vi && j <= A[k + 1].vi) { a = A[k]; b = A[k + 1]; break; } if (b.vi === a.vi) return a.t + (j - a.vi) * 0.12; return a.t + ((j - a.vi) / (b.vi - a.vi)) * (b.t - a.t); });
      const vHalf = vt.map((t, j) => Math.min(0.11, 0.5 * ((vt[j + 1] ?? t + 0.3) - t) * 0.9, 0.5 * (t - (vt[j - 1] ?? t - 0.3)) * 0.9 + 0.03));
      const first = vt[0] - vHalf[0] - 0.02;
      // tokens before the first vowel fill [t0, first]; consonants/pauses between vowels fill the gap; tokens after the last vowel fill [lastEnd, t1]
      const fill = (list, a, b) => { const W = list.reduce((p, k) => p + k.w, 0) || 1; let t = a; for (const k of list) { const d = Math.max(0.0, (b - a)) * (k.w / W); segs.push({ a: t, b: t + Math.max(d, 0.001), v: k.v, tok: k }); t += d; } };
      fill(tok.slice(0, vIdx[0]), Math.max(t0, first - 0.12), first);
      vIdx.forEach((ti, j) => {
        const tk = tok[ti], a = vt[j] - vHalf[j], b = vt[j] + vHalf[j]; segs.push({ a, b, v: tk.v, tok: tk });
        if (tk.stress && (stress.length === 0 || vt[j] - stress[stress.length - 1] > 0.38)) stress.push(vt[j]);
        const nextTi = vIdx[j + 1] ?? tok.length; fill(tok.slice(ti + 1, nextTi), b, j + 1 < vIdx.length ? vt[j + 1] - vHalf[j + 1] : Math.min(t1 + 0.1, b + 0.25));
      });
    } else {
      const W = tok.reduce((a, b) => a + b.w, 0), dur = Math.max(0.2, t1 - t0 - 0.1), dt = dur / W; let t = t0 + 0.04;
      for (const k of tok) { segs.push({ a: t, b: t + k.w * dt, v: k.v, tok: k }); if (k.stress && (stress.length === 0 || t - stress[stress.length - 1] > 0.38)) stress.push(t); t += k.w * dt; }
    }
    segs.sort((p, q) => p.a - q.a); if (!segs.length) segs.push({ a: t0, b: t1, v: REST, tok: { close: false } });
    const L = { who, text, t0, t1, segs, stress, anchored }; (this.lines[who] = this.lines[who] || []).push(L); this.all.push(L); return L;
  }
  env_(t) { if (!this.env) return null; const i = clamp(Math.round(t * this.envFps), 0, this.env.length - 1); return this.env[i]; }
  lineAt(who, t) { for (const L of this.lines[who] || []) if (t >= L.t0 - 0.05 && t <= L.t1 + 0.12) return L; return null; }
  _ac(t) { const A = this.audio; if (!A) return null; const i = clamp(Math.round(t * A.fps), 0, A.env.length - 1); return { open: A.vis.open[i], wide: A.vis.wide[i], round: A.vis.round[i], teeth: A.vis.teeth[i], voiced: A.voiced[i] }; }
  at(who, t) {
    const L = this.lineAt(who, t); if (!L) return null; const sg = L.segs; if (t < sg[0].a - 0.02) return null;
    let k = 0; while (k < sg.length - 1 && t >= sg[k + 1].a) k++;
    const cur = sg[k], prev = sg[Math.max(0, k - 1)], u = sst(cur.a - 0.02, cur.a + 0.05, t), v = {};
    for (const key of KEYS) v[key] = (prev.v[key] ?? 0) + ((cur.v[key] ?? 0) - (prev.v[key] ?? 0)) * u;
    const closing = cur.tok && cur.tok.close, e = this.env_(t), ac = this._ac(t);
    if (e !== null) { const g = clamp(e * 1.6, 0, 1); v.open *= 0.3 + 0.95 * g; if (ac && ac.voiced && !closing) v.open = v.open * 0.65 + ac.open * 0.5 * this.tuneOpen; if (e < 0.04) { v.open *= 0.15; v.round *= 0.5; v.wide *= 0.5; } }
    const X = this.energy; v.open = clamp(v.open * X, 0, 1.15); v.wide = clamp(v.wide * (0.85 + 0.15 * X), 0, 1); v.round = clamp(v.round * (0.85 + 0.15 * X), 0, 1);
    if (closing && u > 0.6) { v.open *= 0.12; v.teeth = 0; v.jaw = 0; }                                  // m / b / p : lips really shut
    v.jaw = clamp(Math.max(v.jaw * X, v.open * 0.85), 0, 1);
    const fade = sst(L.t0 - 0.05, L.t0 + 0.08, t) * (1 - sst(L.t1 - 0.02, L.t1 + 0.12, t)); for (const key of KEYS) v[key] *= fade; return v;
  }
  speaking(who, t) { const L = this.lineAt(who, t); return !!L && t >= L.t0 && t <= L.t1; }
  who(t) { for (const L of this.all) if (t >= L.t0 && t <= L.t1) return L.who; return null; }
}
