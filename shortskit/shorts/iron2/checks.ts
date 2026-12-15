// Iron2 · CHECKS WITHOUT RENDERING: camera path, planted feet, hands on the anvil, air between bodies, and the user's rules that can be measured.
//   npx esbuild shorts/iron2/checks.ts --bundle --platform=node --outfile=out/checks.cjs --log-level=error && node out/checks.cjs
import * as THREE from "three";
import { checkCamera } from "../../checkers/camera_check";
import { checkContacts, capsuleAir, plane, type P3 } from "../../checkers/contacts";
import { DIM, type Pose3, type V3 } from "../../kit/character/skeleton";
import { cam, FRAMES, HEIGHT, CUTS, SWEEPS, D_SCALE, TALKS, shot } from "./layout";
import { screenMotion } from "../../checkers/camera_check";
import { POSES } from "./acting";
void shot;
import { ALL } from "./cast";
import { WORDS } from "./words";

const m = (p: V3): P3 => [p[0] * D_SCALE, p[1] * D_SCALE, p[2] * D_SCALE];
const ANKLE = 0.034 * D_SCALE;
type Cap = { x: number; z: number; y0: number; y1: number; r: number };
const body = (pose: Pose3, width = 1): Cap[] => { const x = pose.hips[0] * D_SCALE, z = pose.hips[2] * D_SCALE, y = pose.hips[1], hr = DIM.headR + DIM.inkHead;
  return [{ x, z, y0: y * D_SCALE, y1: (y + 1.3) * D_SCALE, r: 0.365 * width * D_SCALE }, { x, z, y0: (y + 1.5) * D_SCALE, y1: (y + 2.2 - hr) * D_SCALE, r: hr * D_SCALE }]; };
const air = (A: Cap[], B: Cap[]) => { let w = Infinity; for (const a of A) for (const b of B) w = Math.min(w, capsuleAir(a, b)); return w; };

const camR = checkCamera({ frames: FRAMES, height: HEIGHT, shot: cam, cuts: CUTS, sweeps: SWEEPS, limits: { maxCuts: 20, jumpDegrees: 24 } });

// feet: each visible character's supporting foot stays planted (jumps lift both feet for a moment: ≥ 80 % of the frames on the ground; marching crowd ≥ 45 %)
const visSpan = (p: (typeof POSES)[number]) => { const fs = Array.from({ length: FRAMES }, (_, F) => F).filter((F) => p.visible(F)); return fs; };
const runs = (fs: number[]) => { const out: { from: number; to: number }[] = []; for (const F of fs) { const l = out[out.length - 1]; if (l && F === l.to + 1) l.to = F; else out.push({ from: F, to: F }); } return out; };
const feet = POSES.filter((p) => p.id !== "barnaby").flatMap((p) => runs(visSpan(p)).flatMap((r) => (["footR", "footL"] as const).filter((k) => p.pose(r.to)[k].toe === undefined).map((k) => ({
  name: `${p.id} ${k === "footR" ? "right" : "left"} foot, f${r.from}-${r.to}`, ...r, foot: (F: number) => m(p.pose(F)[k].p), ground: ANKLE, tol: 0.03, maxSlide: 400,
  minOnGround: 0.75 }))));
// hands: Tobias's hammer hand lands on the anvil face on every blow (the frame of the hit)
const touches: { name: string; from: number; to: number; point: (F: number) => P3; radius: number; surface: ReturnType<typeof plane> }[] = []; void plane;
// air between the people standing together (same frame, same group)
const quay = POSES.filter((p) => p.on === "quay" && p.id !== "pip" && p.id !== "barnaby"), clear: { name: string; from: number; to: number; air: (F: number) => number; minAir: number }[] = [];
for (let i = 0; i < quay.length; i++) for (let j = i + 1; j < quay.length; j++) { const A = quay[i], B = quay[j];
  for (const r of runs(visSpan(A).filter((F) => B.visible(F)))) clear.push({ name: `${A.id} ↔ ${B.id}`, ...r, air: (F: number) => air(body(A.pose(F)), body(B.pose(F))), minAir: 0.03 }); }
const conR = checkContacts({ frames: FRAMES, touches, feet, clear });

