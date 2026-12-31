import * as THREE from "three";
import { power } from "./lit.ts";

/**
 * The four shadows everything has on a floodlit ground, one from each mast.
 * Each is the object itself pressed flat on to the grass from the lamp's side.
 */
export function makeShadows(objects: THREE.Mesh[]) {
  const group = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({ color: "#04110a", transparent: true, depthFunc: THREE.LessDepth });
  const press = Array.from({ length: 4 }, (_, i) => {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const [x, y, z] = [Math.sin(a) * 49, 31, -Math.cos(a) * 49];
    // Each a hair above the last, so where two cross it is darker.
    const lift = 0.003 + i * 0.0012;
    return new THREE.Matrix4().set(y, -x, 0, 0, 0, -lift, 0, lift * y, 0, -z, y, 0, 0, -1, 0, y);
  });
  const pairs = objects.map((from) => {
    const flat = new THREE.InstancedMesh(from.geometry, material, 4);
    flat.frustumCulled = false;
    flat.renderOrder = 1;
    group.add(flat);
    return { from, flat, seen: new THREE.Matrix4().set(...(Array(16).fill(NaN) as THREE.Matrix4Tuple)) };
  });
  const m = new THREE.Matrix4();
  const update = () => {
    material.opacity = 0.36 * power.value;
    for (const { from, flat, seen } of pairs) {
      flat.visible = from.visible;
      from.updateWorldMatrix(true, false);
      // The stumps never move; only what has moved is worked out again.
      if (seen.equals(from.matrixWorld)) continue;
      seen.copy(from.matrixWorld);
      press.forEach((p, i) => flat.setMatrixAt(i, m.multiplyMatrices(p, from.matrixWorld)));
      flat.instanceMatrix.needsUpdate = true;
    }
  };
  return { group, update };
}
