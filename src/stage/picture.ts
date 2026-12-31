import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

/** Radius of the blur at each step of the glow, and how much of it shows. */
const STEPS = [
  { size: 4, reach: 3, share: 1.0 },
  { size: 4, reach: 10, share: 0.8 },
  { size: 8, reach: 14, share: 0.6 },
  { size: 16, reach: 18, share: 0.4 },
  { size: 32, reach: 22, share: 0.2 },
];
const STRENGTH = 0.36;
const RADIUS = 0.6;
const THRESHOLD = 0.95;

const vertexShader = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const flat = (uniforms: Record<string, THREE.IUniform>, fragmentShader: string, defines = {}) =>
  new THREE.ShaderMaterial({ uniforms, defines, vertexShader, fragmentShader, depthTest: false, depthWrite: false });

/** One direction of a Gaussian blur; neighbouring samples are fetched in pairs. */
function blur(reach: number) {
  const weight = (i: number) => (0.39894 * Math.exp((-0.5 * i * i) / (reach / 3) ** 2)) / (reach / 3);
  const at: number[] = [];
  const share: number[] = [];
  for (let i = 1; i < reach; i += 2) {
    const [a, b] = [weight(i), i + 1 < reach ? weight(i + 1) : 0];
    at.push((i * a + (i + 1) * b) / (a + b));
    share.push(a + b);
  }
  return flat(
    { uFrom: { value: null }, uStep: { value: new THREE.Vector2() }, uMid: { value: weight(0) }, uAt: { value: at }, uShare: { value: share } },
    /* glsl */ `
      uniform sampler2D uFrom; uniform vec2 uStep; uniform float uMid, uAt[PAIRS], uShare[PAIRS];
      varying vec2 vUv;
      void main() {
        vec3 sum = texture2D(uFrom, vUv).rgb * uMid;
        for (int i = 0; i < PAIRS; i++) sum += (texture2D(uFrom, vUv + uStep * uAt[i]).rgb + texture2D(uFrom, vUv - uStep * uAt[i]).rgb) * uShare[i];
        gl_FragColor = vec4(sum, 1.0);
      }`,
    { PAIRS: at.length },
  );
}

/**
 * Turns the scene into the finished picture: drawn once with smooth edges, a
 * glow made from a small copy of it, and both put on the screen in one go.
 * Only the first of those touches every pixel more than once, which is what
 * keeps a large screen as smooth as a small one.
 */
export class Picture {
  /** The glow around lit things. The first thing to go on a slow machine. */
  glow = true;
  private readonly scene = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    generateMipmaps: false,
    // Nothing reads the depth afterwards, so it is never copied out.
    resolveDepthBuffer: false,
  });
  private readonly small = (): THREE.WebGLRenderTarget => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  private readonly bright = this.small();
  private readonly mixed = this.small();
  private readonly steps = STEPS.map((s) => ({ ...s, across: this.small(), down: this.small(), material: blur(s.reach) }));
  private readonly quad = new FullScreenQuad();

  private readonly pick = flat(
    { uFrom: { value: this.scene.texture }, uPixel: { value: new THREE.Vector2() } },
    /* glsl */ `
      uniform sampler2D uFrom; uniform vec2 uPixel; varying vec2 vUv;
      vec3 lit(vec2 o) {
        vec3 c = texture2D(uFrom, vUv + o * uPixel).rgb;
        return c * smoothstep(${THRESHOLD.toFixed(2)}, ${(THRESHOLD + 0.01).toFixed(2)}, dot(c, vec3(0.2126, 0.7152, 0.0722)));
      }
      void main() { gl_FragColor = vec4((lit(vec2(-1.0, -1.0)) + lit(vec2(1.0, -1.0)) + lit(vec2(-1.0, 1.0)) + lit(vec2(1.0, 1.0))) * 0.25, 1.0); }`,
  );
  private readonly mix = flat(
    Object.fromEntries(this.steps.map((s, i) => [`uGlow${i}`, { value: s.down.texture }])),
    /* glsl */ `
      ${STEPS.map((_, i) => `uniform sampler2D uGlow${i};`).join(" ")}
      varying vec2 vUv;
      void main() {
        gl_FragColor = vec4(${STEPS.map((s, i) => {
          const share = 3 * STRENGTH * (s.share + (1.2 - s.share - s.share) * RADIUS);
          return `texture2D(uGlow${i}, vUv).rgb * ${share.toFixed(5)}`;
        }).join(" + ")}, 1.0);
      }`,
  );
  private readonly show = flat(
    { uScene: { value: this.scene.texture }, uGlow: { value: this.mixed.texture }, uGlowOn: { value: 1 } },
    /* glsl */ `
      uniform sampler2D uScene, uGlow; uniform float uGlowOn; varying vec2 vUv;
      void main() {
        gl_FragColor = vec4(texture2D(uScene, vUv).rgb + texture2D(uGlow, vUv).rgb * uGlowOn, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  );

  private readonly renderer: THREE.WebGLRenderer;

  constructor(renderer: THREE.WebGLRenderer, samples: number) {
    this.renderer = renderer;
    this.scene.samples = samples;
  }

  /** Gets every shader ready before the first frame, without holding the page up. */
  async prepare(scene: THREE.Scene, camera: THREE.Camera) {
    this.renderer.setRenderTarget(this.scene);
    const ready = this.renderer.compileAsync(scene, camera);
    this.renderer.setRenderTarget(null);
    await ready;
  }

  /** In real pixels. */
  setSize(w: number, h: number) {
    this.scene.setSize(w, h);
    this.pick.uniforms.uPixel.value.set(1 / w, 1 / h);
    const part = (n: number) => [Math.max(1, Math.round(w / n)), Math.max(1, Math.round(h / n))] as const;
    this.bright.setSize(...part(4));
    this.mixed.setSize(...part(4));
    for (const s of this.steps) {
      s.across.setSize(...part(s.size));
      s.down.setSize(...part(s.size));
    }
  }

  private pass(material: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) {
    this.quad.material = material;
    this.renderer.setRenderTarget(to);
    this.quad.render(this.renderer);
  }

  render(scene: THREE.Scene, camera: THREE.Camera) {
    this.renderer.setRenderTarget(this.scene);
    this.renderer.render(scene, camera);
    if (this.glow) {
      this.pass(this.pick, this.bright);
      let from = this.bright;
      for (const { material, across, down } of this.steps) {
        const { uFrom, uStep } = material.uniforms;
        uFrom.value = from.texture;
        uStep.value.set(1 / across.width, 0);
        this.pass(material, across);
        uFrom.value = across.texture;
        uStep.value.set(0, 1 / across.height);
        this.pass(material, down);
        from = down;
      }
      this.pass(this.mix, this.mixed);
    }
    this.show.uniforms.uGlowOn.value = this.glow ? 1 : 0;
    this.pass(this.show, null);
  }

  dispose() {
    for (const t of [this.scene, this.bright, this.mixed]) t.dispose();
    for (const s of this.steps) {
      s.across.dispose();
      s.down.dispose();
      s.material.dispose();
    }
    for (const m of [this.pick, this.mix, this.show]) m.dispose();
    this.quad.dispose();
  }
}
