// story.js v9 : THE STORY COMPILER.  One JSON-able spec  ->  a whole film:  worlds, casts, spacing, acting, lip-sync, songs, dances, calm cameras, QA.
//
//   const story = await createStory(spec);        // spec: see studio/stories/demo.json and docs/V9_UPGRADE_GUIDE.md
//   story.renderFrame(f)    story.qa(f)    story.duration    story.info    story.warnings
//
// spec = {
//   cast:   { raza:{ seed:101, profession:'chef', sex:'m', age:41, build:'heavy' }, beti:{ seed:7, profession:'teacher', age:9 }, ... }      // any number; any of the 177 professions; or omit profession for a random one
//   scenes: [
//     { type:'view',     world:'jungle', dur:3 }                                                              // establishing shot of a world (people optional: cast:[...])
//     { type:'dialogue', world:'classroom', cast:['raza','beti'], lines:[ {who:'raza', to:'beti', text:'Aaj kya parha?', emo:'curious', react:'shy_smile'}, {who:'beti', text:'...', emo:'happy'} ] }
//     { type:'song',     world:'jungle', cast:[...], formation:'arc', bpm:100, lead:['beti'], sections:[{t0:0,kind:'intro'},{t0:4,kind:'verse'},{t0:12,kind:'chorus'}], lyrics:[{who:'beti', text:'...', t0:4, t1:8}, {who:'all', text:'...', t0:12, t1:16}] }
//   ] }
// Line timing: give t0/t1 (scene-local seconds, e.g. from your audio) or omit them and the lines are auto-timed from the text.  Optional per scene: analysis (tools/audio_analyze.cjs json, scene-local), beats (tools/beats.cjs json),
//   place:{name:{x,z,yaw}} manual positions, spread, minSep, calm (default true), fade:{in,out}, look overrides, moves (extra Cine shots).
// Spacing: every scene is placed with the world's own non-overlapping layout/formation, then verified: any two characters closer than minSep (1.3 m) are pushed apart and reported in story.warnings. qa(f) re-checks every frame.
import * as THREE from 'three';
import * as C from './core.js';
import { makeCitizen, makeCast, holdTool } from './factory.js';
import { buildWorld, WORLD_NAMES } from './worlds.js';
import './my_worlds.js';      // user-added locations (registerWorld)
import { applyLook } from './looks.js';
import { Performer } from './perform.js';
import { Dialogue, planDialogue } from './dialogue.js';
import { Cine, T as CT } from './cine.js';
import { BeatClock, planSong, songPose, sectionAt } from './song.js';
import { createQA } from './qa.js';
const { dofU, PX, FPS } = C;
const est = (text) => 0.3 + 0.068 * text.length;                              // seconds a line takes when no audio is supplied
const mix = (a, b, k) => a + (b - a) * k;
export async function createStory(spec, opt = {}) {
  const asp = C.W / C.H, warnings = [], root = new THREE.Group(), worlds = {}, cast = {}, scenes = [], castGroup = new THREE.Group();
  C.stage.world.add(root); C.stage.world.add(castGroup);
  const getWorld = (name) => { if (!worlds[name]) { const g = new THREE.Group(); g.visible = false; root.add(g); g.add(C.makeSky()); const w = buildWorld(name, g, { seed: spec.seed ?? 1, quality: opt.quality }); worlds[name] = { ...w, group: g }; } return worlds[name]; };
  // ---- cast ----
  const ents = Object.entries(spec.cast || {}), made = makeCast(ents.map(([id, o]) => ({ ...o, seed: o.seed ?? (id.split('').reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) >>> 0) })));
  for (const [k, [id, o]] of ents.entries()) { const c = made[k]; c.id = id; c.P.root.visible = false; castGroup.add(c.P.root); cast[id] = c; if (o.hold && c.tool) c.holdAfter = holdTool(c, castGroup, o.hold); c.holdHand = o.hold || null; }
  // ---- scenes ----
  let clockT = 0;
  const needAnalysis = [];
  for (const [si, sc] of (spec.scenes || []).entries()) {
    const type = sc.type || 'dialogue', w = getWorld(sc.world || 'jungle'), names = (sc.cast || Object.keys(cast)).filter((n) => { if (!cast[n]) { warnings.push(`scene ${si}: unknown cast member '${n}' ignored`); return false; } return true; });
    for (const n of names) if (!cast[n]) throw new Error('unknown cast ' + n);
    // ---- lines (auto-timed, 'all' expanded) ----
    const raw = (type === 'song' ? sc.lyrics : sc.lines) || []; let prevEnd = (sc.start ?? 0.9);
    const lines = []; for (const l of raw) { const t0 = l.t0 ?? (prevEnd + (l.gap ?? 0.3)), t1 = l.t1 ?? (t0 + (l.dur ?? est(l.text))); prevEnd = t1; const whos = l.who === 'all' ? names : Array.isArray(l.who) ? l.who : [l.who];
      for (const who of whos) { if (!names.includes(who)) { warnings.push(`scene ${si}: line by '${who}' who is not in the scene cast - added`); names.push(who); } lines.push({ ...l, who, t0, t1, emo: l.emo || (type === 'song' ? 'singing' : 'calm'), react: l.react || (type === 'song' ? 'cheer' : l.react), to: l.to || (type === 'song' ? 'cam' : undefined) }); } }
    const dur = sc.dur ?? (lines.length ? Math.max(...lines.map((l) => l.t1)) + (sc.tail ?? 1.8) : 3), t0 = sc.t0 ?? clockT; clockT = t0 + dur;
    // ---- placement: the world's own layouts never overlap; user marks win; then verify + relax ----
    const n = names.length, base = type === 'song' ? w.formation(n, sc.formation || (n > 4 ? 'rows' : 'arc')) : w.layout(n, { spread: sc.spread ?? 1 }), slots = {}; const order = sc.order || names;
    order.forEach((nm, i) => { slots[nm] = { ...(base[i] || { x: i * 1.6 - n * 0.8, z: 0, yaw: 0 }), ...((sc.place && sc.place[nm]) || {}) }; });
    if (type === 'dialogue' && n === 2) { const [a, b] = order; slots[a].yaw = sc.place && sc.place[a] && sc.place[a].yaw !== undefined ? slots[a].yaw : 0.5; slots[b].yaw = sc.place && sc.place[b] && sc.place[b].yaw !== undefined ? slots[b].yaw : -0.5; }   // three-quarter view, facing each other
    else if (type === 'dialogue' && n > 2) { const cx = names.reduce((s, q) => s + slots[q].x, 0) / n; for (const q of names) if (!(sc.place && sc.place[q] && sc.place[q].yaw !== undefined)) slots[q].yaw = Math.max(-0.7, Math.min(0.7, (cx - slots[q].x) * 0.28)); }
    const minSep = sc.minSep ?? (type === 'song' ? 1.25 : 1.3); let moved = 0;
    for (let it = 0; it < 60; it++) { let any = false; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const A = slots[names[i]], B = slots[names[j]]; let dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz); if (d < minSep) { any = true; moved++; if (d < 1e-3) { dx = 1; dz = 0; d = 1; } const push = (minSep - d) / 2 + 0.01; A.x -= dx / d * push; A.z -= dz / d * push; B.x += dx / d * push; B.z += dz / d * push; } } if (!any) break; }
    if (moved) warnings.push(`scene ${si}: characters were closer than ${minSep} m - spread automatically (${moved} pushes). Use fewer people, 'spread', or landscape.`);
    for (const nm of names) { const s = slots[nm]; s.y = w.T.at(s.x, s.z); }
    // ---- performance objects ----
    const S = { si, type, sc, w, names, slots, t0, t1: t0 + dur, dur, lines, perf: {}, fade: { in: sc.fade?.in ?? 0.35, out: sc.fade?.out ?? 0.35 }, camT: -1, camPos: new THREE.Vector3(0, 1.5, 8) };
    const D_cast = {}; for (const nm of names) { D_cast[nm] = { P: cast[nm].P }; cast[nm].P.root.position.set(slots[nm].x, slots[nm].y, slots[nm].z); cast[nm].P.root.rotation.y = slots[nm].yaw; }
    S.cine = new Cine({ env: { colliders: w.COL, terrain: w.T, avoid: names.map((nm) => () => cast[nm].P.headWorld()) }, blend: 0.3 }); S.D_cast = D_cast;
    const mk = (extra = {}) => ({ audio: S.audio, camPos: () => { const q = S.cine.at(Math.max(0, S.tl ?? 0)); return S.camPos.set(...q.pos); }, ...extra });
    S.mkD = mk; scenes.push(S);
    if (sc.analysis && !opt.noFetch) needAnalysis.push(S);
  }
  // fetch audio analysis for scenes that have it (before Dialogue objects are built: alignment uses it)
  for (const S of needAnalysis) { try { const r = await fetch(S.sc.analysis); S.audio = await r.json(); } catch (e) { warnings.push(`scene ${S.si}: could not load analysis ${S.sc.analysis}: ${e.message}`); } }
  let beatsFetch = []; for (const S of scenes) if (S.sc.beats && typeof S.sc.beats === 'string') beatsFetch.push(S);
  for (const S of beatsFetch) { try { const r = await fetch(S.sc.beats); S.sc.beatsData = await r.json(); } catch (e) { warnings.push(`scene ${S.si}: could not load beats ${S.sc.beats}: ${e.message}`); } }
  // ---- build Dialogue / Performers / cameras now that everything (audio, positions) is known ----
  for (const S of scenes) {
    const { sc, w, names, lines } = S, type = S.type;
    // everybody must exist in Dialogue even if silent in this scene
    S.D = lines.length ? new Dialogue(S.D_cast, lines.map((l) => ({ ...l })), { audio: S.audio, camPos: S.mkD().camPos, faceCover: !!sc.faceCover, speakScale: sc.speakScale ?? (type === 'song' ? 1.3 : 1.15), lipEnergy: sc.lipEnergy ?? 1.25 }) : null;
    for (const nm of names) { const c = cast[nm]; const ini = sc.emo?.[nm] || sc.emo?.all || (type === 'song' ? 'singing' : 'calm'); const base = [{ t: 0, emo: ini }]; const p = new Performer(c.P.seed || (c.name || nm).length * 13, { energy: (c.style && c.style.energy) || 1, mood: 'calm', emo: ini, noCover: !sc.faceCover }); p.beats(S.D ? S.D.beats(nm, base) : base); S.perf[nm] = p; }
    if (type === 'song') { const bd = sc.beatsData; S.clock = new BeatClock(bd ? { beats: bd.beats, bpm: bd.bpm } : { bpm: sc.bpm || 100, offset: sc.beatOffset ?? 0 }); S.sections = (sc.sections && sc.sections.length ? sc.sections : bd && bd.sections ? bd.sections.map((q, i) => ({ t0: q.t0, kind: i === 0 ? 'intro' : q.energy > 0.55 ? 'chorus' : 'verse' })) : [{ t0: 0, kind: 'verse' }]).slice().sort((a, b) => a.t0 - b.t0); }
    // camera
    const cine = S.cine, pos = (nm) => cast[nm].P.root.position;
    if (type === 'dialogue' && S.D) { planDialogue(cine, S.D, { calm: sc.calm ?? true, aspect: asp, moves: sc.moves, lead: sc.lead ?? 1.2, twoShotSize: sc.wideSize, singleSize: sc.singleSize }); }
    else if (type === 'song') { planSong(cine, { names, cast: S.D_cast, lines, dur: S.dur, clock: S.clock, sections: S.sections, aspect: asp, lead: sc.lead }, { calm: sc.calm ?? true }); }
    else { const h = w.camHint || { pos: [0, 2.2, 10], look: [0, 1.6, 0], fov: 38 }, cx = names.length ? names.reduce((s, q) => s + pos(q).x, 0) / names.length : 0, wide = Math.max(3.2, (names.length ? (Math.max(...names.map((q) => pos(q).x)) - Math.min(...names.map((q) => pos(q).x)) + 2.8) : 4) / asp);
      if (names.length && !sc.useHint) cine.shot(0, S.dur, { rig: 'push', at: CT.pt(cx, 1.05, 0), size: [wide * 1.1, wide], az: [-8, 6], el: [7, 7], fov: 30, shake: 0.02, cut: true, ease: 'lin' });
      else { const d = Math.hypot(h.pos[0] - h.look[0], h.pos[1] - h.look[1], h.pos[2] - h.look[2]); cine.shot(0, S.dur, { rig: 'fly', path: [h.pos, [h.pos[0] * 0.97, h.pos[1], h.pos[2] * 0.93]], at: CT.pt(...h.look), size: 8, fov: h.fov || 38, shake: 0.02, cut: true, ease: 'lin' }); void d; } }
    if (sc.shots) for (const s of sc.shots) cine.shot(s.t0, s.t1, { ...s, at: typeof s.at === 'string' ? CT.head(cast[s.at].P) : s.at }); }
  // ---- QA bookkeeping ----
  const qaEnv = { actors: [], terrain: null, colliders: null, penTol: 0.04, interTol: 0.03 }, qa = createQA(qaEnv);
  const sceneAt = (t) => { let s = scenes[0]; for (const q of scenes) if (t >= q.t0) s = q; return s; };
  let curScene = null;
  function show(S) { if (curScene === S) return; for (const k in worlds) worlds[k].group.visible = (worlds[k] === S.w); for (const id in cast) cast[id].P.root.visible = S.names.includes(id); for (const id in cast) { const c = cast[id]; if (c.tool && c.holdAfter) c.tool.group.visible = S.names.includes(id); } curScene = S;
    qaEnv.actors = S.names.map((nm) => ({ name: nm, P: cast[nm].P, r: 0.3, inFrame: false })); qaEnv.terrain = S.w.T; qaEnv.colliders = S.w.COL; }
  const holding = (nm) => cast[nm].holdAfter ? cast[nm].holdHand : null;
  function pose(S, tl) {
    S.tl = tl; const afters = [];
    for (const nm of S.names) { const c = cast[nm], P = c.P, sl = S.slots[nm], hold = holding(nm);
      const base = S.perf[nm].at(tl, { walking: false, handsFree: !hold && S.type !== 'song' });
      let p = S.D ? S.D.apply(nm, tl, base, { gestures: !hold && S.type !== 'song' }) : base;
      let jump = 0, spin = 0;
      if (S.type === 'song') { const singing = S.lines.some((l) => l.who === nm && tl >= l.t0 - 0.2 && tl <= l.t1 + 0.2), r = songPose(nm, tl, { clock: S.clock, sections: S.sections, slotIndex: S.names.indexOf(nm), n: S.names.length, singing, energy: sc_energy(S) });
        const d = r.pose; jump = d.jump || 0; spin = d.spin || 0; p = { ...p, armL: d.armL || p.armL, armR: d.armR || p.armR, crouch: d.crouch, pelDrop: d.pelDrop, hipYaw: d.hipYaw, shiftX: d.shiftX, chest: d.chest ?? p.chest, shrug: (p.shrug || 0) + (d.shrug || 0), lean: (p.lean || 0) + (d.lean || 0), twist: (p.twist || 0) + (d.twist || 0), sway: (p.sway || 0) + (d.sway || 0), walk: d.walk, gait: d.gait };
        const h = p.head || {}; p.head = { pitch: (h.pitch || 0) + ((d.head && d.head.pitch) || 0), yaw: (h.yaw || 0) + ((d.head && d.head.yaw) || 0), roll: (h.roll || 0) + ((d.head && d.head.roll) || 0) }; }
      if (hold) { const k = 'arm' + hold; p[k] = { f: 42, o: 10, b: 80 }; delete p['hand' + hold]; }
      S.lastPose = S.lastPose || {}; S.lastPose[nm] = p; p.t = tl + (c.P.seed || 0) * 0.01; P.root.position.set(sl.x, sl.y + jump, sl.z); P.root.rotation.y = sl.yaw + spin; P.update(p); if (hold && c.holdAfter) afters.push(c.holdAfter); }
    for (const a of afters) a();
  }
  const sc_energy = (S) => S.sc.energy ?? 1;
  function renderFrame(f) {
    const t = Math.min(f / FPS, scenes[scenes.length - 1].t1 - 1e-3), S = sceneAt(t), tl = t - S.t0; show(S); pose(S, tl); const cam = S.cine.at(tl);
    const cx = S.names.length ? S.names.reduce((s, q) => s + S.slots[q].x, 0) / S.names.length : 0, lights = (S.w.lights || []).slice(0, 3).map((l) => l);
    applyLook(S.w.look, { shadowCenter: [cx, 1, 0], shadowSize: 11, pl: [...lights, { pos: cam.pos, col: [0.14, 0.12, 0.10], range: 3.0 }] }); S.w.update(tl);
    C.setCam({ pos: cam.pos, look: cam.look, fov: cam.fov, roll: cam.roll, near: 0.05, far: 400 });
    dofU.uFocus.value = cam.focus; dofU.uAper.value = (opt.dof ?? 0.0) * cam.ap * PX; dofU.uMaxC.value = 14 * PX; dofU.uTime.value = f * 0.37;
    const fin = S.fade.in ? 1 - Math.min(1, tl / S.fade.in) : 0, fout = S.fade.out ? Math.max(0, (tl - (S.dur - S.fade.out)) / S.fade.out) : 0; dofU.uFade.value = Math.max(fin * (S.si === 0 ? 1 : 0.9), fout); dofU.uFlash.value = 0;
    C.drawFrame(); S.lastCam = cam; return S.si + ':' + S.type;
  }
  function qaFrame(f) {
    const S = curScene; if (!S) return []; const t = f / FPS, tl = t - S.t0, out = []; const sp = S.D ? S.D.speaker(tl) : null, shot = (() => { let r = null; for (const q of S.cine.shots) if (tl >= q.t0) r = q; return r; })(), reaction = !!(shot && shot.react); qaEnv.actors.forEach((a) => { a.inFrame = !!sp && a.name === sp && !reaction; });   // a reaction cut-away (listener shown while the speaker finishes) is intentional
    for (let i = 0; i < S.names.length; i++) for (let j = i + 1; j < S.names.length; j++) { const A = S.slots[S.names[i]], B = S.slots[S.names[j]], d = Math.hypot(A.x - B.x, A.z - B.z); if (d < (S.sc.minSep ?? 1.3) - 0.05) out.push({ f, t: +t.toFixed(2), type: 'ACTORS_TOO_CLOSE', who: S.names[i] + '/' + S.names[j], msg: `${d.toFixed(2)} m apart (min ${(S.sc.minSep ?? 1.3)})` }); }
    return out.concat(qa.check(f));
  }
  const info = scenes.map((S) => ({ i: S.si, type: S.type, world: S.w.name, t0: +S.t0.toFixed(2), t1: +S.t1.toFixed(2), cast: S.names, lines: S.lines.length, minDist: (() => { let m = 99; for (let i = 0; i < S.names.length; i++) for (let j = i + 1; j < S.names.length; j++) m = Math.min(m, Math.hypot(S.slots[S.names[i]].x - S.slots[S.names[j]].x, S.slots[S.names[i]].z - S.slots[S.names[j]].z)); return m === 99 ? null : +m.toFixed(2); })() }));
  return { renderFrame, qa: qaFrame, duration: clockT, frames: Math.ceil(clockT * FPS), info, warnings, scenes, cast, worlds, WORLD_NAMES };
}
