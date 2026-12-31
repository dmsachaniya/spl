import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { seeded } from "./seeded.ts";

export const STUMPS_Z = 10.06;

/** Stumps at both ends, and a bat leaning on the near set. */
export function makeWicket() {
  const group = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: "#ffc247", roughness: 0.42 });
  const band = new THREE.MeshStandardMaterial({ color: "#e1261a", roughness: 0.4 });
  const bail = new THREE.MeshStandardMaterial({ color: "#ff5a3d", emissive: "#ff2a12", emissiveIntensity: 1.4 });
  const stump = new THREE.CylinderGeometry(0.024, 0.024, 0.9, 20).translate(0, 0.45, 0);
  const tip = new THREE.SphereGeometry(0.024, 16, 10).translate(0, 0.9, 0);
  const ring = new THREE.CylinderGeometry(0.0255, 0.0255, 0.13, 20);
  for (const z of [STUMPS_Z, -STUMPS_Z]) {
    for (const x of [-0.115, 0, 0.115]) {
      const s = new THREE.Mesh(stump, wood);
      const t = new THREE.Mesh(tip, wood);
      const r = new THREE.Mesh(ring, band);
      r.position.y = 0.66;
      const one = new THREE.Group().add(s, t, r);
      one.position.set(x, 0, z);
      group.add(one);
    }
    for (const x of [-0.058, 0.058]) {
      const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.085, 6, 12).rotateZ(Math.PI / 2), bail);
      b.position.set(x, 0.925, z);
      group.add(b);
    }
  }

  // The bat, drawn face on: shoulders, a full blade and a rounded toe.
  const blade = new THREE.Shape();
  blade.moveTo(-0.028, 0.6);
  blade.bezierCurveTo(-0.03, 0.55, -0.062, 0.55, -0.062, 0.5);
  blade.lineTo(-0.062, 0.05);
  blade.quadraticCurveTo(-0.06, 0, 0, -0.004);
  blade.quadraticCurveTo(0.06, 0, 0.062, 0.05);
  blade.lineTo(0.062, 0.5);
  blade.bezierCurveTo(0.062, 0.55, 0.03, 0.55, 0.028, 0.6);
  const willow = new THREE.Mesh(
    new THREE.ExtrudeGeometry(blade, { depth: 0.03, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.012, bevelSegments: 4, curveSegments: 16 }),
    new THREE.MeshStandardMaterial({ color: "#f1cf94", roughness: 0.55 }),
  );
  const grip = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.018, 0.27, 6, 18).translate(0, 0.74, 0.015),
    new THREE.MeshStandardMaterial({ color: "#1c3cff", roughness: 0.7 }),
  );
  const sticker = new THREE.Mesh(
    new THREE.PlaneGeometry(0.1, 0.2).translate(0, 0.38, 0.0435),
    new THREE.MeshStandardMaterial({ color: "#e1261a", roughness: 0.4 }),
  );
  const bat = new THREE.Group().add(willow, grip, sticker);
  bat.position.set(0.31, 0.01, STUMPS_Z + 0.16);
  bat.rotation.set(-0.13, 0.1, 0.17);
  group.add(bat);
  const casts: THREE.Mesh[] = [];
  group.traverse((o) => void (o instanceof THREE.Mesh && o !== sticker && casts.push(o)));
  return { group, bat, bail, casts };
}

/** Red leather with a stitched seam. */
export function makeBall() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const x = c.getContext("2d")!;
  x.fillStyle = "#d3180c";
  x.fillRect(0, 0, 1024, 512);
  x.fillStyle = "#fff4dc";
  x.fillRect(0, 251, 1024, 10);
  for (let i = 0; i < 64; i++) for (const y of [222, 236, 268, 282]) x.fillRect(i * 16 + 3, y, 9, 6);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.SphereGeometry(1, 40, 28),
    new THREE.MeshStandardMaterial({ map, roughness: 0.34, emissive: "#ff2410", emissiveIntensity: 0.18 }),
  );
}