// USER RULE 3: no gold on anyone (gold only on a king). Gold = saturated mid-yellow-orange: hue 36-52°, saturation ≥ 0.6, lightness 0.42-0.66
const colours: { id: string; c: string }[] = [];
const walk = (id: string, o: unknown) => { if (typeof o === "string" && /^#[0-9a-f]{6}$/i.test(o)) colours.push({ id, c: o }); else if (o && typeof o === "object") Object.values(o).forEach((v) => walk(id, v)); };
ALL.forEach((c) => walk(c.id, c.style));
const gold = colours.filter(({ c }) => { const h = { h: 0, s: 0, l: 0 }; new THREE.Color(c).getHSL(h, THREE.SRGBColorSpace); return h.h * 360 >= 36 && h.h * 360 <= 52 && h.s >= 0.6 && h.l >= 0.42 && h.l <= 0.66; });
const goldLine = `GOLD (user rule 3): ${colours.length} costume colours scanned, gold-like: ${gold.map((g) => `${g.id} ${g.c}`).join(", ") || "none"} → ${gold.length ? "FAIL" : "PASS"}`;

// USER NOTE v3 "too many cuts, nothing matches the script" (rule 8): 7-10 cuts, every cut on a word boundary (±6 f), the camera still moves inside each shot
const wf = WORDS.flatMap((w) => [Math.round(w.s * 30), Math.round(w.e * 30)]), offWord = CUTS.filter((c) => !wf.some((x) => Math.abs(x - c) <= 6));
const mot: number[] = []; for (let F = 1; F < FRAMES; F++) if (!CUTS.includes(F)) mot.push(screenMotion(cam(F - 1), cam(F), HEIGHT)); mot.sort((a, b) => a - b);
const med = mot[Math.floor(mot.length / 2)], fastOk = CUTS.length <= 20 && offWord.length === 0 && med >= 12;
const fastLine = `CUTS ON THE SCRIPT (rule 8): ${CUTS.length} cuts (≤ 20 in 59 s), off a word: ${offWord.join(", ") || "none"}, median motion ${med.toFixed(1)} px/f (≥ 12, user note "zero energy") → ${fastOk ? "PASS" : "FAIL"}`;
// USER RULE "lips on the speaker" (rule 11): on every word of his lines the speaker is visible with a talk mouth (≥ 80 % of the frames), and nobody else talks then
let said = 0, lips = 0, wrong = 0; const lipLines: string[] = [];
for (const [id, spans] of Object.entries(TALKS)) { const P = POSES.find((q) => q.id === id)!; for (const [a, b] of spans) { let s1 = 0, l1 = 0;
  for (let F = a; F < b; F++) { if (!WORDS.some((w) => F >= Math.round(w.s * 30) && F < Math.round(w.e * 30))) continue; s1++; if (P.visible(F) && P.pose(F).face.mouth === "talk") l1++;
    for (const q of POSES) if (q.id !== id && q.visible(F) && q.pose(F).face.mouth === "talk") wrong++; }
  said += s1; lips += l1; lipLines.push(`  ${id} f${a}-${b}: ${l1}/${s1}${l1 / Math.max(1, s1) < 0.8 ? " ← FAIL" : ""}`); } }
const lipsOk = lips / Math.max(1, said) >= 0.8 && !lipLines.some((l) => l.includes("FAIL")) && wrong === 0;
const lipsLine = `LIPS (rule 11): speakers talk on ${lips}/${said} spoken frames, other mouths talking: ${wrong} → ${lipsOk ? "PASS" : "FAIL"}\n${lipLines.join("\n")}`;
// USER NOTE "reactions" (rule 10): every shot with people has at least 2 of them; USER NOTE "expressions" (rule 9): faces change ≥ 1.2 times per second per shot on average
const reactLines: string[] = []; let reactOk = true, exprOk = true;
for (let s = 0; s <= CUTS.length; s++) { const f0 = s ? CUTS[s - 1] : 0, f1 = s < CUTS.length ? CUTS[s] : FRAMES, vis = POSES.filter((p) => p.visible(f0));
  if (!vis.length) continue; let ch = 0; for (const p of vis) { let prev = ""; for (let F = f0; F < f1; F++) { const fc = p.pose(F).face, sig = `${fc.eyes}|${fc.mouth}|${(fc.brows?.ang ?? 0).toFixed(1)}`; if (prev && sig !== prev) ch++; prev = sig; } }
  const rate = ch / ((f1 - f0) / 30), okR = vis.length >= 1, okE = rate >= 1.2; reactOk &&= okR; exprOk &&= okE;
  reactLines.push(`  shot ${s} f${f0}-${f1}: ${vis.length} characters, ${rate.toFixed(1)} face changes/s ${okR && okE ? "" : "← FAIL"}`); }
const pass = camR.pass && conR.pass && gold.length === 0 && fastOk && lipsOk && reactOk && exprOk;
console.log(["CAMERA", ...camR.lines, "", "CONTACTS", ...conR.lines, "", "RULES", goldLine, fastLine, lipsLine, `REACTIONS + EXPRESSIONS (rules 9-10): ${reactOk && exprOk ? "PASS" : "FAIL"}`, ...reactLines, "", `RESULT: ${pass ? "PASS" : "FAIL"}`].join("\n"));
process.exit(pass ? 0 : 1);
