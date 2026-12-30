import * as THREE from "three";
import { angleOf, RING } from "./shots.ts";
import { COLS, ROWS } from "./wall.ts";

const FLOOR = 2;
const WIDTH = 20;
const DEPTH = 13;
const PODIUM = 3.4;
const PARAPET = 1.5;

/** The horizon's colour; everything far away fades to it. */
export const HAZE = "#2f63ff";

/** Pseudo-random but the same on every visit, so the skyline never changes. */
export const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

const vertex = /* glsl */ `
  attribute float aId;
  attribute float aRows;
  attribute vec3 aPaint;
  attribute vec3 aTeam;
  attribute vec3 aSize;
  varying vec3 vP;
  varying vec3 vN;
  varying vec3 vWorld;
  varying vec3 vPaint;
  varying vec3 vTeam;
  varying vec3 vSize;
  varying float vId;
  varying float vRows;
  void main() {
    vP = position * aSize;
    vN = normal;
    vPaint = aPaint; vTeam = aTeam; vSize = aSize; vId = aId; vRows = aRows;
    vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragment = /* glsl */ `
  precision highp float;
  uniform sampler2D uWall;
  uniform vec3 uHaze;
  uniform float uPower;
  varying vec3 vP;
  varying vec3 vN;
  varying vec3 vWorld;
  varying vec3 vPaint;
  varying vec3 vTeam;
  varying vec3 vSize;
  varying float vId;
  varying float vRows;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  // 1 between lo and hi, softened by the size of a pixel.
  float band(float f, float lo, float hi, float w) {
    return smoothstep(lo - w, lo + w, f) - smoothstep(hi - w, hi + w, f);
  }

  // The light of the lit windows around a point, on the wall between them.
  vec3 bleed(vec2 at, int tower) {
    vec2 q = at - 0.5;
    vec2 i = floor(q), f = fract(q);
    f = f * f * (3.0 - 2.0 * f);
    vec3 sum = vec3(0.0);
    for (int k = 0; k < 4; k++) {
      vec2 o = vec2(k & 1, k >> 1);
      vec2 c = i + o;
      if (c.x < 0.0 || c.x > 13.0 || c.y < 0.0 || c.y > 25.0) continue;
      vec4 s = texelFetch(uWall, ivec2(tower * 14 + int(c.x), int(c.y)), 0);
      vec2 w = mix(1.0 - f, f, o);
      sum += s.rgb * s.rgb * s.a * w.x * w.y;
    }
    return sum;
  }

  void main() {
    float dist = distance(cameraPosition, vWorld);
    float haze = 1.0 - exp(-max(0.0, dist - 40.0) * 0.0030);
    // Light thrown up from the ground catches the lower floors most.
    float spill = 0.055 + 0.66 * exp(-vWorld.y / 15.0) * uPower;
    vec3 col;

    if (vN.y > 0.5) {
      // Roofs are painted in the team's colour, for the view from above.
      vec2 e = abs(vP.xz) / (vSize.xz * 0.5);
      float rim = step(0.86, max(e.x, e.y * 1.02));
      col = mix(vTeam * 0.55, vPaint * 0.42, rim);
    } else {
      bool front = vN.z > 0.5;
      float across = abs(vN.z) > 0.5 ? vP.x / vSize.x + 0.5 : vP.z / vSize.z + 0.5;
      float cols = abs(vN.z) > 0.5 ? ${COLS}.0 : 9.0;
      float x = across * cols;
      float y = (vSize.y - ${PARAPET.toFixed(1)} - vP.y) / ${FLOOR.toFixed(1)};
      float wx = max(fwidth(x), 0.001);
      float wy = max(fwidth(y), 0.001);
      vec2 cell = floor(vec2(x, y));
      vec2 f = fract(vec2(x, y));

      vec3 wall = vPaint;
      // Two painted bands up the front, as on half the buildings in the area.
      if (vId >= 0.0 && front) {
        float stripe = step(across, 0.05) + step(0.95, across);
        wall = mix(wall, vTeam, stripe * 0.9);
      }
      col = wall * spill * (front ? 1.0 : 0.55);
      float ledge = band(f.y, 0.9, 1.1, min(wy, 0.2));
      col *= 1.0 + 0.5 * ledge;

      if (vId >= 0.0 && front && y < vRows) col += bleed(vec2(x, y), int(vId)) * (vPaint * 0.5 + 0.1) * uPower;
      if (y >= 0.0 && y < vRows) {
        float pane = band(f.x, 0.11, 0.89, min(wx, 0.24)) * band(f.y, 0.14, 0.84, min(wy, 0.24));
        float mullion = 1.0 - 0.55 * band(f.x, 0.47, 0.53, min(wx, 0.2)) * (1.0 - smoothstep(0.1, 0.4, wx));
        vec4 s = vec4(0.0);
        if (vId >= 0.0 && front) {
          s = texelFetch(uWall, ivec2(int(vId) * ${COLS} + int(cell.x), int(cell.y)), 0);
          s.rgb *= s.rgb;
        } else {
          float h = hash(cell + vId * 17.3 + floor(vWorld.x * 0.02) * 3.0 + vN.x * 5.0);
          if (h > 0.8) s.rgb = (h > 0.95 ? vec3(0.62, 0.74, 1.0) : vec3(1.0, 0.5, 0.14)) * (0.4 + 0.5 * hash(cell.yx + 3.1));
        }
        // Lit rooms are brightest at the ceiling; a window that spells is flat and full.
        float room = mix(0.55 + 0.75 * (1.0 - f.y), 1.0, s.a);
        vec3 glass = vec3(0.012, 0.03, 0.12) + s.rgb * room * mix(1.0, 1.28, s.a) * uPower;
        col = mix(col, glass * mullion, pane);
        haze *= 1.0 - 0.85 * pane * min(1.0, s.a + dot(s.rgb, vec3(1.0)));
      } else if (y >= vRows) {
        // Shops at the foot of the building.
        float shop = band(fract(across * 5.0), 0.08, 0.92, 0.03) * band(vP.y, 0.5, 2.6, 0.08);
        col = mix(col, vec3(1.0, 0.72, 0.42) * 0.5 * uPower, shop * (front ? 1.0 : 0.3));
      }
    }
    col = mix(col, uHaze * 0.42, haze);
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function makeTowers(colors: string[], wall: THREE.Texture) {
  const group = new THREE.Group();
  const rnd = seeded(41);
  const cityCount = 96;
  const count = 12 + cityCount;

  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const id = new Float32Array(count);
  const rows = new Float32Array(count);
  const paint = new Float32Array(count * 3);
  const team = new Float32Array(count * 3);
  const size = new Float32Array(count * 3);

  const uniforms = {
    uWall: { value: wall },
    uHaze: { value: new THREE.Color(HAZE) },
    uPower: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms });
  const mesh = new THREE.InstancedMesh(box, material, count);
  mesh.frustumCulled = false;

  const paints = ["#e9d3b4", "#cfe0ea", "#f0b79a", "#d8e2c6", "#e7e3da", "#f1cf8f"].map((c) => new THREE.Color(c));
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const heights: number[] = [];

  for (let i = 0; i < count; i++) {
    const home = i < 12;
    // The three towers in the opening shot are the full height, so the letters fit.
    const floors = home ? (i <= 1 || i === 11 ? ROWS : ROWS - Math.floor(rnd() * 5)) : 7 + Math.floor(rnd() * 17);
    const h = PODIUM + floors * FLOOR + PARAPET;
    const a = home ? angleOf(i) : (i / cityCount) * Math.PI * 2 * 3 + rnd() * 0.1;
    const r = home ? RING + DEPTH / 2 : 104 + rnd() * 74;
    pos.set(Math.sin(a) * r, 0, -Math.cos(a) * r);
    q.setFromAxisAngle(up, -a);
    scale.set(home ? WIDTH : 14 + rnd() * 14, h, home ? DEPTH : 12 + rnd() * 8);
    mesh.setMatrixAt(i, m.compose(pos, q, scale));
    id[i] = home ? i : -1 - i;
    rows[i] = floors;
    paints[i % paints.length].toArray(paint, i * 3);
    new THREE.Color(home ? colors[i] : "#31406e").toArray(team, i * 3);
    scale.toArray(size, i * 3);
    if (home) heights.push(h);
  }
  const attr = (name: string, data: Float32Array, n: number) =>
    box.setAttribute(name, new THREE.InstancedBufferAttribute(data, n));
  attr("aId", id, 1);
  attr("aRows", rows, 1);
  attr("aPaint", paint, 3);
  attr("aTeam", team, 3);
  attr("aSize", size, 3);
  group.add(mesh);

  // Things that stand proud of the walls: floor slabs, corner fins, water tanks, stair heads.
  const parts: { p: [number, number, number]; s: [number, number, number]; tower: number; color: THREE.Color; tank?: boolean }[] = [];
  const pale = new THREE.Color("#8fa4d8");
  const black = new THREE.Color("#7c88bd");
  for (let i = 0; i < 12; i++) {
    const h = heights[i];
    const floors = (h - PODIUM - PARAPET) / FLOOR;
    const c = new THREE.Color(colors[i]);
    for (let f = 0; f <= floors; f++) {
      parts.push({ p: [0, PODIUM + f * FLOOR, DEPTH / 2 + 0.18], s: [WIDTH - 1, 0.2, 0.5], tower: i, color: pale });
    }
    for (const x of [-WIDTH / 2 + 0.3, WIDTH / 2 - 0.3]) {
      parts.push({ p: [x, h / 2, DEPTH / 2 + 0.3], s: [0.7, h, 0.9], tower: i, color: c });
    }
    parts.push({ p: [-4, h + 1.4, 0], s: [5, 2.8, 5], tower: i, color: pale });
    for (const x of [3, 5.4, 7.8]) parts.push({ p: [x, h + 1.1, -1.5], s: [2, 2.2, 2], tower: i, color: black, tank: true });
  }
  const solid = (list: typeof parts, geo: THREE.BufferGeometry) => {
    const mat = new THREE.MeshBasicMaterial();
    mat.onBeforeCompile = (s) => {
      s.uniforms.uPower = uniforms.uPower;
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nvarying float vY;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvY = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).y;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vY;\nuniform float uPower;")
        .replace("#include <opaque_fragment>", "outgoingLight *= 0.27 + 0.8 * exp(-vY / 17.0) * uPower;\n#include <opaque_fragment>");
    };
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    im.frustumCulled = false;
    const local = new THREE.Matrix4();
    const place = new THREE.Matrix4();
    const none = new THREE.Quaternion();
    list.forEach((part, k) => {
      const a = angleOf(part.tower);
      place.compose(pos.set(Math.sin(a) * (RING + DEPTH / 2), 0, -Math.cos(a) * (RING + DEPTH / 2)), q.setFromAxisAngle(up, -a), scale.set(1, 1, 1));
      local.compose(new THREE.Vector3(...part.p), none, new THREE.Vector3(...part.s));
      im.setMatrixAt(k, m.multiplyMatrices(place, local));
      im.setColorAt(k, part.color);
    });
    group.add(im);
  };
  solid(parts.filter((p) => !p.tank), new THREE.BoxGeometry(1, 1, 1));
  solid(parts.filter((p) => p.tank), new THREE.CylinderGeometry(0.5, 0.5, 1, 16));

  return { group, uniforms, heights };
}
