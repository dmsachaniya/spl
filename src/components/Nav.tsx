"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { league } from "@/data/league";
import { Icon } from "./Icon";

const LINKS = [
  ["/teams", "Teams"],
  ["/fixtures", "Fixtures"],
  ["/sponsors", "Sponsors"],
] as const;

export function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [tone, setTone] = useState("stage");
  const bar = useRef<HTMLElement>(null);

  useEffect(() => setOpen(false), [path]);

  // The bar takes its ink from whichever section is behind it.
  useEffect(() => {
    // Where the sections are is only measured when the page changes size, never while it scrolls.
    let sections: { top: number; bottom: number; tone: string; back: string }[] = [];
    let was = "";
    const read = () => {
      const y = window.scrollY + 36;
      const on = sections.findLast((s) => s.top <= y && s.bottom > y);
      const back = on?.back ?? "rgb(3 6 32 / 0.72)";
      setTone(on?.tone ?? "stage");
      if (back === was) return;
      was = back;
      // Content scrolling under the bar fades into the section's own colour.
      bar.current?.style.setProperty("--back", back);
    };
    const measure = () => {
      sections = [...document.querySelectorAll<HTMLElement>("[data-tone]")].map((el) => {
        const box = el.getBoundingClientRect();
        return { top: box.top + window.scrollY, bottom: box.bottom + window.scrollY, tone: el.dataset.tone!, back: getComputedStyle(el).backgroundColor };
      });
      read();
    };
    measure();
    const seen = new ResizeObserver(measure);
    seen.observe(document.body);
    window.addEventListener("scroll", read, { passive: true });
    return () => {
      seen.disconnect();
      window.removeEventListener("scroll", read);
    };
  }, [path]);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.documentElement.classList.add("locked");
    window.addEventListener("keydown", key);
    return () => {
      document.documentElement.classList.remove("locked");
      window.removeEventListener("keydown", key);
    };
  }, [open]);

  return (
    <header ref={bar} className="nav" data-tone-now={open ? "light" : tone}>
      <Link href="/" className="mark" aria-label={`${league.name}, home`}>
        <svg viewBox="0 0 34 40" aria-hidden="true">
          <path d="M1 7V1h7v3h5V1h8v3h5V1h7v24c0 7-6 11-16 14C7 36 1 32 1 25z" />
          <g>
            {[0, 1, 2].flatMap((y) => [0, 1, 2, 3].map((x) => <rect key={`${x}${y}`} x={7 + x * 5.4} y={9 + y * 7} width="3.8" height="5" data-on={(x * 7 + y * 5) % 4 !== 1 || undefined} />))}
          </g>
        </svg>
        <span>
          {league.short} <b>{league.area}</b>
        </span>
      </Link>
      {league.draft && (
        <a className="draft" href="#draft">Sample details</a>
      )}
      <nav id="menu" data-open={open || undefined} aria-label="Main">
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} aria-current={path.startsWith(href) ? "page" : undefined}>
            {label}
          </Link>
        ))}
      </nav>
      <button type="button" className="burger" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
        <Icon name={open ? "close" : "menu"} />
        <span className="sr">{open ? "Close menu" : "Open menu"}</span>
      </button>
    </header>
  );
}
