// Iron2 · the compositions: the short, the same without captions (for flaw_scan.py), the set alone (stop 3), and the skeleton debug view.
import React from "react";
import { Composition } from "remotion";
import { Iron2 } from "./Iron2";
import { FRAMES, FPS, WIDTH, HEIGHT } from "./layout";

export const Root: React.FC = () => (
  <>
    <Composition id="Iron2" component={Iron2} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: false }} />
    <Composition id="Iron2NoCaptions" component={Iron2} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: false, captions: false, audio: false }} />
    <Composition id="Iron2Set" component={Iron2} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: false, captions: false, audio: false, noChars: true }} />
    <Composition id="Iron2Skeleton" component={Iron2} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: true }} />
  </>
);
