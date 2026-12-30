import * as THREE from "three";
import { seeded } from "./towers.ts";

const SIZE = 1024;

function tile(paint: (x: CanvasRenderingContext2D, rnd: () => number) => void, seed: number) {
  const c = document.createElement("canvas");
  c.width = c.height = SIZE;
  paint(c.getContext("2d")!, seeded(seed));
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  // Mip levels are what keep the far side of the ground clean instead of speckled.
  t.anisotropy = 16;
  return t;
}

/** Draws once, and again across any edge it crosses, so the tile repeats without a seam. */
function wrapped(x: number, y: number, reach: number, draw: (x: number, y: number) => void) {
  for (const dx of x < reach ? [0, SIZE] : x > SIZE - reach ? [0, -SIZE] : [0]) {
    for (const dy of y < reach ? [0, SIZE] : y > SIZE - reach ? [0, -SIZE] : [0]) draw(x + dx, y + dy);
  }
}

/** Close-cut turf from above: dark at the root, each later blade a little lighter. */
export const grassTexture = () =>
  tile((ctx, rnd) => {
    ctx.fillStyle = "rgb(74,92,50)";
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.lineCap = "round";
    const blades = 26_000;
    for (let i = 0; i < blades; i++) {
      const depth = i / blades;
      const l = 78 + depth * 84 + (rnd() - 0.5) * 46;
      const dry = rnd() < 0.05 ? 1.22 : 1;
      ctx.strokeStyle = `rgb(${l * 0.82 * dry},${l * 1.04},${l * 0.52})`;
      ctx.lineWidth = 1.5 + rnd() * 1.7;
      const a = -Math.PI / 2 + (rnd() - 0.5) * 2.1;
      const len = 11 + rnd() * 17;
      wrapped(rnd() * SIZE, rnd() * SIZE, 32, (x, y) => {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.5 + 2, y + Math.sin(a) * len * 0.5, x + Math.cos(a) * len, y + Math.sin(a) * len);
        ctx.stroke();
      });
    }
  }, 311);

/** Rolled clay: fine grain, and hairline cracks. */
export const clayTexture = () =>
  tile((ctx, rnd) => {
    ctx.fillStyle = "rgb(150,150,150)";
    ctx.fillRect(0, 0, SIZE, SIZE);
    // Broad patches where the roller pressed harder, then the grain.
    for (let i = 0; i < 260; i++) {
      const r = 24 + rnd() * 70;
      const l = rnd() < 0.5 ? 116 : 184;
      wrapped(rnd() * SIZE, rnd() * SIZE, 100, (x, y) => {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${l},${l},${l},.2)`);
        g.addColorStop(1, `rgba(${l},${l},${l},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      });
    }
    for (let i = 0; i < 60_000; i++) {
      const l = 150 + (rnd() - 0.5) * 150;
      ctx.fillStyle = `rgba(${l},${l},${l},.6)`;
      const s = 1 + rnd() * rnd() * 5;
      ctx.fillRect(rnd() * SIZE, rnd() * SIZE, s, s);
    }
    ctx.lineJoin = "round";
    for (let i = 0; i < 84; i++) {
      const [sx, sy] = [rnd() * SIZE, rnd() * SIZE];
      const steps = Array.from({ length: 9 }, () => [(rnd() - 0.5) * 34, (rnd() - 0.3) * 30]);
      ctx.strokeStyle = `rgba(58,52,48,${0.3 + rnd() * 0.35})`;
      ctx.lineWidth = 0.8 + rnd() * 1.1;
      for (const ox of [-SIZE, 0, SIZE]) {
        for (const oy of [-SIZE, 0, SIZE]) {
          let [x, y] = [sx + ox, sy + oy];
          ctx.beginPath();
          ctx.moveTo(x, y);
          for (const [dx, dy] of steps) ctx.lineTo((x += dx), (y += dy));
          ctx.stroke();
        }
      }
    }
  }, 733);

/** The lay of a twisted rope. */
export function ropeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!;
  x.fillStyle = "#f3f1ea";
  x.fillRect(0, 0, 128, 128);
  for (let i = -128; i < 256; i += 64) {
    const g = x.createLinearGradient(i, 0, i + 32, -32);
    g.addColorStop(0, "rgba(38,40,58,.9)");
    g.addColorStop(0.25, "rgba(70,72,88,0)");
    g.addColorStop(0.8, "rgba(70,72,88,.1)");
    g.addColorStop(1, "rgba(38,40,58,.9)");
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(i, 0);
    x.lineTo(i + 64, 0);
    x.lineTo(i + 192, 128);
    x.lineTo(i + 128, 128);
    x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
