import * as THREE from "three";
import { litMaterial, power } from "./lit.ts";
import { ropeTexture, type Tiles } from "./textures.ts";
import { seeded } from "./seeded.ts";
import { HAZE } from "./towers.ts";

/** Radius of the boundary rope, in metres. */
export const ROPE = 34;
export const BOARD_R = 36.5;
const BOARD_H = 1.9;

/**
 * The colour of the turf at a point, used by the ground itself and by the
 * standing blades near the camera, so the two cannot disagree.
 */
const TURF = /* glsl */ `
  float lane(float x, float width) {
    float s = sin(x * 3.14159265 / width);
    float w = max(fwidth(x) * 3.0 / width, 0.05);
    return smoothstep(-w, w, s) * 2.0 - 1.0;
  }
  // A mower lays the grass over. Seen along the lean it is pale, against it dark.
  vec3 turf(vec2 p, vec3 view) {
    float along = lane(p.x, 3.8) * (0.55 + 0.45 * abs(view.z));
    float cross_ = lane(p.y, 3.8) * (0.25 + 0.75 * abs(view.x));
    float shade = 1.0 + 0.19 * along + 0.075 * cross_;
    vec3 c = mix(vec3(0.034, 0.142, 0.020), vec3(0.058, 0.196, 0.030), 0.5 + 0.5 * along);
    // The square in the middle is cut shorter and dries paler.
    vec2 q = smoothstep(vec2(0.35), vec2(-0.35), abs(p) - vec2(11.4, 13.0));
    c = mix(c, c * vec3(1.32, 1.16, 1.12), q.x * q.y);
    return c * shade;
  }`;

