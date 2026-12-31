import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { FLOOD, litMaterial, power } from "./lit.ts";
import { seeded } from "./seeded.ts";

const ROWS = 5;
const FIRST = 38.7;
const TREAD = 1.12;
const RISE = 0.5;
const BASE = 1.2;
const rowR = (row: number) => FIRST + row * TREAD;
const rowY = (row: number) => BASE + row * RISE;

/** How many parts the ring of people is drawn in. */
const PARTS = 8;

type P3 = [number, number, number];
/** What a corner belongs to, so one mesh can carry four colours. */
const [SKIN, HAIR, SHIRT, LEGS] = [0, 1, 2, 3];

function tagged(geo: THREE.BufferGeometry, part: number) {
  const plain = geo.index ? geo.toNonIndexed() : geo;
  plain.deleteAttribute("uv");
  plain.setAttribute("aPart", new THREE.BufferAttribute(new Float32Array(plain.attributes.position.count).fill(part), 1));
  return plain;
}

/** An arm or a leg: a tapering tube from one joint to the next. */
function limb(a: P3, b: P3, ra: number, rb: number, part: number, open = true) {
  const [from, to] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const along = to.clone().sub(from);
  const geo = new THREE.CylinderGeometry(rb, ra, along.length() + ra * 0.7, 5, 1, open);
  geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.normalize()));
  return tagged(geo.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), part);
}

interface Pose {
  /** Height of the hips: 0.45 on a seat, 0.86 on their feet. */
  hips: number;
  left: [elbow: P3, hand: P3];
  right: [elbow: P3, hand: P3];
}

/**
 * A person facing +z, feet at the origin. Arms are given from the hips up.
 * There are two thousand of them and each is seen small, so every facet counts.
 */
function person({ hips, left, right }: Pose) {
  const up = (p: P3): P3 => [p[0], p[1] + hips, p[2]];
  const parts: THREE.BufferGeometry[] = [];
  const seated = hips < 0.6;
  for (const s of [-1, 1]) {
    if (seated) {
      parts.push(limb([s * 0.09, hips, 0], [s * 0.11, hips + 0.03, 0.4], 0.085, 0.065, LEGS));
      parts.push(limb([s * 0.11, hips, 0.41], [s * 0.11, 0.06, 0.38], 0.06, 0.045, LEGS));
    } else parts.push(limb([s * 0.085, hips, 0], [s * 0.1, 0.04, 0], 0.085, 0.05, LEGS));
  }
  // Chest: wider at the shoulder than the waist, and flat front to back.
  const chest = new THREE.CylinderGeometry(0.185, 0.145, 0.5, 8, 1, true).scale(1, 1, 0.6).translate(0, hips + 0.25, 0);
  const yoke = new THREE.SphereGeometry(0.187, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.4, 0.6).translate(0, hips + 0.495, 0);
  parts.push(tagged(chest, SHIRT), tagged(yoke, SHIRT));
  parts.push(limb([0, hips + 0.53, 0], [0, hips + 0.63, 0.01], 0.05, 0.047, SKIN));
  parts.push(tagged(new THREE.SphereGeometry(0.1, 8, 6).scale(0.86, 1.16, 0.96).translate(0, hips + 0.735, 0.015), SKIN));
  parts.push(tagged(new THREE.SphereGeometry(0.11, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.6).scale(0.93, 1.08, 1.02).rotateX(-0.72).translate(0, hips + 0.757, -0.004), HAIR));
  // Brows and eyes: two dark marks are enough to turn a ball into a face.
  for (const x of [-0.034, 0.034]) parts.push(tagged(new THREE.PlaneGeometry(0.034, 0.013).translate(x, hips + 0.757, 0.108), HAIR));
  parts.push(tagged(new THREE.BoxGeometry(0.02, 0.034, 0.022).translate(0, hips + 0.722, 0.112), SKIN));
  for (const [s, [elbow, hand]] of [[-1, left], [1, right]] as const) {
    const shoulder: P3 = [s * 0.185, 0.47, 0];
    parts.push(limb(up(shoulder), up(elbow), 0.056, 0.047, SHIRT, false));
    parts.push(limb(up(elbow), up(hand), 0.038, 0.03, SKIN));
    parts.push(tagged(new THREE.SphereGeometry(0.042, 5, 3).translate(...up(hand)), SKIN));
  }
  return mergeGeometries(parts);
}

