"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { sponsors } from "@/data/sponsors";
import { teams } from "@/data/teams";
import { director } from "./director";

/**
 * The 3D ground, fixed behind every page. It lives in the layout, so moving
 * between pages does not build it again; a page with no data-shot leaves it off.
 */
export function Stage() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const path = usePathname();
  const [state, setState] = useState<"waiting" | "on" | "off">("waiting");
  const [wanted, setWanted] = useState(false);
  const [built, setBuilt] = useState(false);

  useEffect(() => {
    const measure = () => {
      director.measure();
      setWanted(director.hasShots());
      if (director.hasShots()) setBuilt(true);
    };
    measure();
    const seen = new ResizeObserver(measure);
    seen.observe(document.body);
    return () => seen.disconnect();
  }, [path]);

  useEffect(() => {
    if (!built || !canvas.current) return;
    const el = canvas.current;
    let stop: (() => void) | undefined;
    let gone = false;
    const ready = director.on("ready", () => setState("on"));
    (async () => {
      try {
        const [{ createStage }, tiles] = await Promise.all([
          import("./scene"),
          import("./textures").then((m) => m.makeTiles()),
          document.fonts.ready,
        ]);
        if (gone) return;
        const styles = getComputedStyle(document.documentElement);
        stop = createStage({
          canvas: el,
          tiles,
          teams,
          sponsors: sponsors.map((s) => s.name),
          font: `${styles.getPropertyValue("--font-latin")}, ${styles.getPropertyValue("--font-gujarati")}, sans-serif`,
          still: matchMedia("(prefers-reduced-motion: reduce)").matches,
        });
      } catch (error) {
        // No WebGL: the picture behind the canvas stays.
        console.warn("The 3D ground could not start.", error);
        setState("off");
      }
    })();
    return () => {
      gone = true;
      ready();
      stop?.();
    };
    // Built the first time a page wants it, then kept.
  }, [built]);

  return (
    <div className="stage" data-state={state} data-wanted={wanted || undefined} aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  );
}
