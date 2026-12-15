// Iron2 · THE WORLD: the harbour of Saltmouth. Sea + quay with a row of houses + the pier + five boats (one iron) + the smithy + signs + living things.
//   const W = mountWorld(scene, gl);  await W.load();      every frame:  const e = W.update(F, cam);  W.siteLight(W.chars, e)
// Metres; y = 0 sea level. W.chars = the characters' group on the quay / pier (y = QUAY_Y, 1 unit = 1 D); W.barnabyChars rides his boat's deck.
import * as THREE from "three";
import { staticFile } from "remotion";
import { Sea } from "../../kit/sea";
import { inkOutline, INK } from "../../kit/ink";
import { texBase, texturesReady } from "../../kit/materials";
import { Ropes, ropeMat, ropeTime } from "../../kit/rope";
import { applySiteLight, type Lamp } from "../../kit/character/paint";
import { mountLights, skyUrls, type Lights } from "./lights";
import { buildShip, type Ship, type ShipOpts } from "./ship";
import { Builder, signBoard, house, barrel, crate, bollard, lampPost, anvil, pw, fp, pm, ps } from "./props";
import { QUAY_Y, QUAY_FRONT, PIER, IRON_BOAT, WOOD_BOATS, BARNABY_BOAT, FERRY, SMITHY, ANVIL, FORGE, STALL, ROPE, MARKS, BEATS, D_SCALE, ironBoat, barnabyBoatSink } from "./layout";

export type World = ReturnType<typeof mountWorld>;
const Y = QUAY_Y;
const ramp = (f: number, a: number, b: number) => Math.min(1, Math.max(0, (f - a) / (b - a)));
const hash = (i: number) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

/** flag drawings (invented emblems) */
const flagB = (g: CanvasRenderingContext2D, W: number, H: number) => { g.fillStyle = "#1f4f9a"; g.fillRect(0, 0, W, H); g.fillStyle = "#f4f0e6"; g.fillRect(0, H * 0.4, W, H * 0.2);
  g.beginPath(); g.arc(W * 0.5, H * 0.5, H * 0.32, 0, 7); g.fill(); g.fillStyle = "#c8322a"; g.font = `900 ${H * 0.44}px Arial Black, Arial`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("B", W * 0.5, H * 0.53); };
const flagTown = (col: string) => (g: CanvasRenderingContext2D, W: number, H: number) => { g.fillStyle = col; g.fillRect(0, 0, W, H); g.fillStyle = "#fff6e4"; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(0, H * (0.15 + i * 0.3)); g.lineTo(W, H * (0.5)); g.lineTo(0, H * (0.3 + i * 0.3)); g.fill(); } };
const flagIron = (g: CanvasRenderingContext2D, W: number, H: number) => { g.fillStyle = "#3b4048"; g.fillRect(0, 0, W, H); g.fillStyle = "#f08a2a"; g.beginPath(); g.moveTo(W * 0.3, H * 0.75); g.lineTo(W * 0.5, H * 0.2); g.lineTo(W * 0.7, H * 0.75); g.closePath(); g.fill();
  g.fillStyle = "#ffd27a"; g.beginPath(); g.arc(W * 0.5, H * 0.6, H * 0.12, 0, 7); g.fill(); };

const boatOpts = (L: number, B: number, o: Partial<ShipOpts> & { tint: string }): ShipOpts => ({
  length: L, beam: B, depth: 0.95 * (B / 3.2), draft: 1.0, bulwark: 0.6, sheer: 0.35, hull: { tint: o.tint }, stripes: o.stripes ?? [],
  bulwarkIn: o.bulwarkIn ?? "#c9583a", rail: o.rail ?? "#d09a58", railR: 0.06, sail: o.sail ?? "#efe2c4", mast: o.mast ?? { s: 0.42, height: L * 0.8 }, bowsprit: o.bowsprit ?? L * 0.28,
  rigging: 0.012, lanterns: [], flag: true, flagDraw: o.flagDraw, iron: o.iron, sailless: o.sailless, deckCol: o.deckCol });

