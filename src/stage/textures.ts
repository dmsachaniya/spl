import * as THREE from "three";
import { paintTile, SIZE, type Tile } from "./tiles.ts";

export interface Tiles {
  grass: THREE.Texture;
  clay: THREE.Texture;
}

/** Turf and clay, painted off the main thread so the page stays free while they are made. */
export async function makeTiles(): Promise<Tiles> {
  const [grass, clay] = await Promise.all([make("grass"), make("clay")]);
  return { grass, clay };
}

async function make(name: Tile) {
  const texture = await inWorker(name).catch(() => here(name));
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  // Mip levels are what keep the far side of the ground clean instead of speckled.
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.anisotropy = 16;
  texture.needsUpdate = true;
  return texture;
}

function inWorker(name: Tile) {
  return new Promise<THREE.Texture>((done, fail) => {
    if (typeof OffscreenCanvas === "undefined") return fail();
    const worker = new Worker(new URL("./tiles.worker.ts", import.meta.url), { type: "module" });
    const stop = setTimeout(() => (worker.terminate(), fail()), 4000);
    worker.onmessage = ({ data }: MessageEvent<ImageBitmap>) => {
      clearTimeout(stop);
      worker.terminate();
      const texture = new THREE.Texture(data);
      texture.flipY = false;
      done(texture);
    };
    worker.onerror = () => {
      clearTimeout(stop);
      worker.terminate();
      fail();
    };
    worker.postMessage(name);
  });
}

function here(name: Tile) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  paintTile(name, canvas.getContext("2d")!);
  return new THREE.CanvasTexture(canvas);
}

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