export function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.18, "rgba(255,255,255,.55)");
  g.addColorStop(0.5, "rgba(255,255,255,.12)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

const MAST = 30;

/** Four floodlight masts, standing in the gaps between towers. */
export function makeMasts(glow: THREE.Texture) {
  const group = new THREE.Group();
  const steel = new THREE.MeshBasicMaterial({ color: "#22337d" });
  const lamps: THREE.Material[] = [];
  // Twelve lamps to a mast, as one shape.
  const bank = mergeGeometries(
    Array.from({ length: 12 }, (_, i) => new THREE.CircleGeometry(0.78, 24).translate(((i % 4) - 1.5) * 1.95, (Math.floor(i / 4) - 1) * 1.65, 0.28)),
  );
  const beam = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uPower: { value: 0 } },
    vertexShader: `varying float vD; varying vec3 vN; varying vec3 vV;
      void main(){ vD = uv.y; vN = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position,1.); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform float uPower; varying float vD; varying vec3 vN; varying vec3 vV;
      void main(){ float soft = pow(clamp(abs(dot(vN, vV)), 0., 1.), 2.6); gl_FragColor = vec4(vec3(.55,.72,1.) * pow(clamp(vD, 0., 1.), 5.) * soft * .3 * uPower, 1.); }`,
  });
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const mast = new THREE.Group();
    mast.position.set(Math.sin(a) * 49, 0, -Math.cos(a) * 49);
    mast.rotation.y = -a;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.6, MAST, 10).translate(0, MAST / 2, 0), steel);
    const head = new THREE.Group();
    head.position.set(0, MAST + 1, 0.4);
    head.rotation.x = 0.55;
    head.add(new THREE.Mesh(new THREE.BoxGeometry(8.4, 5.4, 0.5), steel));
    const lamp = new THREE.MeshBasicMaterial({ color: "#eaf1ff" });
    lamps.push(lamp);
    head.add(new THREE.Mesh(bank, lamp));
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glow, color: "#a9c4ff", blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }),
    );
    halo.scale.setScalar(17);
    halo.position.z = 1.5;
    head.add(halo);
    lamps.push(halo.material);
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 17, 52, 40, 1, true).translate(0, -26, 0), beam);
    cone.position.copy(head.position);
    cone.rotation.x = -0.82;
    mast.add(pole, head, cone);
    group.add(mast);
  }
  /** `level(i)` is how far mast i has warmed up, 0 to 1. */
  const setPower = (level: (mast: number) => number) => {
    for (let i = 0; i < 4; i++) {
      const p = level(i);
      (lamps[i * 2] as THREE.MeshBasicMaterial).color.set("#eaf1ff").multiplyScalar(0.05 + p * 3.4);
      (lamps[i * 2 + 1] as THREE.SpriteMaterial).opacity = p * 0.27;
    }
    beam.uniforms.uPower.value = level(3);
  };
  return { group, setPower };
}

/** One kite over each building, in its team's colour: it is January in Ahmedabad. */
export function makeKites(colors: string[], heights: number[]) {
  const group = new THREE.Group();
  const rnd = seeded(23);
  const kites = colors.map((hex, i) => {
    const c = new THREE.Color(hex);
    const pale = new THREE.Color("#ffffff").lerp(c, 0.25);
    // Four panes about the crossed sticks, two of them pale.
    const top = [0, 1.15, 0], left = [-1.3, 0.1, 0], right = [1.3, 0.1, 0], foot = [0, -1.3, 0], mid = [0, 0.1, 0.12];
    const tri = [mid, top, left, mid, right, top, mid, left, foot, mid, foot, right].flat();
    const col = [c, pale, pale, c].flatMap((p) => [p, p, p].flatMap((k) => [k.r, k.g, k.b]));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(tri, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    const kite = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    kite.scale.setScalar(1.25 + rnd() * 0.5);
    // In the gaps, so the sky between two buildings always has one.
    const a = ((i + 0.5) * Math.PI) / 6 + (rnd() - 0.5) * 0.14;
    const r = 50 + rnd() * 10;
    const base = new THREE.Vector3(Math.sin(a) * r, 31 + rnd() * 23, -Math.cos(a) * r);
    const anchor = new THREE.Vector3(Math.sin(a + 0.09) * 66, heights[i] + 1, -Math.cos(a + 0.09) * 66);
    const N = 14;
    const line = new THREE.Line(
      new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3)),
      new THREE.LineBasicMaterial({ color: "#b9c8ff", transparent: true, opacity: 0.4 }),
    );
    line.frustumCulled = false;
    group.add(kite, line);
    return { kite, line, base, anchor, a, k: rnd() * 6, N };
  });
  const p = new THREE.Vector3();
  const update = (time: number) => {
    for (const { kite, line, base, anchor, a, k, N } of kites) {
      p.set(
        base.x + Math.sin(time * 0.5 + k) * 2.2 + Math.sin(time * 1.3 + k * 2) * 0.6,
        base.y + Math.sin(time * 0.7 + k * 3) * 1.6,
        base.z + Math.cos(time * 0.4 + k) * 1.8,
      );
      kite.position.copy(p);
      kite.rotation.set(-0.25 + Math.sin(time * 1.1 + k) * 0.16, -a, Math.sin(time * 0.9 + k) * 0.34);
      const at = line.geometry.attributes.position as THREE.BufferAttribute;
      for (let j = 0; j < N; j++) {
        const u = j / (N - 1);
        at.setXYZ(j, p.x + (anchor.x - p.x) * u, p.y + (anchor.y - p.y) * u - Math.sin(u * Math.PI) * 2.4, p.z + (anchor.z - p.z) * u);
      }
      at.needsUpdate = true;
    }
  };
  return { group, update };
}
