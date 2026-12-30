"use client";

import { useEffect, useState } from "react";

/** The time, ticking. Null while rendering on the server, so both sides agree. */
export function useNow(every = 1000): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(id);
  }, [every]);
  return now;
}
