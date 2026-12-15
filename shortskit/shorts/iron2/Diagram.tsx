// Iron2 · THE SCIENCE DRAWING (f1008-1252), every picture on its word:
//   "A lump of iron" → a grey lump over the water · "sinks" → it drops to the bottom (SINKS stamp)
//   "but a hollow iron hull" → a second lump opens up into a hollow hull · "pushes away more water" → it sits in the water, arrows push the water aside, the level rises, the WATER bar grows
//   "than it weighs" → the IRON bar is much shorter · "so the water pushes it up" → big blue arrows push, the hull bobs up (FLOATS stamp)
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, Easing } from "remotion";
import { DIAGRAM } from "./layout";

const INK = "#1a1010", WATER = "#3f9fd8", WATER_D = "#2a78b4", IRON = "#7d8792", PAPER = "#fbf3e2";
const k = (f: number, a: number, b: number, ease = Easing.inOut(Easing.cubic)) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
const pop = (f: number, a: number) => interpolate(f, [a, a + 5, a + 9], [0, 1.18, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

/** the hull: a lump (t = 0) that opens into a hollow U (t = 1); w × h outer, wall thickness */
const hullPath = (cx: number, top: number, t: number) => {
  const w = 110 + 300 * t, h = 110 - 10 * t, wall = 110 * (1 - t) / 2 + 13 * t, r = 40 * t, x0 = cx - w / 2, x1 = cx + w / 2, y1 = top + h;
  const ix0 = x0 + wall, ix1 = x1 - wall, iy1 = y1 - wall * (t > 0.01 ? 1 : 0), ir = Math.max(0, r - wall * 0.6);
  const outer = `M ${x0} ${top} L ${x0} ${y1 - r} Q ${x0} ${y1} ${x0 + r} ${y1} L ${x1 - r} ${y1} Q ${x1} ${y1} ${x1} ${y1 - r} L ${x1} ${top}`;
  if (t < 0.02) return `${outer} Z`;
  return `${outer} L ${ix1} ${top} L ${ix1} ${iy1 - ir} Q ${ix1} ${iy1} ${ix1 - ir} ${iy1} L ${ix0 + ir} ${iy1} Q ${ix0} ${iy1} ${ix0} ${iy1 - ir} L ${ix0} ${top} Z`;
};
const Stamp: React.FC<{ x: number; y: number; text: string; color: string; s: number; rot: number }> = ({ x, y, text, color, s, rot }) => s <= 0 ? null : (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <rect x={-118} y={-38} width={236} height={76} rx={14} fill="#fffdf6" stroke={color} strokeWidth={9} />
    <text x={0} y={17} textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" fontWeight={900} fontSize={46} fill={color}>{text}</text>
  </g>);
const Arrow: React.FC<{ x: number; y: number; len: number; ang: number; w: number; fill: string; o?: number }> = ({ x, y, len, ang, w, fill, o = 1 }) => len <= 2 ? null : (
  <g transform={`translate(${x} ${y}) rotate(${ang})`} opacity={o}>
    <path d={`M 0 ${-w / 2} L ${len - w} ${-w / 2} L ${len - w} ${-w} L ${len} 0 L ${len - w} ${w} L ${len - w} ${w / 2} L 0 ${w / 2} Z`} fill={fill} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
  </g>);
const Label: React.FC<{ x: number; y: number; text: string; s: number; size?: number; color?: string }> = ({ x, y, text, s, size = 58, color = INK }) => s <= 0 ? null : (
  <text x={x} y={y} textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" fontWeight={900} fontSize={size} fill={color} stroke="#fffdf6" strokeWidth={8} paintOrder="stroke"
    transform={`translate(${x} ${y}) scale(${s}) translate(${-x} ${-y})`}>{text}</text>);

export const Diagram: React.FC = () => {
  const f = useCurrentFrame();
  if (f < DIAGRAM.f0 || f >= DIAGRAM.f1) return null;
  const inK = pop(f, DIAGRAM.f0), out = 1 - k(f, DIAGRAM.f1 - 7, DIAGRAM.f1);
  // water level (panel px): rises on "more water"
  const level = 430 - 34 * k(f, 1138, 1160);
  // the lump: appears on "lump" 1020, drops on "sinks" 1046 to the bottom
  const lumpS = pop(f, 1018), lumpY = 250 + (742 - 250) * k(f, 1046, 1060, Easing.in(Easing.quad));
  // the hull: a lump appears on "but" 1074, opens on "hollow" 1083, sits in the water on "pushes" 1115, bobs up on "up" 1237
  const hullS = pop(f, 1074), open = k(f, 1083, 1104), sit = k(f, 1112, 1128), bob = k(f, 1226, 1236, Easing.out(Easing.back(2.2)));
  const hullTop = 250 + (level - 62 - 250) * sit - 34 * bob + 4 * Math.sin(f * 0.25) * sit;
  const push = k(f, 1116, 1134), pushOut = 1 - k(f, 1186, 1194);
  const waterBar = k(f, 1139, 1160) * 230, ironBar = k(f, 1163, 1176) * 70;
  const up = k(f, 1204, 1218), upPulse = 1 + 0.12 * Math.sin((f - 1204) * 0.6) * up;
  const sinkStamp = pop(f, 1050), floatStamp = pop(f, 1229);
  const bubbles = Array.from({ length: 7 }, (_, i) => { const t = (f - 1048 - i * 3) / 26; return t > 0 && t < 1 ? { x: 245 + 40 * Math.sin(i * 2.1) + 10 * Math.sin(f * 0.3 + i), y: lumpY + 40 - t * (lumpY - level + 20), r: 7 + (i % 3) * 4, o: 1 - t } : null; });
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: "rgba(16,24,36,0.45)", opacity: Math.min(1, inK) * out }} />
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0, opacity: out }}>
        <g transform={`translate(540 760) scale(${inK}) translate(-450 -450)`}>
          <rect x={-8} y={-8} width={916} height={916} rx={46} fill={PAPER} stroke={INK} strokeWidth={12} />
          <clipPath id="tank"><rect x={40} y={40} width={820} height={820} rx={30} /></clipPath>
          <g clipPath="url(#tank)">
            <rect x={40} y={40} width={820} height={820} fill="#e8f4fb" />
            <rect x={40} y={level} width={820} height={900 - level} fill={WATER} />
            <path d={`M 40 ${level} ${Array.from({ length: 21 }, (_, i) => `L ${40 + i * 41} ${level + 7 * Math.sin(i * 1.3 + f * 0.2)}`).join(" ")} L 860 ${level}`} stroke={WATER_D} strokeWidth={8} fill="none" />
            {/* the water the hull pushed aside: a lighter, dashed patch under it */}
            {sit > 0.05 && <path d={hullPath(600, hullTop, open)} fill="#bfe4f8" opacity={0.0} />}
            {bubbles.map((b, i) => b && <circle key={i} cx={b.x} cy={b.y} r={b.r} fill="#dff3ff" stroke={WATER_D} strokeWidth={4} opacity={b.o} />)}
            {/* the lump */}
            {lumpS > 0 && <g transform={`translate(250 ${lumpY + 55}) scale(${lumpS}) translate(-250 ${-(lumpY + 55)})`}>
              <rect x={195} y={lumpY} width={110} height={110} rx={14} fill={IRON} stroke={INK} strokeWidth={8} />
              <path d={`M 205 ${lumpY + 30} L 240 ${lumpY + 18} M 262 ${lumpY + 80} L 292 ${lumpY + 66}`} stroke="#5b636c" strokeWidth={6} strokeLinecap="round" />
            </g>}
            {/* arrows pushing the water aside */}
            <Arrow x={600 - 215} y={level + 30} len={110 * push} ang={180} w={34} fill="#bfe4f8" o={pushOut} />
            <Arrow x={600 + 215} y={level + 30} len={110 * push} ang={0} w={34} fill="#bfe4f8" o={pushOut} />
            {/* the water pushes it up */}
            {up > 0 && [-110, 0, 110].map((dx, i) => <Arrow key={i} x={600 + dx} y={level + 260 - 40 * up} len={(150 + 30 * i % 2) * up * upPulse} ang={-90} w={46} fill={WATER_D} />)}
            {/* the hull */}
            {hullS > 0 && <g transform={`translate(600 ${hullTop + 55}) scale(${hullS}) translate(-600 ${-(hullTop + 55)})`}>
              <path d={hullPath(600, hullTop, open)} fill={IRON} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
              {open > 0.6 && [0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={600 - 165 + i * 66} cy={hullTop + 84} r={5} fill="#4a525c" />)}
            </g>}
          </g>
          <rect x={40} y={40} width={820} height={820} rx={30} fill="none" stroke={INK} strokeWidth={10} />
          {/* labels on their words */}
          <Label x={250} y={215} text="IRON LUMP" s={pop(f, 1036) * (1 - k(f, 1070, 1076))} />
          <Label x={600} y={205} text="HOLLOW HULL" s={pop(f, 1090) * (1 - k(f, 1112, 1118))} />
          {/* the bars: water pushed away vs what the iron weighs */}
          {waterBar > 0 && <g>
            <rect x={90} y={370 - waterBar} width={90} height={waterBar} rx={10} fill={WATER} stroke={INK} strokeWidth={7} />
            <Label x={135} y={402} text="WATER" s={1} size={40} color={WATER_D} />
          </g>}
          {ironBar > 0 && <g>
            <rect x={200} y={370 - ironBar} width={90} height={ironBar} rx={10} fill={IRON} stroke={INK} strokeWidth={7} />
            <Label x={245} y={402} text="IRON" s={1} size={40} />
          </g>}
          <Stamp x={250} y={640} text="SINKS" color="#c8322a" s={sinkStamp * (1 - k(f, 1100, 1106))} rot={-12} />
          <Stamp x={600} y={160} text="FLOATS!" color="#2f9a4e" s={floatStamp} rot={-8} />
        </g>
      </svg>
    </AbsoluteFill>
  );
};
