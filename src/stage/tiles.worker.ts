import { paintTile, SIZE, type Tile } from "./tiles.ts";

// Painting the turf and the clay takes a while; here it holds nothing else up.
self.onmessage = ({ data }: MessageEvent<Tile>) => {
  const canvas = new OffscreenCanvas(SIZE, SIZE);
  paintTile(data, canvas.getContext("2d")!);
  // Upside down, as the graphics card reads it.
  createImageBitmap(canvas, { imageOrientation: "flipY" }).then((picture) => self.postMessage(picture, { transfer: [picture] }));
};
