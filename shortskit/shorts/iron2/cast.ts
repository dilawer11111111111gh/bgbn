// Iron2 · THE CAST: data only (styles and resting faces). Invented characters, all men (user rule). No gold anywhere (gold is only for kings).
// Rule (references/character_sheet.md): 2-4 big saturated shapes per character, readable by the hat or the hair and one or two garments; at most ONE mark on the face.
import type { Style3 } from "../../kit/character/build";
import type { Face } from "../../kit/character/skeleton";

const SKIN = "#FFF3E3";
const BASE = { stripeA: "#E54826", stripeB: "#F9F0E7", bandana: "#E13525", dots: "#FBEDE6", skin: SKIN, skinShade: [0.82, 0.78, 0.94] as [number, number, number] };
export interface CastMember { id: string; style: Style3; face: Face }

/** TOBIAS the blacksmith: burly, bare head with a dark spiky crop, rust-orange shirt, a big brown leather apron with a dark belt, sooty grey cuffs band */
export const TOBIAS: CastMember = { id: "tobias",
  style: { ...BASE, width: 1.18, hat: null, hair: { color: "#2a1c18", theta: 1.0, spikes: 9, amp: 0.06, tufts: 6 },
    clothes: [{ t: "plain", color: "#D8622E" }, { t: "panel", s0: 0.0, s1: 1.12, a: 0.55, color: "#7A4A2A" }, { t: "band", s0: 0.5, s1: 0.6, color: "#3A2A22" }, { t: "buttons", ang: 0, s0: 0.53, s1: 0.57, n: 1, r: 0.05, color: "#9AA4B0" }] },
  face: { eyes: "moon", lid: 0.5, mouth: "smile", brows: { ang: -0.1, height: 0 }, eyesY: 0.03 } };
export const TOBIAS_PROUD: Face = { eyes: "arc", mouth: "teeth", mouthScale: 1.1, brows: { ang: 0.12, height: 0.05 }, eyesY: 0.03 };
export const TOBIAS_WORRIED: Face = { eyes: "O", mouth: "wavy", mouthScale: 0.8, brows: { ang: 0.3, height: 0.07 }, eyesY: 0.02 };
export const TOBIAS_FOCUS: Face = { eyes: "moon", lid: 0.32, mouth: "line", mouthTilt: 0.15, brows: { ang: -0.22, height: -0.02 }, eyesY: 0.03 };

/** BARNABY the wood-boat king: navy coat open over a cream shirt, red sash, silver buttons, straw hat with a red band, big mustache */
export const BARNABY: CastMember = { id: "barnaby",
  style: { ...BASE, width: 1.12, hat: { t: "straw", color: "#F1D38A", band: "#C8322A" }, mark: { t: "mustache" }, hair: { color: "#6B3A22", theta: 0.7 },
    clothes: [{ t: "plain", color: "#22407E" }, { t: "open", s0: 0.46, s1: 1.28, a0: 0.1, a1: 0.3, inner: "#F8EEDF" }, { t: "band", s0: 0.28, s1: 0.46, color: "#C8322A" },
      { t: "buttons", ang: 0.5, s0: 0.62, s1: 0.94, n: 3, r: 0.04, color: "#DDE3EA" }, { t: "buttons", ang: -0.5, s0: 0.62, s1: 0.94, n: 3, r: 0.04, color: "#DDE3EA" }] },
  face: { eyes: "moon", lid: 0.42, mouth: "smirk", mouthTilt: -0.12, brows: { ang: -0.16, height: 0 }, eyesY: 0.035 } };
export const BARNABY_SMUG: Face = { eyes: "line", mouth: "teeth", mouthTilt: -0.18, mouthScale: 1.05, brows: { ang: -0.25, height: 0.04 }, eyesY: 0.035 };

