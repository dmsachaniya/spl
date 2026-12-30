import * as THREE from "three";

/** Shared by everything the floodlights fall on, so the whole ground warms up together. */
export const power = { value: 0 };

/** Light from the masts for a point in the ring: down, and outward from the middle. */
export const FLOOD = /* glsl */ `
  float flood(vec3 n, vec3 at) {
    vec3 toLight = normalize(vec3(-at.x * 0.7, 24.0, -at.z * 0.7));
    float direct = max(0.0, dot(n, toLight));
    float sky = 0.5 + 0.5 * n.y;
    return 0.05 + 0.10 * sky + uPower * (0.16 * sky + 0.86 * direct);
  }`;

/** Plain painted surfaces: concrete, seats, rails, trees, the rope. */
export function litMaterial(options: { color?: string; map?: THREE.Texture; side?: THREE.Side; boost?: number } = {}) {
  return new THREE.ShaderMaterial({
    side: options.side ?? THREE.FrontSide,
    defines: options.map ? { HAS_MAP: "" } : {},
    uniforms: { uPower: power, uColor: { value: new THREE.Color(options.color ?? "#ffffff").multiplyScalar(options.boost ?? 1) }, uMap: { value: options.map ?? null } },
    vertexShader: /* glsl */ `
      varying vec3 vC, vN, vAt; varying vec2 vUv2;
      void main() {
        vec4 p = vec4(position, 1.0);
        vec3 n = normal;
        vC = vec3(1.0);
        #ifdef USE_INSTANCING
          p = instanceMatrix * p;
          n = mat3(instanceMatrix) * n;
        #endif
        #ifdef USE_INSTANCING_COLOR
          vC = instanceColor;
        #endif
        vec4 world = modelMatrix * p;
        vN = mat3(modelMatrix) * n;
        vAt = world.xyz;
        vUv2 = uv;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uPower; uniform vec3 uColor; uniform sampler2D uMap;
      varying vec3 vC, vN, vAt; varying vec2 vUv2;
      ${FLOOD}
      void main() {
        vec3 c = uColor * vC;
        #ifdef HAS_MAP
          c *= texture2D(uMap, vUv2).rgb;
        #endif
        vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
        gl_FragColor = vec4(c * flood(n, vAt), 1.0);
      }`,
  });
}
