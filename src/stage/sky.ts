import * as THREE from "three";
import { seeded } from "./seeded.ts";

export function makeSky() {
  const group = new THREE.Group();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(420, 32, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: /* glsl */ `
        varying vec3 vP;
        void main() {
          float h = vP.y;
          vec3 top = vec3(0.004, 0.010, 0.085);
          vec3 mid = vec3(0.010, 0.050, 0.420);
          vec3 low = vec3(0.045, 0.190, 0.900);
          vec3 glow = vec3(1.00, 0.36, 0.14);
          vec3 c = mix(low, mid, smoothstep(0.02, 0.30, h));
          c = mix(c, top, smoothstep(0.26, 0.95, h));
          c += glow * 0.34 * exp(-max(h, 0.0) * 13.0);
          c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.004;
          gl_FragColor = vec4(c, 1.0);
        }`,
    }),
  );
  // Last of the solid things: only the gaps are left to fill.
  dome.renderOrder = 2;
  const rnd = seeded(5);
  const at: number[] = [];
  for (let i = 0; i < 520; i++) {
    const a = rnd() * Math.PI * 2;
    const y = 0.3 + rnd() * 0.7;
    const r = Math.sqrt(1 - y * y);
    at.push(Math.cos(a) * r * 400, y * 400, Math.sin(a) * r * 400);
  }
  const stars = new THREE.Points(
    new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(at, 3)),
    new THREE.PointsMaterial({ color: "#c9d6ff", size: 1.5, sizeAttenuation: false, transparent: true, opacity: 0.6 }),
  );
  group.add(dome, stars);
  return group;
}

const SLOTS = 8;
const SPARKS = 170;

/** Bursts are worked out on the graphics card; firing one only sets three numbers. */
export function makeFireworks(colors: string[]) {
  const rnd = seeded(77);
  const n = SLOTS * SPARKS;
  const dir = new Float32Array(n * 3);
  const slot = new Float32Array(n);
  const seed = new Float32Array(n);
  const v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    v.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(0.72 + rnd() * 0.28).toArray(dir, i * 3);
    slot[i] = Math.floor(i / SPARKS);
    seed[i] = rnd();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(dir, 3));
  geo.setAttribute("aSlot", new THREE.BufferAttribute(slot, 1));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  const uniforms = {
    uTime: { value: 0 },
    uScale: { value: 1 },
    uFrom: { value: Array.from({ length: SLOTS }, () => new THREE.Vector4(0, 0, 0, -99)) },
    uColor: { value: Array.from({ length: SLOTS }, () => new THREE.Color()) },
  };
  const points = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute float aSlot, aSeed;
        uniform float uTime, uScale;
        uniform vec4 uFrom[${SLOTS}];
        uniform vec3 uColor[${SLOTS}];
        varying vec4 vC;
        void main() {
          int i = int(aSlot);
          float age = uTime - uFrom[i].w;
          float on = step(0.0, age) * step(age, 2.6);
          float reach = 25.0 * (1.0 - exp(-age * 2.4));
          vec3 p = uFrom[i].xyz + position * reach - vec3(0.0, 2.1 * age * age, 0.0);
          vec4 mv = viewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float fade = pow(max(0.0, 1.0 - age / (1.7 + aSeed * 0.9)), 1.5);
          gl_PointSize = on * uScale * (430.0 + 420.0 * aSeed) * (0.35 + 0.65 * fade) / -mv.z;
          float twinkle = 0.7 + 0.3 * sin(age * 30.0 + aSeed * 50.0);
          vC = vec4(mix(vec3(1.0), uColor[i], smoothstep(0.0, 0.35, age)) * 2.6, fade * twinkle * on);
        }`,
      fragmentShader: `varying vec4 vC; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vC.rgb * vC.a * smoothstep(.5, .05, d), 1.); }`,
    }),
  );
  points.frustumCulled = false;
  let next = 0;
  const fire = (at: THREE.Vector3, time: number, color?: string) => {
    uniforms.uFrom.value[next].set(at.x, at.y, at.z, time);
    uniforms.uColor.value[next].set(color ?? colors[Math.floor(Math.random() * colors.length)]);
    next = (next + 1) % SLOTS;
  };
  return { points, uniforms, fire };
}
