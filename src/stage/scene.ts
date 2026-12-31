import * as THREE from "three";
import { director, type ShotName } from "./director.ts";
import { drawable } from "./glyphs.ts";
import { makeBoards, makeGround } from "./ground.ts";
import { power as lamps } from "./lit.ts";
import { Picture } from "./picture.ts";
import { glowTexture, makeBall, makeKites, makeMasts, makeWicket, STUMPS_Z } from "./props.ts";
import { angleOf, LIT, RING, shotFor, type Shot } from "./shots.ts";
import { makeShadows } from "./shadows.ts";
import { makeFireworks, makeSky } from "./sky.ts";
import { makeStand } from "./stand.ts";
import type { Tiles } from "./textures.ts";
import { makeTowers } from "./towers.ts";
import { Wall, type WallShow } from "./wall.ts";

export interface StageOptions {
  canvas: HTMLCanvasElement;
  tiles: Tiles;
  teams: { code: string; color: string }[];
  /** Names on the boundary boards when nobody is trying their own. */
  sponsors: string[];
  /** The CSS font family the boards are lettered in. */
  font: string;
  /** Reduced motion: no intro, no travel, nothing that moves by itself. */
  still: boolean;
}

const smooth = (x: number) => x * x * (3 - 2 * x);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const TRAIL = 44;
const FLIGHT = 1.85;
/** The most pixels drawn in a frame: a full laptop screen, so only larger windows are held back. */
const PIXELS = 4_500_000;