export function makeGround(tiles: Tiles, boards: THREE.Texture, small: boolean) {
  const rope = ropeTexture();
  const uniforms = {
    uPower: power,
    uHaze: { value: new THREE.Color(HAZE) },
    uGrass: { value: tiles.grass },
    uClay: { value: tiles.clay },
    uBoards: { value: boards },
    uShift: { value: 0 },
  };
  const field = new THREE.Mesh(
    new THREE.CircleGeometry(230, 96).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: /* glsl */ `
        uniform sampler2D uGrass, uClay;
        varying vec3 vWorld;
        // One over each texture's own average: the same everywhere, so worked out here.
        varying vec3 vGrass, vClay;
        void main() {
          vWorld = position;
          vGrass = 1.0 / textureLod(uGrass, vec2(0.5), 12.0).rgb;
          vClay = 1.0 / textureLod(uClay, vec2(0.5), 12.0).rgb;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        precision highp float;
        uniform float uPower, uShift;
        uniform vec3 uHaze;
        uniform sampler2D uGrass, uClay, uBoards;
        varying vec3 vWorld, vGrass, vClay;
        ${TURF}
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
        }
        // A painted line, sharp at any distance.
        float line(float d, float halfWidth) {
          float a = fwidth(d) * 0.75;
          return 1.0 - smoothstep(halfWidth - a, halfWidth + a, abs(d));
        }

        void main() {
          vec2 p = vWorld.xz;
          float r = length(p);
          vec3 toEye = cameraPosition - vWorld;
          float dist = length(toEye);
          vec3 view = toEye / dist;

          // ---- turf, at two scales turned against each other so no repeat shows
          vec2 turned = mat2(0.8, -0.6, 0.6, 0.8) * p;
          // Divided by its average, a texture adds detail and no colour.
          vec3 blades = (texture2D(uGrass, p / 1.7).rgb * 0.62 + texture2D(uGrass, turned / 4.3).rgb * 0.38) * vGrass;
          vec3 grass = turf(p, view) * mix(vec3(1.0), blades, 0.86);
          grass *= 0.965 + 0.07 * noise(p * 0.42);

          // ---- the strip: pale rolled clay
          vec3 col = grass;
          float strip = 0.0;
          float z = abs(p.y);
          float ax = abs(p.x);
          vec3 grit = texture2D(uClay, p / 2.3).rgb * vClay;
          float edgeX = fwidth(p.x) + 0.012;
          float edgeZ = fwidth(p.y) + 0.012;
          // Most of the ground is nowhere near the strip, and skips all of this.
          if (ax < 1.7 + edgeX && z < 12.05 + edgeZ) {
            float fray = ((blades.g - 1.0) * 0.05 + (noise(p * 7.0) - 0.5) * 0.05) * (1.0 - smoothstep(6.0, 16.0, dist));
            strip = (1.0 - smoothstep(-edgeX, edgeX, abs(p.x) - 1.55 + fray)) * (1.0 - smoothstep(-edgeZ, edgeZ, abs(p.y) - 11.9 + fray));
            vec3 clay = vec3(0.400, 0.300, 0.178) * mix(vec3(1.0), grit, 1.0);
            // Rolled lengthwise, a little green left at the sides, polished where they bowl and bat.
            clay *= 0.975 + 0.05 * noise(vec2(p.x * 16.0, p.y * 0.5));
            clay = mix(clay, clay * vec3(0.80, 0.90, 0.70), smoothstep(0.75, 1.5, abs(p.x)) * 0.55);
            float feet = exp(-pow((abs(p.y) - 8.5) / 1.0, 2.0)) * exp(-pow(p.x / 0.8, 2.0));
            clay *= 1.0 - 0.13 * feet * (0.5 + noise(p * 5.0));
            col = mix(grass, clay, strip);
          }

          // ---- creases, in whitewash
          float paint = line(z - 10.06, 0.028) * step(ax, 1.32);
          paint = max(paint, line(z - 8.84, 0.028) * step(ax, 1.83));
          paint = max(paint, line(ax - 1.32, 0.028) * step(8.84, z) * step(z, 11.28));
          col = mix(col, vec3(0.55) * mix(vec3(1.0), grit, 0.5), paint * 0.95);

          // ---- discs of the inner circle
          float an = atan(p.y, p.x) / 6.2831853 * 40.0;
          float disc = length(vec2((fract(an) - 0.5) * 6.2831853 * 21.0 / 40.0, r - 21.0));
          float px = fwidth(r) * 0.8;
          col = mix(col, vec3(0.70), 1.0 - smoothstep(0.13 - px, 0.13 + px, disc));

          // ---- floodlight: even across the middle, easing off toward the rope
          float pools = 0.0;
          for (int i = 0; i < 4; i++) {
            float a = 0.7853982 + float(i) * 1.5707963;
            vec2 d = p - vec2(sin(a), -cos(a)) * 16.0;
            pools += exp(-dot(d, d) / 520.0);
          }
          float light = 0.07 + uPower * (1.02 + 0.36 * pools);
          // Damp grass catches the lamps at a low angle.
          float sheen = pow(1.0 - clamp(view.y, 0.0, 1.0), 5.0) * (1.0 - strip) * 0.020 * uPower;

          // ---- the rope and the boards sit on the grass
          light *= 1.0 - 0.55 * exp(-abs(r - ${ROPE.toFixed(1)}) * 8.0);
          light *= 1.0 - 0.60 * exp(-max(0.0, 36.45 - r) * 1.9);
          vec3 glow = textureLod(uBoards, vec2(atan(p.x, p.y) / 6.2831853 * -4.0 + uShift, 0.5), 6.0).rgb;
          vec3 spill = glow * exp(-max(0.0, 36.45 - r) * 0.85) * 0.42 * uPower * step(r, 36.6);

          col = col * (light + spill * 2.2) + vec3(0.75, 0.88, 1.0) * sheen + spill * 0.045;

          // ---- round the outside: a walk, a lawn, a walk
          if (r > 36.6) {
            float ring = abs(fract(r / 1.6) - 0.5) * 1.6;
            float spoke = abs(fract(atan(p.y, p.x) / 6.2831853 * 168.0) - 0.5) * r * 6.2831853 / 168.0;
            float joint = 1.0 - smoothstep(0.02, 0.02 + fwidth(r) * 1.5, min(ring, spoke));
            vec3 stone = vec3(0.150, 0.158, 0.190) * (1.0 - 0.4 * joint * (1.0 - smoothstep(50.0, 130.0, dist)));
            float lawn = smoothstep(51.0 - px, 51.0 + px, r) * (1.0 - smoothstep(57.0 - px, 57.0 + px, r));
            float kerb = max(line(r - 51.0, 0.14), line(r - 57.0, 0.14));
            col = mix(stone, vec3(0.036, 0.120, 0.028) * mix(vec3(1.0), blades, 0.6), lawn);
            col = mix(col, vec3(0.42, 0.43, 0.46), kerb);
            col *= 0.09 + uPower * 0.62 * exp(-max(0.0, r - 44.0) * 0.032);
          }

          float haze = 1.0 - exp(-max(0.0, dist - 40.0) * 0.0040);
          col = mix(col, uHaze * 0.36, haze * smoothstep(34.0, 110.0, r));
          gl_FragColor = vec4(col, 1.0);
        }`,
    }),
  );

  const turns = Math.round((ROPE * Math.PI * 2) / 0.42);
  rope.repeat.set(turns, 1);
  const line = new THREE.TorusGeometry(ROPE, 0.09, 12, 480);
  const uv = line.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * turns, uv.getY(i));
  const ropeMesh = new THREE.Mesh(line.rotateX(Math.PI / 2).translate(0, 0.085, 0), litMaterial({ map: rope, color: "#ffffff", boost: 1.02 }));

  // Drawn after whatever stands on it, so no pixel of turf is worked out and then covered.
  field.renderOrder = 1;
  const group = new THREE.Group();
  group.add(field, ropeMesh, makeBlades(small ? 9_000 : 30_000));
  return { group, uniforms };
}

