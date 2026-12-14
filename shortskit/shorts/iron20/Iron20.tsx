// Iron20 · THE SHORT: 20 s in the harbour of Saltmouth. Order inside every frame: camera → world (boats float, living things) → characters.
//   npx remotion still shorts/iron20/index.ts Iron20 out/iron20.png --frame=40 --scale=0.5 --gl=swangle
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildCharacter, disposeCharacter, type Env } from "../../kit/character/build";
import { addSkeletonOverlay, skeletonDebugDefault } from "../../kit/character/debug";
import { mountWorld } from "./world";
import { POSES, tobiasHammer } from "./acting";
import { cam as camAt, WIDTH, HEIGHT, FPS } from "./layout";
import { WORDS } from "./words";

export type Iron20Props = { skeleton?: boolean; captions?: boolean; audio?: boolean; noChars?: boolean };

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
      const g = buildCharacter(c.pose(F), c.style, env); if (skeleton) addSkeletonOverlay(g); parent.add(g); made.push({ g, parent }); }
    // Tobias's hammer: an iron head on an ash handle, held in his right hand (lit like the world, inked)
    const hm = noChars ? null : tobiasHammer(F);
    if (hm) { const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: "#b5824a", roughness: 0.7 }), iron = new THREE.MeshStandardMaterial({ color: "#3c424c", roughness: 0.35, metalness: 0.5 });
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.8, 10), wood); h.position.y = 0.32; g.add(h);
      const hd = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.2), iron); hd.position.y = 0.72; g.add(hd);
      g.traverse((o) => { o.castShadow = true; }); g.position.set(...hm.grip); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...hm.dir));
      W.chars.add(g); made.push({ g, parent: W.chars }); }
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

export const Iron20: React.FC<Iron20Props> = ({ skeleton, captions = true, audio = true, noChars = false }) => (
  <AbsoluteFill style={{ backgroundColor: "#cfe3f2" }}>
    <ThreeCanvas width={WIDTH} height={HEIGHT} shadows gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 80, near: 0.05, far: 2500 }}>
      <Inner skeleton={skeleton ?? skeletonDebugDefault()} noChars={noChars} />
    </ThreeCanvas>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 70% at 50% 48%, rgba(0,0,0,0) 62%, rgba(40,20,10,0.24) 100%)", pointerEvents: "none" }} />
    {captions && <Captions />}
    {audio && <Audio src={staticFile("iron20/voice.wav")} />}
  </AbsoluteFill>
);
