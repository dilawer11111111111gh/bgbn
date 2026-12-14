// Iron20 · the compositions: the short, the same without captions (for flaw_scan.py), the set alone (stop 3), and the skeleton debug view.
import React from "react";
import { Composition } from "remotion";
import { Iron20 } from "./Iron20";
import { FRAMES, FPS, WIDTH, HEIGHT } from "./layout";

export const Root: React.FC = () => (
  <>
    <Composition id="Iron20" component={Iron20} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: false }} />
    <Composition id="Iron20NoCaptions" component={Iron20} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: false, captions: false, audio: false }} />
    <Composition id="Iron20Set" component={Iron20} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: false, captions: false, audio: false, noChars: true }} />
    <Composition id="Iron20Skeleton" component={Iron20} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: true }} />
  </>
);