/** How people watch cricket, and how many in a hundred do it that way. */
const POSES: { share: number; pose: Pose }[] = [
  { share: 40, pose: { hips: 0.45, left: [[-0.25, 0.2, 0.08], [-0.13, 0.06, 0.33]], right: [[0.25, 0.2, 0.08], [0.13, 0.06, 0.33]] } },
  { share: 20, pose: { hips: 0.45, left: [[-0.25, 0.22, 0.14], [-0.03, 0.4, 0.3]], right: [[0.25, 0.22, 0.14], [0.03, 0.4, 0.3]] } },
  { share: 14, pose: { hips: 0.86, left: [[-0.27, 0.22, 0.02], [-0.22, -0.02, 0.1]], right: [[0.27, 0.22, 0.02], [0.22, -0.02, 0.1]] } },
  { share: 14, pose: { hips: 0.86, left: [[-0.33, 0.68, 0.04], [-0.27, 0.95, 0.08]], right: [[0.33, 0.68, 0.04], [0.29, 0.94, 0.08]] } },
  { share: 12, pose: { hips: 0.86, left: [[-0.26, 0.24, 0.08], [-0.1, 0.2, 0.24]], right: [[0.34, 0.66, 0.06], [0.24, 0.92, 0.12]] } },
];

const SKINS = ["#c98d64", "#b87a52", "#a0683f", "#d8a57c", "#8a5636"];
const PLAIN = ["#f4f2ec", "#f4f2ec", "#dfe5ee", "#26335f", "#3a3f4d", "#c9d6ea", "#e8dcc4", "#7b8798"];

/** A ring of seats behind the boards, and the people in them. They jump for a six. */
export function makeStand(colors: string[], full: number) {
  const group = new THREE.Group();
  const rnd = seeded(97);

  // ---- the steps
  const concrete = litMaterial({ color: "#8d95a8", side: THREE.DoubleSide });
  for (let i = 0; i < ROWS; i++) {
    const inner = rowR(i) - TREAD * 0.52;
    group.add(new THREE.Mesh(new THREE.RingGeometry(inner, inner + TREAD, 160, 1).rotateX(-Math.PI / 2).translate(0, rowY(i), 0), concrete));
    group.add(new THREE.Mesh(new THREE.CylinderGeometry(inner, inner, i ? RISE : BASE, 160, 1, true).translate(0, rowY(i) - (i ? RISE : BASE) / 2, 0), concrete));
  }
  const rim = rowR(ROWS - 1) + TREAD * 0.48;
  const top = rowY(ROWS - 1);
  const wall = litMaterial({ color: "#1c3ed0", side: THREE.DoubleSide });
  group.add(new THREE.Mesh(new THREE.CylinderGeometry(rim, rim, top + 1.05, 160, 1, true).translate(0, (top + 1.05) / 2, 0), wall));
  group.add(new THREE.Mesh(new THREE.TorusGeometry(rim, 0.05, 6, 200).rotateX(Math.PI / 2).translate(0, top + 1.1, 0), litMaterial({ color: "#f2f4fb" })));

  // ---- the seats
  const places: { a: number; row: number }[] = [];
  for (let row = 0; row < ROWS; row++) {
    const n = Math.floor((Math.PI * 2 * rowR(row)) / 0.62);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      // Twelve stairways, each in the gap between two towers.
      const toStair = Math.abs((((a / (Math.PI / 6)) % 1) + 1) % 1 - 0.5) * (Math.PI / 6) * rowR(row);
      if (toStair > 0.75) places.push({ a, row });
    }
  }
  const seat = mergeGeometries([
    new THREE.BoxGeometry(0.46, 0.05, 0.42).translate(0, 0.4, 0),
    new THREE.BoxGeometry(0.46, 0.42, 0.05).rotateX(-0.14).translate(0, 0.62, -0.23),
  ]);
  const seats = new THREE.InstancedMesh(seat, litMaterial(), places.length);
  seats.frustumCulled = false;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const v = new THREE.Vector3();
  const s = new THREE.Vector3(1, 1, 1);
  const shell = [new THREE.Color("#1f49ff"), new THREE.Color("#ffb31a")];
  places.forEach(({ a, row }, i) => {
    q.setFromAxisAngle(up, -a);
    seats.setMatrixAt(i, m.compose(v.set(Math.sin(a) * rowR(row), rowY(row), -Math.cos(a) * rowR(row)), q, s));
    seats.setColorAt(i, shell[row === 2 ? 1 : 0]);
  });
  group.add(seats);

  // ---- the people
  const uniforms = { uTime: { value: 0 }, uCheer: { value: 0 }, uPower: power };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      attribute float aPart; attribute float aPhase; attribute vec3 aSkin;
      uniform float uTime, uCheer;
      varying vec3 vC, vN, vAt;
      void main() {
        vec3 p = position;
        float hop = abs(sin(uTime * (5.0 + aPhase) + aPhase * 9.0));
        p.y += hop * (0.012 + 0.42 * uCheer * step(0.25, fract(aPhase * 7.0)));
        vec3 legs = mix(vec3(0.018, 0.026, 0.065), vec3(0.10, 0.09, 0.08), step(0.6, fract(aPhase * 13.0)));
        vC = aPart < 0.5 ? aSkin : aPart < 1.5 ? vec3(0.012, 0.010, 0.011) : aPart < 2.5 ? instanceColor : legs;
        vec4 world = instanceMatrix * vec4(p, 1.0);
        vN = mat3(instanceMatrix) * normal;
        vAt = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uPower;
      varying vec3 vC, vN, vAt;
      ${FLOOD}
      void main() { gl_FragColor = vec4(vC * flood(normalize(vN), vAt) * 0.92, 1.0); }`,
  });
  const taken = places.filter(() => rnd() < full);
  // By pose, and by which part of the ring they are in: what is behind the camera is then never drawn.
  const lots: { a: number; row: number }[][] = Array.from({ length: POSES.length * PARTS }, () => []);
  for (const place of taken) {
    let n = rnd() * 100;
    let k = 0;
    while (k < POSES.length - 1 && (n -= POSES[k].share) > 0) k++;
    lots[k * PARTS + Math.floor((place.a / (Math.PI * 2)) * PARTS)].push(place);
  }
  const shirts = [...PLAIN, ...PLAIN, ...colors.map((c) => `#${new THREE.Color(c).lerp(new THREE.Color("#7a8094"), 0.16).getHexString()}`)].map((c) => new THREE.Color(c));
  const skins = SKINS.map((c) => new THREE.Color(c));
  const bodies = POSES.map(({ pose }) => person(pose));
  lots.forEach((lot, i) => {
    if (!lot.length) return;
    const k = Math.floor(i / PARTS);
    const geo = new THREE.BufferGeometry();
    // The body is shared; only who is sitting where is their own.
    for (const [name, data] of Object.entries(bodies[k].attributes)) geo.setAttribute(name, data);
    const mesh = new THREE.InstancedMesh(geo, material, lot.length);
    const phase = new Float32Array(lot.length);
    const skin = new Float32Array(lot.length * 3);
    lot.forEach(({ a, row }, i) => {
      const r = rowR(row) - (POSES[k].pose.hips > 0.6 ? 0.3 : 0.02);
      const tall = 0.93 + rnd() * 0.15;
      q.setFromAxisAngle(up, -a + (rnd() - 0.5) * 0.5);
      mesh.setMatrixAt(i, m.compose(v.set(Math.sin(a) * r, rowY(row), -Math.cos(a) * r), q, s.set(tall * (0.95 + rnd() * 0.16), tall, tall)));
      mesh.setColorAt(i, shirts[Math.floor(rnd() * shirts.length)]);
      phase[i] = rnd();
      skins[Math.floor(rnd() * skins.length)].toArray(skin, i * 3);
    });
    geo.setAttribute("aPhase", new THREE.InstancedBufferAttribute(phase, 1));
    geo.setAttribute("aSkin", new THREE.InstancedBufferAttribute(skin, 3));
    mesh.computeBoundingSphere();
    // Room for a jump.
    mesh.boundingSphere!.radius += 1;
    group.add(mesh);
  });

  group.add(makeTrees());
  return { group, uniforms };
}

