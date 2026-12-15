// Iron2 · THE SHORT: THE IRON BOAT part 2 (59 s) in the harbour of Saltmouth. Order inside every frame: camera → world (boats float, living things) → characters.
//   npx remotion still shorts/iron2/index.ts Iron2 out/iron2.png --frame=40 --scale=0.5 --gl=swangle
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildCharacter, disposeCharacter, type Env } from "../../kit/character/build";
import { addSkeletonOverlay, skeletonDebugDefault } from "../../kit/character/debug";
import { mountWorld } from "./world";
import { POSES, tobiasTool, barnabyProp, barnabyPose } from "./acting";
import { Diagram } from "./Diagram";
import { cam as camAt, WIDTH, HEIGHT, FPS, BEATS, shot } from "./layout";
import { WORDS } from "./words";

export type Iron2Props = { skeleton?: boolean; captions?: boolean; audio?: boolean; noChars?: boolean };

const Inner: React.FC<{ skeleton: boolean; noChars: boolean }> = ({ skeleton, noChars }) => {
  const F = useCurrentFrame();
  const { camera, scene, gl, advance, invalidate } = useThree(), cam = camera as THREE.PerspectiveCamera;
  const W = useMemo(() => mountWorld(scene, gl), [scene, gl]);
  const [handle] = useState(() => delayRender("skies and textures"));
  useEffect(() => { (async () => { try { await W.load(); } catch (e) { console.error(e); }
    advance(performance.now()); requestAnimationFrame(() => { advance(performance.now()); continueRender(handle); }); })(); }, [W, handle, advance]);

  const s = camAt(F), fwd = new THREE.Vector3(...s.target).sub(new THREE.Vector3(...s.pos)).normalize();
  cam.position.set(...s.pos); cam.up.set(0, 1, 0).applyAxisAngle(fwd, THREE.MathUtils.degToRad(s.roll)); cam.lookAt(...s.target);
  cam.fov = s.fov; cam.near = 0.05; cam.far = 2500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const e = W.update(F, cam);

  useLayoutEffect(() => {
    const made: { g: THREE.Group; parent: THREE.Object3D }[] = [];
    if (!noChars) for (const c of POSES) { const parent = c.on === "barnaby" ? W.barnabyChars : W.chars; if (!c.visible(F)) continue;
      const camD = parent.worldToLocal(cam.position.clone()), qInv = parent.getWorldQuaternion(new THREE.Quaternion()).invert();
      const keyD = new THREE.Vector3(...e.character.key.dir).applyQuaternion(qInv);
      const env: Env = { cam: [camD.x, camD.y, camD.z], light: [keyD.x, keyD.y, keyD.z], shadow: e.character.shadow, shadowStrength: e.character.shadowStrength, shadowLength: e.character.shadowLength };
      const q = F - (F % 2), Fq = shot(q) === shot(F) ? q : F;   // v5: characters move on twos (snappy cartoon timing), the camera stays smooth
      const g = buildCharacter(c.pose(Fq), c.style, env); if (skeleton) addSkeletonOverlay(g); parent.add(g); made.push({ g, parent }); }
    // props in hands (lit like the world, inked by their dark colours): Tobias's hammer or axe, Barnaby's tickets or coin, the tickets flying on "Impossible!"
    const add = (g: THREE.Group) => { g.traverse((o) => { o.castShadow = true; }); W.chars.add(g); made.push({ g, parent: W.chars }); };
    const tool = noChars ? null : tobiasTool(F);
    if (tool) { const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: "#b5824a", roughness: 0.7 }), iron = new THREE.MeshStandardMaterial({ color: "#3c424c", roughness: 0.35, metalness: 0.5 });
      if (tool.kind === "hammer") { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.8, 10), wood); h.position.y = 0.32; g.add(h);
        const hd = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.2), iron); hd.position.y = 0.72; g.add(hd); }
      else { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 1.9, 10), wood); h.position.y = 0.75; g.add(h);
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.07), new THREE.MeshStandardMaterial({ color: "#8e98a4", roughness: 0.3, metalness: 0.6 })); blade.position.set(0.26, 1.58, 0); g.add(blade);
        const edge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.075), new THREE.MeshStandardMaterial({ color: "#e8eef4", roughness: 0.2, metalness: 0.7 })); edge.position.set(0.58, 1.58, 0); g.add(edge); }
      g.position.set(...tool.grip); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...tool.dir)); add(g); }
    const card = (col: string) => new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.02), new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 }));
    const bp = noChars ? null : barnabyProp(F);
    if (bp) { const g = new THREE.Group();
      if (bp.kind === "tickets") for (let i = 0; i < 5; i++) { const c = card(i % 2 ? "#fff4dc" : "#f4d2c4"); c.position.set(0, 0.2, 0.05 * i); c.rotation.set(0, 0, -0.7 + 0.32 * i); c.translateY(0.22); g.add(c); }
      else { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.05, 28), new THREE.MeshBasicMaterial({ color: "#e4ebf2" })); c.rotation.x = Math.PI / 2; c.position.y = 0.3; g.add(c); }
      g.position.set(...bp.at); g.rotation.y = bp.turn; add(g); }
    if (!noChars && F >= BEATS.impossible && F < BEATS.impossible + 45) { const h = barnabyPose(BEATS.impossible).handR, d = (F - BEATS.impossible) / 30, g = new THREE.Group();
      for (let i = 0; i < 7; i++) { const c = card(i % 2 ? "#fff4dc" : "#f4d2c4"), a = i * 0.9, v = 1.2 + 0.5 * (i % 3);
        c.position.set(Math.cos(a) * v * d * 2, Math.max(-2.4, 2.6 * d * 2 - 5 * d * d * 2) + 0.2, Math.sin(a) * v * d * 2 + 0.4 * d); c.rotation.set(d * (3 + i), d * 4 + i, d * 2); g.add(c); }
      g.position.set(...h); add(g); }
    W.siteLight(W.chars, e); W.siteLight(W.barnabyChars, e);
    invalidate();
    return () => made.forEach(({ g, parent }) => { parent.remove(g); if (g.userData.noDispose !== true) disposeCharacter(g); });
  });
  return null;
};

