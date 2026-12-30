import type { ShotName } from "./director.ts";
import type { WallShow } from "./wall.ts";

export interface Shot {
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
  /** Moves the picture inside the frame, as a share of its width and height. */
  shift: [number, number];
  wall: WallShow;
  /** Fireworks a minute. */
  fireworks: number;
}

export const RING = 62;
export const LIT = "#ffb01f";
export const angleOf = (tower: number) => (tower * Math.PI) / 6;

/** `tall` is true on a phone held upright, where only one tower fits across. */
export function shotFor(name: ShotName, tall: boolean): Shot {
  if (name.startsWith("team-")) {
    const i = Number(name.slice(5));
    const a = angleOf(i);
    const [x, z] = [Math.sin(a), -Math.cos(a)];
    return {
      pos: [-x * 14, 7, -z * 14],
      look: [x * RING, tall ? 25 : 22, z * RING],
      fov: tall ? 46 : 42,
      shift: tall ? [0, 0.17] : [0.2, 0],
      wall: { kind: "codes", active: i },
      fireworks: 0,
    };
  }
  switch (name) {
    case "aerial":
      return {
        pos: tall ? [0, 150, 96] : [0, 98, 88],
        look: [0, 4, tall ? 0 : -2],
        fov: tall ? 50 : 46,
        shift: tall ? [0, 0.1] : [0.17, 0],
        wall: { kind: "ticker", text: "SOCIETY PREMIER LEAGUE   ", color: LIT },
        fireworks: 0,
      };
    case "boards":
      return {
        pos: tall ? [6, 2.3, -22] : [10, 2.2, -22.5],
        look: tall ? [0.4, 4.4, -36.5] : [-4, 6.6, -38],
        fov: tall ? 66 : 52,
        shift: tall ? [0, 0.16] : [0, 0.17],
        wall: { kind: "ticker", text: "YOUR BRAND   ", color: LIT, row: 14 },
        fireworks: 0,
      };
    case "finale":
      return {
        pos: tall ? [0, 9, 44] : [0, 8, 34],
        look: [0, tall ? 30 : 27, -RING],
        fov: tall ? 66 : 54,
        shift: [0, 0],
        wall: { kind: "ticker", text: "SEE YOU AT THE GROUND   ", color: LIT },
        fireworks: 80,
      };
    default:
      return {
        pos: tall ? [-0.12, 0.62, 13.4] : [-0.95, 0.5, 12.75],
        look: tall ? [-1, 21, -RING] : [-1, 18.5, -RING],
        fov: tall ? 58 : 50,
        shift: tall ? [0, 0.03] : [0, 0],
        wall: tall
          ? { kind: "narrow", text: "SPL", tower: 0, color: LIT }
          : { kind: "letters", text: "SPL", tower: 11, color: LIT },
        fireworks: 0,
      };
  }
}
