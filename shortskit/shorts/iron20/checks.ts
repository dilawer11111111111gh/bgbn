// Iron20 · CHECKS WITHOUT RENDERING: camera path, planted feet, hands on the anvil, air between bodies, and the user's rules that can be measured.
//   npx esbuild shorts/iron20/checks.ts --bundle --platform=node --outfile=out/checks.cjs --log-level=error && node out/checks.cjs
import * as THREE from "three";
import { checkCamera } from "../../checkers/camera_check";
import { checkContacts, capsuleAir, plane, type P3 } from "../../checkers/contacts";
import { DIM, type Pose3, type V3 } from "../../kit/character/skeleton";
import { cam, FRAMES, HEIGHT, CUTS, BEATS, ANVIL, D_SCALE, section } from "./layout";
import { POSES, tobiasPose, HAND_R } from "./acting";
import { ALL } from "./cast";

const m = (p: V3): P3 => [p[0] * D_SCALE, p[1] * D_SCALE, p[2] * D_SCALE];
const ANKLE = 0.034 * D_SCALE;
type Cap = { x: number; z: number; y0: number; y1: number; r: number };
const body = (pose: Pose3, width = 1): Cap[] => { const x = pose.hips[0] * D_SCALE, z = pose.hips[2] * D_SCALE, y = pose.hips[1], hr = DIM.headR + DIM.inkHead;
  return [{ x, z, y0: y * D_SCALE, y1: (y + 1.3) * D_SCALE, r: 0.365 * width * D_SCALE }, { x, z, y0: (y + 1.5) * D_SCALE, y1: (y + 2.2 - hr) * D_SCALE, r: hr * D_SCALE }]; };
const air = (A: Cap[], B: Cap[]) => { let w = Infinity; for (const a of A) for (const b of B) w = Math.min(w, capsuleAir(a, b)); return w; };
const span = (sec: number[]) => { const fs = Array.from({ length: FRAMES }, (_, F) => F).filter((F) => sec.includes(section(F))); return { from: fs[0], to: fs[fs.length - 1] }; };

const camR = checkCamera({ frames: FRAMES, height: HEIGHT, shot: cam, cuts: CUTS });

// feet: every visible character stands with planted feet in each place it is seen
const quay = POSES.filter((p) => p.on === "quay"), sectionsOf: Record<string, number[]> = { tobias: [0], fisher: [1], localA: [1], localB: [1], facepalm: [2], barnaby: [4] };
const feet = POSES.flatMap((p) => (p.id === "tobias" ? [[0], [2], [3]] : [sectionsOf[p.id] ?? [3]]).flatMap((sec) => (["footR", "footL"] as const).filter((k) => p.pose(span(sec).from)[k].toe === undefined).map((k) => ({
  name: `${p.id} ${k === "footR" ? "right" : "left"} foot, place ${sec[0]}`, ...span(sec), foot: (F: number) => m(p.pose(F)[k].p), ground: ANKLE,
  tol: 0.03 }))));   // the free foot of a stance rests on its toe (ankle lifted on purpose), so only the supporting foot is held to the ground
// hands: Tobias's hammer hand lands on the anvil face on every blow (the frame of the hit)
const touches = BEATS.hits.map((h) => ({ name: `Tobias hammer hand on the anvil at f${h}`, from: h, to: h, point: (F: number) => m(tobiasPose(F).handR), radius: HAND_R, surface: plane(ANVIL.top) }));
// air between the people standing together
const pairs: { name: string; a: (F: number) => Pose3; b: (F: number) => Pose3; sec: number[] }[] = [];
for (let i = 0; i < quay.length; i++) for (let j = i + 1; j < quay.length; j++) { const A = quay[i], B = quay[j]; const sa = A.id === "tobias" ? [0, 2, 3] : sectionsOf[A.id] ?? [3], sb = B.id === "tobias" ? [0, 2, 3] : sectionsOf[B.id] ?? [3];
  const both = sa.filter((s) => sb.includes(s)); if (both.length) pairs.push({ name: `${A.id} ↔ ${B.id}`, a: A.pose, b: B.pose, sec: both }); }
const clear = pairs.map((p) => ({ name: p.name, ...span(p.sec), air: (F: number) => air(body(p.a(F)), body(p.b(F))), minAir: 0.05 }));
const conR = checkContacts({ frames: FRAMES, touches, feet, clear });

// USER RULE 3: no gold on anyone (gold only on a king). Gold = saturated mid-yellow-orange: hue 36-52°, saturation ≥ 0.6, lightness 0.42-0.66
const colours: { id: string; c: string }[] = [];
const walk = (id: string, o: unknown) => { if (typeof o === "string" && /^#[0-9a-f]{6}$/i.test(o)) colours.push({ id, c: o }); else if (o && typeof o === "object") Object.values(o).forEach((v) => walk(id, v)); };
ALL.forEach((c) => walk(c.id, c.style));
const gold = colours.filter(({ c }) => { const h = { h: 0, s: 0, l: 0 }; new THREE.Color(c).getHSL(h, THREE.SRGBColorSpace); return h.h * 360 >= 36 && h.h * 360 <= 52 && h.s >= 0.6 && h.l >= 0.42 && h.l <= 0.66; });
const goldLine = `GOLD (user rule 3): ${colours.length} costume colours scanned, gold-like: ${gold.map((g) => `${g.id} ${g.c}`).join(", ") || "none"} → ${gold.length ? "FAIL" : "PASS"}`;

const pass = camR.pass && conR.pass && gold.length === 0;
console.log(["CAMERA", ...camR.lines, "", "CONTACTS", ...conR.lines, "", "RULES", goldLine, "", `RESULT: ${pass ? "PASS" : "FAIL"}`].join("\n"));
process.exit(pass ? 0 : 1);