export function createStage({ canvas, tiles, teams, sponsors, font, still }: StageOptions) {
  const colors = teams.map((t) => t.color);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 900);
  scene.add(new THREE.HemisphereLight("#a9c4ff", "#2a5a34", 1.1));
  const key = new THREE.DirectionalLight("#ffffff", 2.6);
  key.position.set(-8, 14, 26);
  const rim = new THREE.DirectionalLight("#ffc27a", 2.2);
  rim.position.set(14, 9, -12);
  scene.add(key, rim);

  const wall = new Wall(teams);
  const towers = makeTowers(colors, wall.texture);
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const boards = makeBoards(font, small);
  const ground = makeGround(tiles, boards.texture, small);
  const glow = glowTexture();
  const masts = makeMasts(glow);
  const wicket = makeWicket();
  const crowd = makeStand(colors, small ? 0.5 : 0.8);
  const kites = makeKites(colors, towers.heights);
  const fireworks = makeFireworks(colors);
  scene.add(makeSky(), towers.group, ground.group, boards.group, masts.group, wicket.group, crowd.group, kites.group, fireworks.points);

  // ---- the ball
  const ball = makeBall();
  const shadows = makeShadows([...wicket.casts, ball]);
  scene.add(shadows.group);
  const REST = new THREE.Vector3(0.62, 0.045, STUMPS_Z + 0.42);
  const HIT = new THREE.Vector3(0.36, 0.5, STUMPS_Z + 0.1);
  const comet = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glow, color: "#ff6a3c", blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }),
  );
  // The trail is a ribbon: two corners at each point, pushed apart on screen.
  const trailAt = new THREE.BufferAttribute(new Float32Array(TRAIL * 6), 3);
  const trailTo = new THREE.BufferAttribute(new Float32Array(TRAIL * 6), 3);
  const trailGeo = new THREE.BufferGeometry()
    .setAttribute("position", trailAt)
    .setAttribute("aTo", trailTo)
    .setAttribute("aEdge", new THREE.BufferAttribute(Float32Array.from({ length: TRAIL * 4 }, (_, i) => (i % 2 ? Math.floor(i / 4) / (TRAIL - 1) : (i >> 1) % 2 ? 1 : -1)), 2));
  trailGeo.setIndex(Array.from({ length: TRAIL - 1 }, (_, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2]).flat());
  const trail = new THREE.Mesh(
    trailGeo,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uFade: { value: 0 }, uAspect: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute vec3 aTo; attribute vec2 aEdge;
        uniform float uAspect;
        varying vec2 vE;
        void main() {
          vE = aEdge;
          vec4 a = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          vec4 b = projectionMatrix * modelViewMatrix * vec4(aTo, 1.0);
          vec2 d = (b.xy / b.w - a.xy / a.w) * vec2(uAspect, 1.0);
          d = length(d) > 1e-6 ? normalize(d) : vec2(0.0, 1.0);
          float wide = 0.03 * (1.0 - aEdge.y);
          a.xy += vec2(-d.y / uAspect, d.x) * aEdge.x * wide * a.w;
          gl_Position = a;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uFade; varying vec2 vE;
        void main() {
          float a = pow(1.0 - vE.y, 1.6) * (1.0 - vE.x * vE.x);
          gl_FragColor = vec4(mix(vec3(1.0, 0.12, 0.03), vec3(1.0, 0.8, 0.4), a) * a * uFade * 1.3, 1.0);
        }`,
    }),
  );
  trail.frustumCulled = false;
  scene.add(ball, comet, trail);
  let flight: { start: number; to: THREE.Vector3; tower: number; row: number; peak: number; counts: boolean; landed: boolean } | null = null;
  let cheer = 0;
  let swing = -9;

  const along = (f: NonNullable<typeof flight>, u: number, out: THREE.Vector3) => {
    const k = clamp01(u);
    return out.set(
      HIT.x + (f.to.x - HIT.x) * k,
      HIT.y + (f.to.y - HIT.y) * k + f.peak * 4 * k * (1 - k),
      HIT.z + (f.to.z - HIT.z) * k,
    );
  };

  const launch = (counts: boolean) => {
    if (flight && !flight.landed) return;
    const tall = camera.aspect < 0.8;
    const choice = tall ? [0] : [11, 0, 1];
    const tower = choice[Math.floor(Math.random() * choice.length)];
    const row = 5 + Math.floor(Math.random() * 9);
    const a = angleOf(tower);
    const to = new THREE.Vector3(Math.sin(a) * RING, towers.heights[tower] - 1.5 - row * 2, -Math.cos(a) * RING);
    flight = { start: time, to, tower, row, peak: 20, counts, landed: false };
    swing = time;
  };

  // ---- the boards
  const lettering = () => {
    const mine = director.brand.trim();
    const names = mine ? [mine] : sponsors.length ? sponsors : ["Your brand here"];
    const looks = [
      { back: "#ffb31a", ink: "#070b2b" },
      { back: "#ffffff", ink: "#d8200f" },
      { back: "#1636e0", ink: "#ffffff" },
      { back: "#d8200f", ink: "#ffffff" },
    ];
    boards.draw(
      Array.from({ length: 4 }, (_, i) => ({ text: i % 2 && !mine ? "Society Premier League" : names[Math.floor(i / (mine ? 1 : 2)) % names.length], ...looks[i] })),
    );
  };
  lettering();
  /** The full Gujarati face is only fetched once someone types in it. */
  const letteringOnceLoaded = () => {
    lettering();
    if (/[^\u0000-\u024f]/.test(director.brand)) document.fonts.load(`800 20px ${font}`, director.brand).then(() => !gone && lettering(), () => {});
  };
  let gone = false;
  let brandSeen = director.brandChanged;

  // ---- picture
  const picture = new Picture(renderer, small ? 2 : 4);

  let [w, h] = [1, 1];
  const finest = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75);
  /** Lowered a step at a time on machines that cannot keep up. */
  let ease = 1;
  let quality = finest;
  const resize = () => {
    w = window.innerWidth;
    h = canvas.clientHeight || window.innerHeight;
    // A picture has only so many pixels to spend, however large the window.
    quality = Math.max(0.8, Math.min(finest, Math.sqrt(PIXELS / (w * h))) * ease);
    renderer.setPixelRatio(quality);
    renderer.setSize(w, h, false);
    picture.setSize(canvas.width, canvas.height);
    camera.aspect = w / h;
    fireworks.uniforms.uScale.value = (h * quality) / 900;
    trail.material.uniforms.uAspect.value = w / h;
    director.measure();
  };

  // ---- camera
  const now = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 50, sx: 0, sy: 0 };
  const goal = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 50, sx: 0, sy: 0 };
  const v = new THREE.Vector3();
  let settled = false;
  const mouse = { x: 0, y: 0 };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    mouse.x = (e.clientX / w) * 2 - 1;
    mouse.y = (e.clientY / h) * 2 - 1;
    busy = performance.now() + 500;
  };

  const showFor = (a: Shot, b: Shot, t: number): WallShow => {
    if (director.wall) return director.wall;
    if (a.wall.kind === "codes" && b.wall.kind === "codes") {
      return { kind: "codes", active: a.wall.active + (b.wall.active - a.wall.active) * t };
    }
    return t < 0.5 ? a.wall : b.wall;
  };

  let time = 0;
  let last = 0;
  let raf = 0;
  let nextShell = 0;
  let opened = still;
  let seenY = -1;
  /** Until when the picture is moving enough to want every frame the screen can show. */
  let busy = 0;
  let slow = 0;
  let frames = 0;

  const tick = (ms: number) => {
    raf = requestAnimationFrame(tick);
    if (window.scrollY !== seenY || flight) {
      seenY = window.scrollY;
      busy = ms + 500;
    }
    // While nobody is scrolling, a fast screen is given every other frame.
    if (!still && last && ms > busy && ms - last < 9.5) return;
    const frame = director.frame(seenY, h);
    if (!frame) {
      last = 0;
      return;
    }
    const dt = last ? Math.min(0.05, (ms - last) / 1000) : 0.016;
    if (last && ms - last < 200) watchSpeed(ms - last);
    last = ms;
    time += dt;
    const moving = still ? 0 : time;

    // The lights come on one mast at a time.
    const power = (i: number) => {
      if (still) return 1;
      const x = (time - 0.25 - i * 0.3) / 0.42;
      return x <= 0 ? 0 : x < 1 ? (Math.sin(x * 34) > -0.2 ? x * 0.8 : 0.08) : Math.min(1, 0.8 + (x - 1) * 0.3);
    };
    const all = (power(0) + power(1) + power(2) + power(3)) / 4;
    masts.setPower(power);
    towers.uniforms.uPower.value = lamps.value = all;
    boards.material.color.setScalar(0.06 + 0.86 * all);

    const tall = camera.aspect < 0.8;
    const t = still ? Math.round(frame.t) : smooth(clamp01((frame.t - 0.08) / 0.84));
    const a = shotFor(frame.from, tall);
    const b = shotFor(frame.to, tall);
    const mix = (p: number, q: number) => p + (q - p) * t;
    goal.pos.fromArray(a.pos).lerp(v.fromArray(b.pos), t);
    goal.look.fromArray(a.look).lerp(v.fromArray(b.look), t);
    goal.fov = mix(a.fov, b.fov);
    goal.sx = mix(a.shift[0], b.shift[0]);
    goal.sy = mix(a.shift[1], b.shift[1]);

    const onHero = (n: ShotName) => (n === "hero" ? 1 : 0);
    const hero = onHero(frame.from) * (1 - t) + onHero(frame.to) * t;
    if (!still) {
      goal.pos.x += mouse.x * 0.35 * hero;
      goal.look.x += mouse.x * 2.4 * hero;
      goal.look.y -= mouse.y * 1.4 * hero;
      // The opening drifts forward while the lights warm up.
      goal.pos.z += 5 * hero * (1 - smooth(clamp01(time / 3.4)));
    }
    if (flight && !flight.landed) goal.look.y += 3 * hero * Math.sin(clamp01((time - flight.start) / FLIGHT) * Math.PI);

    const k = settled && !still ? 1 - Math.exp(-dt * 7) : 1;
    settled = true;
    now.pos.lerp(goal.pos, k);
    now.look.lerp(goal.look, k);
    now.fov += (goal.fov - now.fov) * k;
    now.sx += (goal.sx - now.sx) * k;
    now.sy += (goal.sy - now.sy) * k;
    camera.position.copy(now.pos);
    camera.lookAt(now.look);
    camera.fov = now.fov;
    camera.setViewOffset(w, h, -now.sx * w, now.sy * h, w, h);

    // What the windows say.
    let show = showFor(a, b, t);
    const brand = director.brand.trim();
    if (show.kind === "ticker" && show.text.startsWith("YOUR BRAND") && brand) {
      show = drawable(brand) ? { ...show, text: `${brand.toUpperCase()}   ` } : { kind: "home" };
    }
    if (!still && time < 1.5) show = { kind: "home" };
    wall.update(show, moving, still ? 1 : dt);

    if (director.brandChanged !== brandSeen) {
      brandSeen = director.brandChanged;
      letteringOnceLoaded();
    }
    boards.texture.offset.x = ground.uniforms.uShift.value = moving * 0.006;

    // The ball.
    if (!opened && time > 3.1 && hero > 0.9) {
      opened = true;
      launch(false);
    }
    if (flight) {
      const u = (time - flight.start) / FLIGHT;
      // It leaves fast and hangs, as a big hit does.
      const e = 1 - Math.pow(1 - clamp01(u), 1.35);
      along(flight, e, ball.position);
      ball.scale.setScalar(0.05 + 0.6 * e);
      ball.rotation.x -= dt * 16;
      ball.visible = comet.visible = u < 1;
      comet.position.copy(ball.position);
      comet.scale.setScalar(0.35 + 6 * e);
      for (let i = 0; i < TRAIL; i++) {
        const uu = clamp01(u - i * 0.0085);
        along(flight, 1 - Math.pow(1 - uu, 1.35), v);
        trailAt.setXYZ(i * 2, v.x, v.y, v.z);
        trailAt.setXYZ(i * 2 + 1, v.x, v.y, v.z);
        along(flight, 1 - Math.pow(1 - clamp01(uu + 0.004), 1.35), v);
        trailTo.setXYZ(i * 2, v.x, v.y, v.z);
        trailTo.setXYZ(i * 2 + 1, v.x, v.y, v.z);
      }
      trailAt.needsUpdate = trailTo.needsUpdate = true;
      trail.material.uniforms.uFade.value = clamp01(1.4 - Math.max(0, u - 1) * 4);
      if (u >= 1 && !flight.landed) {
        flight.landed = true;
        wall.ripple(flight.tower, flight.row, moving, colors[flight.tower]);
        cheer = 1;
        if (!still) {
          for (const dx of [-13, 0, 13]) {
            fireworks.fire(v.set(flight.to.x + dx, 60 + Math.random() * 12, flight.to.z - 6), time + Math.abs(dx) * 0.02);
          }
        }
        if (flight.counts) director.sixLanded();
      }
      if (u > 1.6) flight = null;
    } else {
      ball.visible = true;
      comet.visible = false;
      ball.scale.setScalar(0.05);
      ball.position.copy(REST);
      trail.material.uniforms.uFade.value = 0;
    }
    const s = clamp01((time - swing) / 0.5);
    wicket.bat.rotation.x = -0.13 - Math.sin(s * Math.PI) * 1.15;
    wicket.bat.position.y = 0.01 + Math.sin(s * Math.PI) * 0.22;
    wicket.bail.emissiveIntensity = 1.4 + cheer * 5;
    cheer = Math.max(0, cheer - dt * 0.38);

    crowd.uniforms.uTime.value = moving;
    crowd.uniforms.uCheer.value = Math.max(cheer, mix(a.fireworks, b.fireworks) > 20 ? 0.45 : 0) * (still ? 0 : 1);
    kites.update(moving);
    shadows.update();

    const rate = still ? 0 : mix(a.fireworks, b.fireworks);
    if (rate > 6 && time > nextShell) {
      nextShell = time + 60 / rate * (0.6 + Math.random() * 0.8);
      const an = (Math.random() - 0.5) * 1.5;
      fireworks.fire(v.set(Math.sin(an) * 78, 50 + Math.random() * 24, -Math.cos(an) * 78), time);
    }
    fireworks.uniforms.uTime.value = time;

    picture.render(scene, camera);
    if (!director.ready) director.markReady();
  };

  /** Drops the resolution, a step at a time, on machines that cannot keep up. */
  const watchSpeed = (ms: number) => {
    frames++;
    if (ms > 22) slow++;
    if (frames < 60) return;
    if (slow > 24 && quality > 0.8) {
      ease *= 0.78;
      resize();
      // The glow goes last: it is most of how the place looks.
      picture.glow = ease > 0.5;
    }
    frames = slow = 0;
  };

  const offHit = director.on("hit", () => launch(true));
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", onMove, { passive: true });
  resize();
  picture.prepare(scene, camera).then(() => {
    if (!gone) raf = requestAnimationFrame(tick);
  });

  return () => {
    gone = true;
    cancelAnimationFrame(raf);
    offHit();
    window.removeEventListener("resize", resize);
    window.removeEventListener("pointermove", onMove);
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      mesh.geometry?.dispose();
      const m = mesh.material;
      (Array.isArray(m) ? m : m ? [m] : []).forEach((x) => x.dispose());
    });
    wall.texture.dispose();
    boards.texture.dispose();
    tiles.grass.dispose();
    tiles.clay.dispose();
    glow.dispose();
    picture.dispose();
    renderer.dispose();
    director.ready = false;
  };
}