/** Real blades either side of the near end of the pitch, where the opening shot kneels. */
function makeBlades(count: number) {
  const rnd = seeded(619);
  // Three blades to a tuft, each a leaning triangle.
  const at: number[] = [];
  const tip: number[] = [];
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    const [cx, cz] = [Math.cos(a) * 0.007, Math.sin(a) * 0.007];
    const [wx, wz] = [Math.cos(a + 1.3) * 0.0022, Math.sin(a + 1.3) * 0.0022];
    at.push(cx - wx, 0, cz - wz, cx + wx, 0, cz + wz, cx * 2.6, 1, cz * 2.6);
    tip.push(0, 0, 1);
  }
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  geo.setAttribute("aTip", new THREE.Float32BufferAttribute(tip, 1));
  const place = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const side = rnd() < 0.42 ? -1 : 1;
    // Thickest along the edge of the strip.
    const x = side * (1.56 + Math.pow(rnd(), 1.5) * 4.2);
    const z = 5.2 + rnd() * 7.2;
    const fade = Math.min(1, (5.76 - Math.abs(x)) / 1.6, (z - 5.2) / 1.6);
    place.set([x, z, (0.02 + rnd() * 0.022) * Math.max(0, fade), rnd()], i * 4);
  }
  geo.setAttribute("aPlace", new THREE.InstancedBufferAttribute(place, 4));
  geo.instanceCount = count;
  const mesh = new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { uPower: power },
      vertexShader: /* glsl */ `
        attribute float aTip; attribute vec4 aPlace;
        varying float vTip; varying float vR; varying vec3 vWorld;
        void main() {
          float a = aPlace.w * 6.2831853;
          vec3 p = position;
          p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
          // Gone by the time they would be smaller than a pixel and start to sparkle.
          float near = 1.0 - smoothstep(5.5, 9.5, distance(cameraPosition, vec3(aPlace.x, 0.0, aPlace.y)));
          p.y *= aPlace.z * near;
          p.xz = p.xz * step(0.01, near) + aPlace.xy;
          vTip = aTip; vR = aPlace.w; vWorld = p;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uPower;
        varying float vTip; varying float vR; varying vec3 vWorld;
        ${TURF}
        void main() {
          vec3 c = turf(vWorld.xz, normalize(cameraPosition - vWorld));
          c *= mix(0.62, 1.38, vTip) * (0.82 + 0.36 * vR);
          gl_FragColor = vec4(c * (0.07 + 1.25 * uPower), 1.0);
        }`,
    }),
  );
  mesh.frustumCulled = false;
  return mesh;
}

interface Panel {
  text: string;
  back: string;
  ink: string;
}

/** The ring of LED boards behind the rope. */
export function makeBoards(font: string, small: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = small ? 4096 : 8192;
  canvas.height = canvas.width / 32;
  const ctx = canvas.getContext("2d")!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  // Seen from inside the ring, so the picture has to be turned round.
  texture.repeat.x = -4;
  texture.anisotropy = 16;
  const material = new THREE.MeshBasicMaterial({ map: texture, side: THREE.BackSide });
  material.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <map_fragment>",
      /* glsl */ `#include <map_fragment>
      {
        // The lamps of the screen, and the joins between its cabinets, up close only.
        vec2 g = vMapUv * vec2(3072.0, 96.0);
        float w = max(fwidth(g.x), fwidth(g.y));
        vec2 d = abs(fract(g) - 0.5);
        diffuseColor.rgb *= 1.0 - 0.2 * smoothstep(0.30, 0.5, max(d.x, d.y)) * (1.0 - smoothstep(0.18, 0.55, w));
        float join = abs(fract(vMapUv.x * 32.0) - 0.5);
        diffuseColor.rgb *= 1.0 - 0.45 * smoothstep(0.5 - fwidth(vMapUv.x * 32.0) * 1.3, 0.5, join);
      }`,
    );
  };
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(BOARD_R, BOARD_R, BOARD_H, 180, 1, true).translate(0, BOARD_H / 2 + 0.1, 0),
    material,
  );
  const group = new THREE.Group();
  const metal = litMaterial({ color: "#aeb6cc", side: THREE.DoubleSide });
  for (const [y, h] of [[0.06, 0.12], [BOARD_H + 0.13, 0.07]]) {
    group.add(new THREE.Mesh(new THREE.CylinderGeometry(BOARD_R - 0.05, BOARD_R - 0.05, h, 180, 1, true).translate(0, y, 0), metal));
  }
  group.add(new THREE.Mesh(new THREE.RingGeometry(BOARD_R - 0.05, BOARD_R + 0.2, 180, 1).rotateX(-Math.PI / 2).translate(0, BOARD_H + 0.165, 0), metal));
  group.add(mesh);

  const draw = (panels: Panel[]) => {
    const w = canvas.width / panels.length;
    const full = canvas.height * 0.82;
    panels.forEach((p, i) => {
      ctx.fillStyle = p.back;
      ctx.fillRect(i * w, 0, w, canvas.height);
      ctx.fillStyle = p.ink;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.font = `800 ${full}px ${font}`;
      const px = full * Math.min(1, (w * 0.88) / ctx.measureText(p.text).width);
      ctx.font = `800 ${px}px ${font}`;
      const box = ctx.measureText(p.text);
      const y = canvas.height / 2 + (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2;
      ctx.fillText(p.text, i * w + w / 2, y);
    });
    texture.needsUpdate = true;
  };
  return { group, texture, material, draw };
}
