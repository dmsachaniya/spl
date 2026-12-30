"use client";

import { useEffect, useState } from "react";
import { director } from "@/stage/director";

/** Hits the ball that is lying by the stumps. */
export function SixButton() {
  const [ready, setReady] = useState(false);
  const [count, setCount] = useState(0);
  useEffect(() => {
    setReady(director.ready);
    setCount(director.sixes);
    const a = director.on("ready", () => setReady(true));
    const b = director.on("six", setCount);
    return () => {
      a();
      b();
    };
  }, []);
  return (
    <button type="button" className="six" data-ready={ready || undefined} disabled={!ready} onClick={() => director.hitSix()}>
      <svg viewBox="0 0 60 60" aria-hidden="true">
        <circle cx="30" cy="30" r="29" />
        <path d="M14 7c9 14 9 32 0 46M46 7c-9 14-9 32 0 46" />
      </svg>
      <span>Hit a six</span>
      <b aria-live="polite">{count ? `${count} ${count === 1 ? "six" : "sixes"}` : ""}</b>
    </button>
  );
}
