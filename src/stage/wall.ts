import * as THREE from "three";
import { dot, narrowDot } from "./glyphs.ts";

/**
 * The windows of all twelve towers, as one picture: 14 windows across each
 * tower, 26 floors, going round the ground. Writing to this picture is what
 * makes the buildings spell things.
 */
export const COLS = 14;
export const ROWS = 26;
const TOWERS = 12;
const W = COLS * TOWERS;

export type WallShow =
  /** One letter to a tower, starting at `tower`. */
  | { kind: "letters"; text: string; tower: number; color: string }
  /** Three slim letters across one tower, for tall narrow screens. */
  | { kind: "narrow"; text: string; tower: number; color: string }
  /** Every tower shows its own team's code. */
  | { kind: "codes"; active: number }
  /** Words travelling round the ground. */
  | { kind: "ticker"; text: string; color: string; row?: number }
  /** Just people at home. */
  | { kind: "home" };

const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

interface TeamLight {
  code: string;
  color: string;
}

interface Ripple {
  col: number;
  row: number;
  start: number;
  color: THREE.Color;
}

export class Wall {
  readonly texture: THREE.DataTexture;
  private data = new Uint8Array(W * ROWS * 4);
  private cur = new Float32Array(W * ROWS * 4);
  private home = new Float32Array(W * ROWS * 3);
  private speed = new Float32Array(W * ROWS);
  private patience = new Float32Array(W * ROWS);
  private teamColors: THREE.Color[];
  private color = new THREE.Color();
  private ripples: Ripple[] = [];
  private nextFlip = 0;

  constructor(private teams: TeamLight[]) {
    this.texture = new THREE.DataTexture(this.data, W, ROWS, THREE.RGBAFormat);
    this.texture.magFilter = this.texture.minFilter = THREE.NearestFilter;
    this.teamColors = teams.map((t) => new THREE.Color(t.color));
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        this.speed[i] = 2.2 + hash(x + 7, y + 3) * 7;
        this.patience[i] = hash(x + 5, y + 41);
        this.lightHome(i, hash(x, y) < 0.36, hash(x + 31, y + 17));
      }
    }
  }

  /** A room: warm bulb, white tube light, or the odd television. */
  private lightHome(i: number, on: boolean, mood: number) {
    const [r, g, b] = !on ? [0, 0, 0] : mood < 0.6 ? [1, 0.5, 0.14] : mood < 0.9 ? [0.8, 0.88, 1] : [0.25, 0.5, 1];
    const level = on ? 0.55 + mood * 0.4 : 0;
    this.home[i * 3] = r * level;
    this.home[i * 3 + 1] = g * level;
    this.home[i * 3 + 2] = b * level;
  }

  /** A ring of light spreading from a window. */
  ripple(tower: number, row: number, time: number, color: string) {
    this.ripples.push({ col: tower * COLS + COLS / 2, row, start: time, color: new THREE.Color(color) });
    if (this.ripples.length > 4) this.ripples.shift();
  }

  /** Is this window part of what is being spelled? Returns the tower's own dimming too. */
  private lit(show: WallShow, x: number, y: number, time: number): number {
    const tower = Math.floor(x / COLS);
    const cx = x - tower * COLS;
    switch (show.kind) {
      case "letters": {
        const n = (tower - show.tower + TOWERS) % TOWERS;
        return n < show.text.length && dot(show.text[n], Math.floor((cx - 2) / 2), Math.floor((y - 3) / 2)) ? 1 : 0;
      }
      case "narrow":
        return tower === show.tower && narrowDot(show.text[Math.floor(cx / 5)], cx % 5, Math.floor((y - 1) / 2)) ? 1 : 0;
      case "codes": {
        const code = this.teams[tower].code;
        const right = cx >= 8;
        return dot(code[right ? 1 : 0], right ? cx - 8 : cx - 1, y - 5) ? 1 : 0;
      }
      case "ticker": {
        const width = show.text.length * 6;
        const at = Math.floor(x + time * 9) % width;
        return dot(show.text[Math.floor(at / 6)], at % 6, y - (show.row ?? 5)) ? 1 : 0;
      }
      default:
        return 0;
    }
  }

  update(show: WallShow, time: number, dt: number) {
    if (time > this.nextFlip) {
      // Someone somewhere switches a light on or off.
      this.nextFlip = time + 0.12;
      const i = Math.floor(Math.random() * W * ROWS);
      this.lightHome(i, Math.random() < 0.36, Math.random());
    }
    this.ripples = this.ripples.filter((r) => time - r.start < 3.2);
    if (show.kind !== "home" && show.kind !== "codes") this.color.set(show.color);

    for (let x = 0; x < W; x++) {
      const tower = Math.floor(x / COLS);
      const color = show.kind === "codes" ? this.teamColors[tower] : this.color;
      let strength = 1;
      let calm = 1;
      if (show.kind === "codes") {
        let away = Math.abs(tower - show.active);
        away = Math.min(away, TOWERS - away);
        strength = Math.max(0.16, 1 - away);
        calm = 0.32;
      } else if (show.kind === "letters") {
        calm = (tower - show.tower + TOWERS) % TOWERS < show.text.length ? 0.22 : 1;
      } else if (show.kind === "narrow") {
        calm = tower === show.tower ? 0.15 : 1;
      } else if (show.kind === "ticker") {
        calm = 0.3;
      }
      for (let y = 0; y < ROWS; y++) {
        const i = y * W + x;
        const on = this.lit(show, x, y, time) * strength;
        // While the towers spell something most rooms go dark; the rest stay as they were.
        const room = this.patience[i] < calm ? 1 : 0;
        let r = on ? color.r * on : this.home[i * 3] * room;
        let g = on ? color.g * on : this.home[i * 3 + 1] * room;
        let b = on ? color.b * on : this.home[i * 3 + 2] * room;
        let a = on;
        for (const p of this.ripples) {
          let dx = Math.abs(x - p.col);
          dx = Math.min(dx, W - dx);
          const age = time - p.start;
          const ring = 1 - Math.abs(Math.hypot(dx, (y - p.row) * 1.4) - age * 24) / 3.4;
          if (ring > 0) {
            const s = Math.min(1, ring * 1.5) * Math.max(0, 1 - age / 3);
            r += (p.color.r - r) * s;
            g += (p.color.g - g) * s;
            b += (p.color.b - b) * s;
            a = Math.max(a, s);
          }
        }
        // Each window answers at its own pace, so a word gathers rather than appears.
        const k = 1 - Math.exp(-dt * this.speed[i] * (show.kind === "ticker" ? 3 : 1));
        const c = i * 4;
        this.cur[c] += (r - this.cur[c]) * k;
        this.cur[c + 1] += (g - this.cur[c + 1]) * k;
        this.cur[c + 2] += (b - this.cur[c + 2]) * k;
        this.cur[c + 3] += (a - this.cur[c + 3]) * k;
        // Stored as a square root so dim colours keep their steps in 8 bits.
        this.data[c] = Math.sqrt(this.cur[c]) * 255;
        this.data[c + 1] = Math.sqrt(this.cur[c + 1]) * 255;
        this.data[c + 2] = Math.sqrt(this.cur[c + 2]) * 255;
        this.data[c + 3] = this.cur[c + 3] * 255;
      }
    }
    this.texture.needsUpdate = true;
  }
}