/** Neem trees on the lawn between the stand and the buildings. */
function makeTrees() {
  const rnd = seeded(211);
  const group = new THREE.Group();
  const crown = mergeGeometries(
    Array.from({ length: 15 }, (_, i) => {
      // Clumps round a dome, each one crumpled so it catches the light as leaves do.
      const a = i * 2.4;
      const h = i / 14;
      const out = 1.35 * Math.sqrt(1 - h * h * 0.92);
      const clump = new THREE.IcosahedronGeometry(0.62 + rnd() * 0.3, 1);
      const at = clump.attributes.position;
      for (let k = 0; k < at.count; k++) {
        const n = 0.8 + 0.36 * Math.abs(Math.sin(at.getX(k) * 41.3 + at.getY(k) * 27.7 + at.getZ(k) * 35.1 + i));
        at.setXYZ(k, at.getX(k) * n, at.getY(k) * n, at.getZ(k) * n);
      }
      clump.computeVertexNormals();
      return clump.translate(Math.cos(a) * out, 2.5 + h * 2.1, Math.sin(a) * out);
    }),
  );
  const trunk = new THREE.CylinderGeometry(0.12, 0.2, 2.6, 7).translate(0, 1.3, 0);
  const count = 60;
  const leaves = new THREE.InstancedMesh(crown, litMaterial(), count);
  const wood = new THREE.InstancedMesh(trunk, litMaterial({ color: "#5b4433" }), count);
  leaves.frustumCulled = wood.frustumCulled = false;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (rnd() - 0.5) * 0.05;
    const r = 53 + rnd() * 2.4;
    const size = 0.8 + rnd() * 0.45;
    m.compose(new THREE.Vector3(Math.sin(a) * r, 0, -Math.cos(a) * r), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6), new THREE.Vector3(size, size * (0.9 + rnd() * 0.25), size));
    leaves.setMatrixAt(i, m);
    wood.setMatrixAt(i, m);
    leaves.setColorAt(i, c.setHSL(0.29 + rnd() * 0.05, 0.62, 0.115 + rnd() * 0.05));
  }
  return group.add(leaves, wood);
}