/** townsfolk: varied stripes, bandanas, a straw hat, hair; each 2-3 big shapes */
const local = (id: string, s: Partial<Style3>, face: Partial<Face> = {}): CastMember => ({ id, style: { ...BASE, ...s }, face: { eyes: "O", mouth: "smile", eyesY: 0.02, ...face } });
export const FISHER = local("fisher", { stripeA: "#2F9A6E", hat: { t: "straw", color: "#EBC27A", band: "#2F62C9" }, hair: { color: "#8A5A30", theta: 0.7 } }, { eyes: "moon", lid: 0.5 });
export const LOCAL_A = local("localA", { stripeA: "#2F62C9", bandana: "#E13525", dots: "#FFF2E6" });
export const LOCAL_B = local("localB", { hat: null, hair: { color: "#C8622A", theta: 0.7, tufts: 5 }, clothes: [{ t: "plain", color: "#1E9AA0" }, { t: "open", s0: 0.3, s1: 1.2, a0: 0.15, a1: 0.25, inner: "#F4ECDF" }] }, { eyes: "moon", lid: 0.45, mouth: "smirk" });
export const FACEPALM = local("facepalm", { stripeA: "#8A4AB8", bandana: "#2F9A6E", dots: "#F0FFF4" });
export const CROWD: CastMember[] = [
  local("c0", { stripeA: "#E54826", bandana: "#2C8ADC" }), local("c1", { hat: null, hair: { color: "#3B2A26", theta: 0.72 }, clothes: [{ t: "plain", color: "#E5703A" }, { t: "band", s0: 0.3, s1: 0.4, color: "#5A3A22" }] }),
  local("c2", { stripeA: "#384786", hat: { t: "straw", color: "#EBC27A", band: "#E13525" }, hair: { color: "#2A1C18", theta: 0.7 } }), local("c3", { stripeA: "#2F9A6E", bandana: "#F07A2A", dots: "#FFF6E2" }),
  local("c4", { hat: null, hair: { color: "#9A6A3A", theta: 0.66, spikes: 7 }, clothes: [{ t: "plain", color: "#C8402E" }, { t: "buttons", ang: 0, s0: 0.5, s1: 1.0, n: 4, r: 0.035, color: "#F4ECDF" }] }),
  local("c5", { stripeA: "#1E9AA0", bandana: "#E13525" }), local("c6", { stripeA: "#D8622E", hat: { t: "straw", color: "#F1D38A", band: "#22407E" }, hair: { color: "#5A3A22", theta: 0.7 } }),
  local("c7", { hat: null, hair: { color: "#C8622A", theta: 0.7, tufts: 4 }, clothes: [{ t: "plain", color: "#2F62C9" }, { t: "panel", s0: 0.1, s1: 1.0, a: 0.5, color: "#F4ECDF" }] }),
];
/** OLD FINN the storyteller (narrator on screen, lips follow the voice): grey hair, dark-green tricorn with cream trim, green coat open over a cream shirt, brown belt */
export const NARRATOR: CastMember = { id: "narrator",
  style: { ...BASE, width: 1.05, hat: { t: "tricorn", color: "#2E4A36", trim: "#F4ECDF" }, hair: { color: "#B9B4AC", theta: 0.75, tufts: 4 },
    clothes: [{ t: "plain", color: "#2F7A5A" }, { t: "open", s0: 0.3, s1: 1.25, a0: 0.12, a1: 0.28, inner: "#F4ECDF" }, { t: "band", s0: 0.42, s1: 0.52, color: "#5A3A22" }] },
  face: { eyes: "moon", lid: 0.45, mouth: "smile", brows: { ang: 0.1, height: 0.03 }, eyesY: 0.03 } };
/** PIP, Finn's grandson (a small boy, built at 0.75 size): bare head with a messy ginger crop, orange-and-cream stripes, big curious eyes */
export const PIP: CastMember = { id: "pip",
  style: { ...BASE, width: 1.0, hat: null, stripeA: "#F07A2A", stripeB: "#FFF6E6", hair: { color: "#C8622A", theta: 0.78, tufts: 6, spikes: 5, amp: 0.05 } },
  face: { eyes: "O", mouth: "smile", brows: { ang: 0.15, height: 0.06 }, eyesY: 0.0 } };
/** every colour any costume uses (checks.ts scans them for gold) */
export const ALL = [PIP, NARRATOR, TOBIAS, BARNABY, FISHER, LOCAL_A, LOCAL_B, FACEPALM, ...CROWD];