/** small soft round texture for smoke and sparks */
const softDot = (() => { let t: THREE.CanvasTexture | null = null; return () => { if (t) return t; const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.55, "rgba(255,255,255,0.7)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }; })();

export const mountWorld = (scene: THREE.Scene, gl: THREE.WebGLRenderer) => {
  texBase(staticFile("tex/"));
  gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0; gl.localClippingEnabled = true;
  const root = new THREE.Group(), L: Lights = mountLights(scene, gl), sea = new Sea(root);
  const A = new Builder();

  // ---------- QUAY: stone wall to the sea, cobbles on top, a street, then the houses; land climbs behind ----------
  const mWall = ps({ base: "#b9b0a2", metres: 6, cracks: 18, seed: 4 }), mCob = ps({ base: "#cfc3ae", metres: 3, cracks: 30, seed: 9 }), mCap = ps({ base: "#d9d2c4", metres: 2, cracks: 6, seed: 2 });
  A.box(140, Y + 2.8, 60, mWall, 0, (Y - 3.2) / 2, QUAY_FRONT - 30, 0);   // top 0.2 m under the cobbles: its ink shell must stay hidden
  A.box(140, 0.3, 59.6, mCob, 0, Y - 0.105, QUAY_FRONT - 30.2, 0);
  for (let x = -66; x < 66; x += 2.2) A.box(2.15, 0.36, 0.7, mCap, x + 1.1, Y - 0.02, QUAY_FRONT - 0.32, 0.03);   // cap stones on the edge
  // big stone courses on the wall face (light painted lip every 0.75 m)
  for (let y = -0.4; y < Y; y += 0.75) A.box(140, 0.06, 0.08, ps({ base: "#8f877a", metres: 4, cracks: 4, seed: 6 }), 0, y, QUAY_FRONT + 0.02, 0);
  // green algae band at the waterline
  A.box(140, 0.35, 0.1, fp("#4f7a52", 0.9), 0, 0.05, QUAY_FRONT + 0.03, 0);
  // land behind: two terraces and a green hill
  A.box(140, 4, 30, ps({ base: "#c4b7a0", metres: 6, cracks: 10, seed: 12 }), 0, Y + 1.5, -66, 0);
  A.box(140, 0.4, 30, fp("#6fae55", 0.95), 0, Y + 3.6, -66, 0);

  // ---------- HOUSES: two rows of colourful houses (second row higher up), chimneys smoke ----------
  const PAL = [["#f2c94c", "#c8553a"], ["#7fc4e8", "#3e5f8a"], ["#f08a6c", "#7a3a2a"], ["#f6efe2", "#2f6f8f"], ["#a7d17a", "#8a4a2a"], ["#e9a2c0", "#5a3a6a"], ["#f4b45c", "#36577e"], ["#b8d8e8", "#b0442e"]];
  const chimneys: THREE.Vector3[] = [];
  let k = 0;
  for (let x = -46; x < 46; k++) { const w = 4.2 + 2 * hash(k), p = PAL[k % PAL.length];
    chimneys.push(house(A, [x + w / 2, Y, -31.5 - hash(k + 9) * 0.6], 0, { w, d: 6, floors: 2 + (hash(k + 3) > 0.5 ? 1 : 0), wall: p[0], roof: p[1], trim: "#fbf6ec", shutter: ["#2f7a5a", "#2f5f9a", "#b8402e"][k % 3], seed: k + 1 }));
    x += w + 0.15; }
  for (let x = -50; x < 50; k++) { const w = 4.6 + 2 * hash(k), p = PAL[(k + 3) % PAL.length];
    chimneys.push(house(A, [x + w / 2, Y + 3.8, -54 - hash(k + 5) * 2], 0, { w, d: 6, floors: 2 + (hash(k + 7) > 0.6 ? 1 : 0), wall: p[0], roof: p[1], trim: "#fbf6ec", shutter: ["#2f5f9a", "#b8402e", "#2f7a5a"][k % 3], seed: k + 1 }));
    x += w + 0.4; }
  // a church tower up on the hill (landmark, far)
  A.box(4, 13, 4, fp("#efe6d6", 0.85), 6, Y + 3.8 + 6.5, -62, 0.05); A.at([6, Y + 3.8 + 13, -62], [0, Math.PI / 4, 0], 1, () => A.put(new THREE.ConeGeometry(3.2, 5, 4), fp("#3e5f8a", 0.7), [0, 2.5, 0]));
  A.box(1.2, 1.6, 0.1, fp("#2d4a6a", 0.3), 6, Y + 3.8 + 10, -59.95, 0.02);

  // ---------- PIER: plank deck on piles, stringers, bollards, lamps, cargo ----------
  const pL = PIER.z1 - PIER.z0, pC = (PIER.z0 + PIER.z1) / 2, pWd = PIER.x1 - PIER.x0;
  const mDeck = pw({ base: "#d2a066", width: 0.24, metres: 1.9, len: 2.6, grain: 1, edge: 0.2, knots: 3, seed: 5 }), mPile = pw({ base: "#7a5232", width: 0.12, metres: 1, vertical: true, len: 0, nails: false, seed: 8 });
  A.box(pWd, 0.2, pL, mDeck, 0, Y - 0.1, pC, 0.02);
  for (const x of [PIER.x0 + 0.1, PIER.x1 - 0.1]) A.box(0.2, 0.3, pL, pw({ base: "#9a6a3e", width: 0.3, metres: 2, len: 0, seed: 3 }), x, Y - 0.32, pC, 0.02);   // stringers
  for (let z = PIER.z0 + 1.5; z <= PIER.z1; z += 2.5) for (const x of [PIER.x0 + 0.15, PIER.x1 - 0.15]) { A.cyl(0.17, Y + 3.2, mPile, x, (Y - 3.2) / 2 - 0.05, z, [0, 0, 0], 12); A.box(0.36, 0.1, 0.36, fp("#4f7a52", 0.9), x, 0.05, z, 0.04); }
  for (let z = PIER.z0 + 3; z <= PIER.z1 - 1; z += 5) for (const x of [PIER.x0 + 0.25, PIER.x1 - 0.25]) bollard(A, [x, Y, z]);
  for (const z of [-17, -11, 5]) lampPost(A, [PIER.x0 + 0.2, Y, z], -Math.PI / 2);
  // the end of the pier: a ladder down to the water
  for (let y = -0.6; y < Y; y += 0.35) A.box(0.6, 0.05, 0.05, pm("#3a3e44"), 0, y, PIER.z1 + 0.08, 0);
  // cargo on the pier and the quay (4-6 dense corners)
  barrel(A, [1.45, Y, -15.4]); barrel(A, [1.1, Y, -16.2], 0.8, "#a8683a"); crate(A, [-1.3, Y, -18.8], 0.75, 0.2); crate(A, [-1.25, Y, -18.8 + 0.05], 0.5, -0.3, "#d8a868");
  crate(A, [10.6, Y, -27.6], 0.8, 0.1); crate(A, [11.5, Y, -27.7], 0.7, -0.2, "#b88048"); crate(A, [11.0, Y + 0.8, -27.6], 0.6, 0.5); barrel(A, [12.4, Y, -27.2]); barrel(A, [13.1, Y, -27.6], 0.8, "#c08648");
  barrel(A, [-15.5, Y, -23.6]); crate(A, [-16.6, Y, -24.0], 0.8, 0.3);
  // fish baskets and a net on the quay near the pier
  for (let i = 0; i < 3; i++) { A.cyl(0.32, 0.4, pw({ base: "#c69a58", width: 0.05, metres: 0.4, vertical: true, len: 0, seed: 11 }), -3.2 - i * 0.75, Y + 0.2, -24.2 - (i % 2) * 0.4, [0, 0, 0], 14, 0.36);
    for (let j = 0; j < 4; j++) A.ball(0.12, fp(["#9fb8c8", "#c8d6de", "#7f9cb0"][j % 3], 0.4), -3.2 - i * 0.75 + (j - 1.5) * 0.12, Y + 0.42, -24.2 - (i % 2) * 0.4, [1.6, 0.6, 0.8]); }
  // mooring posts on the quay edge
  for (const x of [-18, -5, 23]) bollard(A, [x, Y, QUAY_FRONT - 0.7]);
  // ---------- THE SLIPWAY: two greased timber rails from under the iron boat to the quay edge, cradle blocks under the keel; the rope's bollard behind ----------
  { const S = IRON_BOAT.slip, mRail = pw({ base: "#6e4a2c", width: 0.25, metres: 2, len: 0, seed: 81 }), mBlk = pw({ base: "#8a5a32", width: 0.2, metres: 0.8, len: 0, seed: 82 });
    for (const dx of [-2.6, 0, 2.6]) { A.box(0.3, 0.14, 4.2, mRail, S[0] + dx, Y + 0.07, S[1] + 0.5, 0.02); A.box(0.55, 0.32, 0.7, mBlk, S[0] + dx, Y + 0.16, S[1], 0.03); }
    bollard(A, [ROPE.bollard[0], Y, ROPE.bollard[1]]); }
  // ---------- BARNABY'S TICKET STALL: a little table with a striped awning and a board ----------
  { const T = STALL.at, mT = pw({ base: "#1f4f9a", width: 0.2, metres: 1.2, len: 0, seed: 83 });
    A.box(1.7, 0.08, 0.75, pw({ base: "#e8c89a", width: 0.2, metres: 1.2, len: 1.6, seed: 84 }), T[0], Y + 0.92, T[1], 0.02); A.box(1.6, 0.85, 0.06, mT, T[0], Y + 0.45, T[1] + 0.34, 0.02);
    for (const s of [-1, 1]) A.box(0.08, 2.3, 0.08, mT, T[0] + s * 0.82, Y + 1.15, T[1] - 0.35, 0.01);
    for (let i = 0; i < 6; i++) A.box(0.29, 0.06, 0.9, fp(i % 2 ? "#f4f0e6" : "#c8322a", 0.8), T[0] - 0.73 + i * 0.29, Y + 2.3, T[1] - 0.05, 0.01, [0.25, 0, 0]);
    for (let i = 0; i < 3; i++) A.box(0.04, 0.003, 0.07, fp("#fff8e8", 0.6), T[0] + 0.45 + i * 0.012, Y + 0.97 + i * 0.006, T[1] - 0.05, 0, [0, 0.3 * i, 0]); }

  // ---------- SALTMOUTH arch over the pier root ----------
  const mArch = pw({ base: "#3f6f9a", width: 0.2, metres: 1.5, vertical: true, len: 0, seed: 21 });
  for (const s of [-1, 1]) { A.box(0.3, 4.6, 0.3, mArch, s * 2.15, Y + 2.3, PIER.z0 + 1.2, 0.04); A.box(0.5, 0.3, 0.5, mCap, s * 2.15, Y + 0.15, PIER.z0 + 1.2, 0.04); }
  A.box(5.0, 0.32, 0.36, mArch, 0, Y + 4.5, PIER.z0 + 1.2, 0.05);
  const sMain = signBoard("SALTMOUTH", 3.9, 0.95, { bg: "#f6e6c0", fg: "#1f3f6a", edge: "#2b4f78" }); sMain.position.set(0, Y + 3.85, PIER.z0 + 1.42); root.add(sMain);

  // ---------- SMITHY: stone back wall, timber posts, a tiled lean-to roof, the forge with glowing coals, anvil, tools ----------
  const S = SMITHY.at, mBeam = pw({ base: "#6e4526", width: 0.2, metres: 1.4, vertical: true, len: 0, seed: 31 }), mTile = fp("#a8432e", 0.75), mSt = ps({ base: "#9d958a", metres: 3, cracks: 14, seed: 15 });
  A.box(7, 4.2, 0.5, mSt, S[0], Y + 2.1, S[1] - 2.6, 0.04);                          // back wall
  for (const s of [-1, 1]) A.box(0.4, 3.6, 5.0, pw({ base: "#a8703c", width: 0.22, metres: 1.6, vertical: true, len: 0, seed: 33 }), S[0] + s * 3.3, Y + 1.8, S[1] - 0.2, 0.03);   // side walls
  for (const s of [-1, 1]) A.box(0.28, 3.6, 0.28, mBeam, S[0] + s * 3.25, Y + 1.8, S[1] + 2.3, 0.03);   // front posts
  A.box(7.0, 0.28, 0.3, mBeam, S[0], Y + 3.55, S[1] + 2.3, 0.03);
  A.at([S[0], Y + 4.1, S[1] - 0.2], [0.32, 0, 0], 1, () => { A.box(7.8, 0.14, 6.3, mTile, 0, 0, 0, 0.03); for (let z = -2.9; z < 3.2; z += 0.42) A.box(7.82, 0.06, 0.08, fp("#7c2e20", 0.8), 0, 0.09, z, 0.01); });
  const sSm = signBoard("SMITHY", 2.6, 0.7, { bg: "#2b2f38", fg: "#ffb04a", edge: "#14161a" }); sSm.position.set(S[0], Y + 3.0, S[1] + 2.48); root.add(sSm);
  // the forge: stone hearth, hood and chimney, coals glowing
  const Fg = FORGE.at; A.box(1.8, 0.95, 1.3, mSt, Fg[0], Y + 0.48, Fg[1], 0.05); A.box(1.5, 0.15, 1.0, fp("#2a2422", 0.9), Fg[0], Y + 1.0, Fg[1], 0.02);
  A.put(new THREE.CylinderGeometry(0.35, 1.0, 1.1, 4, 1), mSt, [Fg[0], Y + 2.55, Fg[1]], [0, Math.PI / 4, 0]); A.box(0.6, 2.6, 0.6, mSt, Fg[0], Y + 4.2, Fg[1], 0.03);
  const coals = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 0.8), new THREE.MeshStandardMaterial({ color: "#ff8a2a", emissive: new THREE.Color("#ff5a10"), emissiveIntensity: 2.0, roughness: 0.8 }));
  coals.position.set(Fg[0], Y + 1.12, Fg[1]); root.add(coals);
  const forgeLight = new THREE.PointLight("#ff8a3a", 8, 9, 1.6); forgeLight.position.set(Fg[0] + 0.3, Y + 1.7, Fg[1] + 0.8); root.add(forgeLight);
  // bellows, water tub, tool rack with hammers and tongs, horseshoes on the wall
  A.box(0.9, 0.25, 0.6, pw({ base: "#7a4a2a", width: 0.1, metres: 0.6, len: 0, seed: 41 }), Fg[0] + 1.6, Y + 0.9, Fg[1] - 0.2, 0.05, [0, 0, 0.2]);
  A.cyl(0.45, 0.6, pw({ base: "#8a5a32", width: 0.08, metres: 0.6, vertical: true, len: 0, seed: 42 }), S[0] + 2.2, Y + 0.3, S[1] + 0.8, [0, 0, 0], 18, 0.5); A.cyl(0.42, 0.02, fp("#3d6f8a", 0.2), S[0] + 2.2, Y + 0.56, S[1] + 0.8, [0, 0, 0], 18);
  A.box(2.6, 0.1, 0.12, mBeam, S[0] + 1.3, Y + 2.2, S[1] - 2.3, 0.02);
  for (let i = 0; i < 6; i++) { const x = S[0] + 0.3 + i * 0.4; A.box(0.04, 0.6, 0.04, mBeam, x, Y + 1.85, S[1] - 2.25, 0.01); A.box(0.16, 0.08, 0.08, pm("#3c424c"), x, Y + 1.55, S[1] - 2.25, 0.01); }
  for (let i = 0; i < 5; i++) A.put(new THREE.TorusGeometry(0.11, 0.022, 6, 14, Math.PI * 1.4), pm("#4a505a"), [S[0] - 2.4 + i * 0.32, Y + 2.7, S[1] - 2.33], [0, 0, -Math.PI * 0.2]);
  anvil(A, [ANVIL.at[0], Y, ANVIL.at[1]], 0.15);
  // the glowing iron bar he beats on the anvil ("only knew IRON")
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.07), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffb040").multiplyScalar(1.6), toneMapped: false }));
  bar.position.set(ANVIL.at[0] + 0.12, Y + ANVIL.top + 0.025, ANVIL.at[1] + 0.12); bar.rotation.y = 0.35; root.add(bar);
  // a pile of iron plates leaning on the smithy wall (the iron boat's plates come from here)
  for (let i = 0; i < 4; i++) A.box(1.4, 1.0, 0.04, pm("#5d6670", { rough: 0.38, metal: 0.25 }), S[0] - 4.7, Y + 0.5, S[1] + 0.8 + i * 0.07, 0.01, [0.18, Math.PI / 2, 0]);
  const sFerry = signBoard("FERRY", 1.6, 0.55, { bg: "#f2e6cc", fg: "#7a2a1e" }); sFerry.position.set(FERRY.at[0] - 1.5, Y + 2.2, QUAY_FRONT - 0.9); root.add(sFerry);
  A.box(0.12, 2.2, 0.12, mBeam, FERRY.at[0] - 1.5, Y + 1.1, QUAY_FRONT - 1.0, 0.02);
  // Barnaby's sign: big, on two posts behind his berth
  const sB = signBoard("BARNABY'S BOATS", 4.6, 1.0, { bg: "#fff4dc", fg: "#b8322a", edge: "#1f4f9a" }); sB.position.set(BARNABY_BOAT.at[0], Y + 3.2, QUAY_FRONT - 2.4); root.add(sB);
  for (const s of [-1, 1]) A.box(0.18, 3.6, 0.18, pw({ base: "#1f4f9a", width: 0.2, metres: 1.2, vertical: true, len: 0, seed: 51 }), BARNABY_BOAT.at[0] + s * 2.1, Y + 1.8, QUAY_FRONT - 2.5, 0.03);
  const sSt = signBoard("FRONT ROW · 1 COIN", 1.6, 0.42, { bg: "#fff4dc", fg: "#b8322a", edge: "#1f4f9a" }); sSt.position.set(STALL.at[0], Y + 0.55, STALL.at[1] + 0.38); root.add(sSt);
  const sFish = signBoard("FRESH FISH", 2.0, 0.6, { bg: "#dff0f6", fg: "#1f5f8a" }); sFish.position.set(-4.5, Y + 2.6, -31.3); root.add(sFish);

  // ---------- a lighthouse on a breakwater (far right, gives the bay depth) ----------
  A.box(5, 3, 40, ps({ base: "#a89f90", metres: 5, cracks: 10, seed: 61 }), 46, 0.3, 2, 0);
  for (let i = 0; i < 6; i++) A.cyl(1.9 - i * 0.12, 1.6, fp(i % 2 ? "#f4f0e6" : "#d8402e", 0.6), 46, 1.8 + i * 1.6 + 0.8, 18, [0, 0, 0], 20, 1.9 - (i + 1) * 0.12);
  A.cyl(1.0, 1.0, new THREE.MeshStandardMaterial({ color: "#fff2c0", emissive: new THREE.Color("#ffcf6a"), emissiveIntensity: 0.6 }), 46, 12.4, 18, [0, 0, 0], 14); A.put(new THREE.ConeGeometry(1.3, 1.2, 14), fp("#2d3a4a", 0.6), [46, 13.5, 18]);

  const set = A.done(); root.add(set);
  const R = new Ropes();
  R.coil([-0.9, Y + 0.01, -12.5], 0.38, 6, 0.02); R.coil([1.2, Y + 0.01, 1.5], 0.32, 5, 0.018); R.coil([-6.2, Y + 0.01, -23.4], 0.4, 6, 0.02);
  // mooring lines from the boats to the bollards
  const ropes = R.mesh(ropeMat("#c9a46a")); root.add(ropes);
  // the launch rope: hull → bollard (taut), cut on "cut": then a frayed stub on the bollard and the other end whips away with the boat
  const RB: [number, number, number] = [ROPE.bollard[0], Y + 0.55, ROPE.bollard[1]], RC: [number, number, number] = [(RB[0] + ROPE.hull[0]) / 2, (RB[1] + ROPE.hull[1]) / 2 - 0.05, (RB[2] + ROPE.hull[2]) / 2];
  const R1 = new Ropes(); R1.rope(RB, ROPE.hull, { sag: 0.02, r: 0.035 }); const launchRope = R1.mesh(ropeMat("#c9a46a")); root.add(launchRope);
  const R2 = new Ropes(); R2.rope(RB, [RB[0] + 0.25, Y + 0.05, RB[2] + 0.55], { sag: 0.15, r: 0.035 }); const stubRope = R2.mesh(ropeMat("#c9a46a")); root.add(stubRope);
  root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).receiveShadow = true; });
  inkOutline(set, { width: 0.02, min: 2.2, max: 5 });

  // ---------- BOATS ----------
  type Boat = { ship: Ship; at: [number, number]; ry: number; L: number; B: number; sink?: (F: number) => { dy: number; rx: number; rz: number }; steady?: boolean;
    /** a scripted place (x, y, z, rx) that replaces the floating; onWater = 1 adds the waves */ place?: (F: number) => { x: number; y: number; z: number; rx: number; onWater: number } };
  const boats: Boat[] = [];
  const addBoat = (o: ShipOpts, at: [number, number], ry: number, sink?: Boat["sink"], extra: Partial<Boat> = {}) => { const s = buildShip(o); s.sides.forEach((m) => { m.castShadow = false; }); root.add(s.g); inkOutline(s.g, { width: 0.018, min: 2.2, max: 5 }); const b: Boat = { ship: s, at: [at[0], at[1]], ry, L: o.length, B: o.beam, sink, ...extra }; boats.push(b); return b; };
  const iron = addBoat(boatOpts(IRON_BOAT.length, IRON_BOAT.beam, { tint: "#8d98a4", iron: true, bulwarkIn: "#7a8590", rail: "#3c424c", sail: "#e9dcc0", flagDraw: flagIron, deckCol: "#a88a64", mast: { s: 0.45, height: 6.2 }, bowsprit: 1.6 }), IRON_BOAT.slip, IRON_BOAT.ry, undefined, { place: ironBoat });
  WOOD_BOATS.forEach((w, i) => addBoat(boatOpts(w.length, w.beam, { tint: w.hull, sail: w.sail, stripes: [{ y0: 0.95 * (w.beam / 3.2) + 0.25, y1: 0.95 * (w.beam / 3.2) + 0.42, color: w.stripe }], flagDraw: flagTown(["#2f62c9", "#2f9a6e", "#c8553a"][i]) }), w.at, w.ry));
  const barnaby = addBoat(boatOpts(BARNABY_BOAT.length, BARNABY_BOAT.beam, { tint: "#b8322a", sail: "#fff8ea", bulwarkIn: "#f4f0e6", rail: "#e8c89a", deckCol: "#e6bf86",
    stripes: [{ y0: 1.45, y1: 1.7, color: "#f4f0e6" }, { y0: -0.05, y1: 0.3, color: "#1f4f9a" }], flagDraw: flagB, mast: { s: 0.46, height: 10 }, bowsprit: 3.2 }), BARNABY_BOAT.at, BARNABY_BOAT.ry, barnabyBoatSink, { steady: true });
  const ferry = addBoat(boatOpts(FERRY.length, FERRY.beam, { tint: "#857868", sailless: true, bulwarkIn: "#8a7a66", rail: "#7a6a58", deckCol: "#a89478", mast: { s: 0.5, height: 4.2 }, bowsprit: 1.2, flagDraw: flagTown("#8a8070") }), FERRY.at, FERRY.ry);
  // splinters of Barnaby's deck (fly up on "snapped") and the plank that floats by his head ("Wood floats")
  const mSpl = pw({ base: "#c89356", width: 0.12, metres: 0.8, len: 0, seed: 73 });
  const splinters = Array.from({ length: 14 }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5 + 0.6 * hash(i + 40), 0.05, 0.12 + 0.08 * hash(i + 41)), mSpl); m.castShadow = true; root.add(m); return m; });
  const plank = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.26), pw({ base: "#c89356", width: 0.26, metres: 1.4, len: 0, seed: 72 })); plank.castShadow = true; root.add(plank);

  // ---------- LIVING THINGS: gulls, smoke, sparks, ripples ----------
  const gullMat = new THREE.MeshStandardMaterial({ color: "#fbfbf6", roughness: 0.8, side: THREE.DoubleSide }), gullDark = new THREE.MeshStandardMaterial({ color: "#3a3f48", roughness: 0.8, side: THREE.DoubleSide });
  const mkGull = () => { const g = new THREE.Group(), b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), gullMat); b.scale.set(1.9, 0.9, 0.9); g.add(b);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), gullMat); head.position.set(0.24, 0.06, 0); g.add(head);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.1, 6), new THREE.MeshStandardMaterial({ color: "#f2b030" })); beak.rotation.z = -Math.PI / 2; beak.position.set(0.34, 0.05, 0); g.add(beak);
    const wings: THREE.Mesh[] = []; for (const s of [1, -1]) { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute([0.08, 0, 0, -0.12, 0, 0, -0.05, 0, 0.55 * s, 0.05, 0, 0.42 * s], 3)); geo.setIndex(s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]); geo.computeVertexNormals();
      const w = new THREE.Mesh(geo, gullMat); const tip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.005, 0.1), gullDark); tip.position.set(-0.02, 0, 0.5 * s); w.add(tip); g.add(w); wings.push(w); }
    g.traverse((o) => { o.castShadow = true; }); root.add(g); return { g, wings }; };
  const gulls = Array.from({ length: 7 }, mkGull);
  const smokeMat = (c: string, o: number) => new THREE.SpriteMaterial({ map: softDot(), color: c, transparent: true, opacity: o, depthWrite: false });
  const smoke: { s: THREE.Sprite; base: THREE.Vector3; ph: number; rise: number; size: number }[] = [];
  chimneys.forEach((c, i) => { if (i % 2) return; for (let j = 0; j < 4; j++) { const s = new THREE.Sprite(smokeMat("#eef0f4", 0.5)); root.add(s); smoke.push({ s, base: c.clone(), ph: j / 4 + hash(i) , rise: 3.2, size: 1.2 }); } });
  for (let j = 0; j < 6; j++) { const s = new THREE.Sprite(smokeMat("#cfd2d8", 0.55)); root.add(s); smoke.push({ s, base: new THREE.Vector3(FORGE.at[0], Y + 5.5, FORGE.at[1]), ph: j / 6, rise: 4, size: 1.4 }); }
  // sparks: one burst per hammer hit (anvil and hull), additive dots with gravity
  const NSP = 48, sparkGeo = new THREE.BufferGeometry(); sparkGeo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(NSP * 3 * 2), 3));
  const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ map: softDot(), color: "#ffc25a", size: 0.13, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  sparks.frustumCulled = false; root.add(sparks);
  const NSPL = 420, splashGeo = new THREE.BufferGeometry(); splashGeo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(NSPL * 3), 3));
  const splash = new THREE.Points(splashGeo, new THREE.PointsMaterial({ map: softDot(), color: "#f4fbff", size: 0.36, transparent: true, depthWrite: false })); splash.frustumCulled = false; root.add(splash);
  const W = IRON_BOAT.water, BD = MARKS.barnabyDeck;
  const SPLASH = [{ f: BEATS.splash - 2, p: [W[0], 0.1, W[1] - 1.4], n: 140, v: 4.2, up: 7.5 }, { f: BEATS.splash, p: [W[0] - 3.2, 0.1, W[1] - 0.6], n: 70, v: 3.0, up: 5.5 }, { f: BEATS.splash + 3, p: [W[0] + 3.2, 0.1, W[1] - 0.6], n: 70, v: 3.0, up: 5.5 },
    { f: BEATS.float + 1, p: [W[0], 0.1, W[1] + 1.6], n: 40, v: 2.0, up: 2.6 }, { f: BEATS.snap + 4, p: [BD[0] + 0.6, 0.1, BD[1]], n: 70, v: 2.6, up: 4.0 }, { f: BEATS.snap + 14, p: [BD[0], 0.1, BD[1]], n: 60, v: 2.0, up: 3.2 }];
  scene.add(root);

  // the characters' group: on the quay and pier deck, 1 unit = 1 D; Barnaby's group rides his deck
  const chars = new THREE.Group(); chars.scale.setScalar(D_SCALE); chars.position.y = Y; root.add(chars);
  const barnabyChars = new THREE.Group(); barnabyChars.scale.setScalar(D_SCALE); barnaby.ship.deck.add(barnabyChars);

  const gullPath = (i: number, t: number, F: number) => {
    // gull 0 sits on a pile by the iron boat and lifts off at f14; the others circle over the harbour
    if (i === 0) { const k = ramp(F, 14, 60), p0 = new THREE.Vector3(PIER.x1 - 0.15, Y + 0.12, -4.0 + 0.0);
      const p = p0.clone().add(new THREE.Vector3(3 * k * k, 4 * k, 3 * k)); return { p, yaw: -0.6, flap: k > 0 ? 1 : 0, bank: 0 }; }
    const c = [[-2, -6], [-10, 2], [8, -10], [-6, -14], [4, 4], [-14, -18]][i - 1], r = 6 + 3 * hash(i), w = 0.35 + 0.1 * hash(i + 3), a = t * w * (i % 2 ? 1 : -1) + i * 1.7;
    const p = new THREE.Vector3(c[0] + r * Math.cos(a), 9.5 + 2 * hash(i + 1) + 0.6 * Math.sin(t * 0.7 + i), c[1] + r * Math.sin(a));
    return { p, yaw: -a - (i % 2 ? Math.PI : 0) + (i % 2 ? 0 : Math.PI) , flap: 0.6, bank: (i % 2 ? 1 : -1) * 0.35 }; };

  /** where the current hammer hit lands (world) and how long ago it was (frames) */
  const hitAt = (F: number): { p: THREE.Vector3; age: number } | null => {
    if (F >= BEATS.chop && F < BEATS.chop + 16) return { p: new THREE.Vector3(RC[0], RC[1], RC[2]), age: F - BEATS.chop };
    if (F >= BEATS.knockIron && F < BEATS.knockIron + 14) return { p: new THREE.Vector3(6.75, Y + 1.15, IRON_BOAT.slip[1] - IRON_BOAT.beam / 2 + 0.05), age: F - BEATS.knockIron };
    return null; };

  return { root, L, sea, chars, barnabyChars, boats, iron, barnaby, ferry,
    load: async () => { await L.load(skyUrls(staticFile)); await texturesReady(); },
    /** everything at frame F: boats float, ferry sinks, gulls, smoke, sparks, plank. Returns the light for the characters */
    update: (F: number, cam: THREE.PerspectiveCamera) => {
      const t = 3 + F / 30, e = L.blend("afternoon", "afternoon", 0);
      const kick = (hs: number[], a: number) => { let v = 0; for (const h of hs) { const d = F - h; if (d >= 0 && d < 40) v += a * Math.exp(-d / 10) * Math.sin(d * 0.45); } return v; };
      void kick;
      for (const b of boats) { if (b.place) { const q = b.place(F); b.at[0] = q.x; b.at[1] = q.z; const f = sea.floatHull(q.x, q.z, b.ry, b.L, b.B, t);
          b.ship.g.position.set(q.x, q.y + q.onWater * (f.y * 0.6 - 0.05), q.z); b.ship.g.rotation.set(q.rx + q.onWater * f.rx * 0.6, b.ry, q.onWater * f.rz * 0.6, "YXZ"); continue; }
        const f = sea.floatHull(b.at[0], b.at[1], b.ry, b.L, b.B, t), s = b.sink ? b.sink(F) : { dy: 0, rx: 0, rz: 0 }, w = b.steady ? 0.25 : 0.6;
        b.ship.g.position.set(b.at[0], (b.steady ? 0 : f.y * 0.6) - 0.05 + s.dy, b.at[1]); b.ship.g.rotation.set(f.rx * w + s.rx, b.ry, f.rz * w + s.rz, "YXZ"); }
      barnaby.ship.sails.forEach((c) => { c.visible = F < 1601; });
      launchRope.visible = F < BEATS.chop; stubRope.visible = F >= BEATS.chop;
      root.updateMatrixWorld(true);
      L.light.fit(cam, 30, 16); scene.userData.camera = cam;
      sea.foam = boats.filter((b) => !(b.place && b.place(F).onWater === 0)).map((b) => { const c = Math.cos(b.ry), s = Math.sin(b.ry); return { a: [b.at[0] - c * b.L * 0.45, b.at[1] + s * b.L * 0.45] as [number, number], b: [b.at[0] + c * b.L * 0.42, b.at[1] - s * b.L * 0.42] as [number, number], r: b.B * 0.3, k: 0.25 }; });
      sea.update(t, cam, { ...e.sea, sun: e.sun, sunCol: e.sunCol });
      boats.forEach((b) => b.ship.update(t, e.sun, e.sunCol, cam)); ropeTime.value = t;
      // forge flicker (flames only ±4 %)
      forgeLight.intensity = 8 * (1 + 0.04 * Math.sin(F * 1.7) * Math.sin(F * 0.53));
      // the deck snaps: splinters burst up from under his boots and fall into the water
      splinters.forEach((m, i) => { const d = (F - BEATS.snap) / 30; m.visible = d >= 0 && d < 2.5; if (!m.visible) return;
        const a = hash(i * 3 + 5) * Math.PI * 2, v = 1.2 + 2.2 * hash(i * 7 + 1), up = 3 + 3 * hash(i * 5 + 2), MB = MARKS.barnabyDeck;
        const y = Math.max(sea.height(MB[0], MB[1], t) + 0.02, 1.2 + up * d - 4.9 * d * d); m.position.set(MB[0] + Math.cos(a) * v * Math.min(d, 1.2), y, MB[1] + Math.sin(a) * v * Math.min(d, 1.2));
        m.rotation.set(y > 0.1 ? d * (4 + 6 * hash(i)) : 0.05, a + d * 2, y > 0.1 ? d * 5 * hash(i + 9) : 0.04); });
      // "Wood floats": a plank of his deck drifts past his head
      { const x = MARKS.barnabyDeck[0] - 1.2 + 0.012 * (F - 1560), z = MARKS.barnabyDeck[1] + 0.7; plank.visible = F >= 1560;
        plank.position.set(x, sea.height(x, z, t) + 0.035, z); plank.rotation.set(0.05 * Math.sin(t * 1.6), 0.4 + 0.002 * F, 0.05 * Math.sin(t * 2.1)); }
      // splashes: white drops thrown up and falling back (the plank, the sinking ferry)
      { const pos = splashGeo.attributes.position as THREE.BufferAttribute; let n = 0;
        for (const s of SPLASH) { const d = (F - s.f) / 30; if (d < 0 || d > 1.1) continue;
          for (let i = 0; i < s.n && n < NSPL; i++, n++) { const a = hash(i * 5 + s.f) * Math.PI * 2, v = s.v * (0.4 + 0.6 * hash(i * 9 + 1)), up = s.up * (0.6 + 0.6 * hash(i * 3 + 7));
            pos.setXYZ(n, s.p[0] + Math.cos(a) * v * d, Math.max(-0.2, s.p[1] + up * d - 4.9 * d * d), s.p[2] + Math.sin(a) * v * d); } }
        for (; n < NSPL; n++) pos.setXYZ(n, 0, -50, 0); pos.needsUpdate = true; }
      // gulls
      gulls.forEach((g, i) => { const q = gullPath(i, t, F); g.g.position.copy(q.p); g.g.rotation.set(q.bank, q.yaw, 0, "YXZ"); const fl = q.flap * Math.sin(t * 14 + i);
        g.wings[0].rotation.x = -0.15 - 0.6 * fl; g.wings[1].rotation.x = 0.15 + 0.6 * fl; });
      // smoke puffs rise, grow and fade, drifting with the wind
      smoke.forEach((s) => { const k = (t * 0.12 + s.ph) % 1; s.s.position.copy(s.base).add(new THREE.Vector3(1.6 * k, s.rise * k, -0.6 * k)); s.s.scale.setScalar(s.size * (0.5 + 1.3 * k)); (s.s.material as THREE.SpriteMaterial).opacity = 0.55 * Math.sin(Math.PI * k); });
      // sparks
      { const h = hitAt(F), pos = sparkGeo.attributes.position as THREE.BufferAttribute; sparks.visible = !!h;
        if (h) for (let i = 0; i < NSP; i++) { const a = hash(i * 3 + 1) * Math.PI * 2, v = 2.2 + 2.5 * hash(i * 7 + 2), up = 1.5 + 2.5 * hash(i * 5 + 3), tt = h.age / 30;
          pos.setXYZ(i, h.p.x + Math.cos(a) * v * tt, h.p.y + up * tt - 4.9 * tt * tt, h.p.z + Math.sin(a) * v * tt); }
        pos.needsUpdate = true; (sparks.material as THREE.PointsMaterial).opacity = h ? 1 - h.age / 14 : 0; }
      INK.color.set("#24120a");
      return { ...e, night: 0 };
    },
    /** site light on a group of characters: sun colour on the lit side, sky on the shaded side, the forge as a warm lamp near the smithy */
    siteLight: (group: THREE.Object3D, e: { character: { color: string; ambient: string } }) => {
      const p = group.worldToLocal(forgeLight.getWorldPosition(new THREE.Vector3()));
      const lamps: Lamp[] = [{ pos: [p.x, p.y, p.z], color: "#ff9a4a", strength: 0.9, reach: 5 / D_SCALE }];
      applySiteLight(group, { color: e.character.color, ambient: e.character.ambient, lamps });
    },
  };
};
