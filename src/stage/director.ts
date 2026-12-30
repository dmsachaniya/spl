import type { WallShow } from "./wall.ts";

/**
 * Says what the 3D ground should be showing for the current scroll position.
 * It knows nothing about Three.js, so pages can talk to it before (or without)
 * the scene being loaded.
 *
 * A page marks elements with data-shot="name": the camera has arrived at that
 * shot when the element's top reaches the top of the window, and travels
 * between shots as the page scrolls from one to the next. data-shot="teams"
 * holds twelve shots, one per tower, spread over the element's own height.
 * data-solid marks a section that hides the scene, so it can stop drawing.
 */
export type ShotName = "hero" | "aerial" | "boards" | "finale" | `team-${number}`;

export interface Frame {
  from: ShotName;
  to: ShotName;
  /** How far between them, 0 to 1. */
  t: number;
}

interface Placed {
  name: ShotName;
  at: number;
}

const listeners = {
  six: new Set<(count: number) => void>(),
  hit: new Set<() => void>(),
  ready: new Set<() => void>(),
};

let shots: Placed[] = [];
let solids: [top: number, bottom: number][] = [];

export const director = {
  /** The brand being tried on the boards. Blank shows the confirmed sponsors. */
  brand: "",
  brandChanged: 0,
  ready: false,
  sixes: 0,
  /** Overrides what the towers spell, whatever the shot says. */
  wall: null as WallShow | null,

  measure() {
    const y = window.scrollY;
    const vh = window.innerHeight;
    shots = [];
    document.querySelectorAll<HTMLElement>("[data-shot]").forEach((el) => {
      const box = el.getBoundingClientRect();
      const top = box.top + y;
      if (el.dataset.shot === "teams") {
        const span = box.height - vh;
        for (let i = 0; i < 12; i++) shots.push({ name: `team-${i}`, at: top + (span * i) / 11 });
      } else {
        shots.push({ name: el.dataset.shot as ShotName, at: top });
      }
    });
    shots.sort((a, b) => a.at - b.at);
    solids = [...document.querySelectorAll<HTMLElement>("[data-solid]")].map((el) => {
      const box = el.getBoundingClientRect();
      return [box.top + y, box.bottom + y];
    });
  },

  hasShots: () => shots.length > 0,

  /** Null when nothing of the scene can be seen. */
  frame(y: number, vh: number): Frame | null {
    if (!shots.length) return null;
    for (const [top, bottom] of solids) if (top <= y && bottom >= y + vh) return null;
    let i = 0;
    while (i < shots.length - 1 && shots[i + 1].at <= y) i++;
    const a = shots[i];
    const b = shots[Math.min(i + 1, shots.length - 1)];
    const t = b.at > a.at ? (y - a.at) / (b.at - a.at) : 0;
    return { from: a.name, to: b.name, t: Math.min(1, Math.max(0, t)) };
  },

  setBrand(name: string) {
    director.brand = name;
    director.brandChanged++;
  },

  hitSix() {
    listeners.hit.forEach((f) => f());
  },
  sixLanded() {
    director.sixes++;
    listeners.six.forEach((f) => f(director.sixes));
  },
  markReady() {
    director.ready = true;
    listeners.ready.forEach((f) => f());
  },
  on(event: keyof typeof listeners, fn: (count: number) => void) {
    const set = listeners[event] as Set<(count: number) => void>;
    set.add(fn);
    return () => void set.delete(fn);
  },
};