/** word-by-word captions: the clause being said (up to 4 words), current word highlighted */
const Captions: React.FC = () => {
  const F = useCurrentFrame(), t = F / FPS;
  const i = WORDS.findIndex((w, j) => t >= w.s - 0.05 && t < (WORDS[j + 1]?.s ?? w.e + 0.4));
  if (i < 0) return null;
  const a = Math.floor(i / 3) * 3, line = WORDS.slice(a, a + 3);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 560, pointerEvents: "none" }}>
      <div style={{ maxWidth: 940, textAlign: "center", fontFamily: "Arial Black, Arial, sans-serif", fontSize: 84, lineHeight: 1.12, fontWeight: 900, textTransform: "uppercase" }}>
        {line.map((w, k) => { const on = a + k === i, shown = a + k <= i;
          return <span key={k} style={{ color: on ? "#ffd23a" : "#ffffff", opacity: shown ? 1 : 0, WebkitTextStroke: "11px #1a1010", paintOrder: "stroke", marginRight: 22,
            display: "inline-block", transform: `scale(${on ? 1.1 : 1})` }}>{w.t}</span>; })}
      </div>
    </AbsoluteFill>
  );
};

export const Iron2: React.FC<Iron2Props> = ({ skeleton, captions = true, audio = true, noChars = false }) => (
  <AbsoluteFill style={{ backgroundColor: "#cfe3f2" }}>
    <ThreeCanvas width={WIDTH} height={HEIGHT} shadows gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 80, near: 0.05, far: 2500 }}>
      <Inner skeleton={skeleton ?? skeletonDebugDefault()} noChars={noChars} />
    </ThreeCanvas>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 70% at 50% 48%, rgba(0,0,0,0) 62%, rgba(40,20,10,0.24) 100%)", pointerEvents: "none" }} />
    <Diagram />
    {captions && <Captions />}
    {audio && <Audio src={staticFile("iron2/voice.wav")} />}
  </AbsoluteFill>
);
