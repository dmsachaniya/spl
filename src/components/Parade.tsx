"use client";

import Link from "next/link";
import { memo, useEffect, useRef, useState } from "react";
import { about, type Team } from "@/data/teams";
import { Crest } from "./Crest";
import { Icon } from "./Icon";

export interface ParadeItem {
  team: Team;
  /** The one line that matters now: their next match. */
  next: string;
}

/** On its own so that a change of team redraws the two it concerns, not all twelve. */
const Slide = memo(function Slide({ team, next, active }: ParadeItem & { active: boolean }) {
  return (
    <article data-active={active || undefined} style={{ "--team": team.color, "--team-ink": team.ink } as React.CSSProperties}>
      <Crest team={team} />
      <h3>
        {/* A number stays on the line of the word before it. */}
        {team.name.split(/ (?!\d)/).map((word, k) => (
          <span className="w" key={k}><span style={{ "--i": k } as React.CSSProperties}>{word}</span></span>
        ))}
      </h3>
      <p>Group {team.group}. {about(team) && `${about(team)}. `}{next}</p>
      <Link href={`/teams/${team.slug}`} className="btn btn-team" tabIndex={active ? undefined : -1}>
        Team page <Icon name="arrow" />
      </Link>
    </article>
  );
});

/** Twelve teams, one at a time, as the camera turns to face each tower. */
export function Parade({ items }: { items: ParadeItem[] }) {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    let top = 0;
    let span = 1;
    const read = () => setActive(Math.round(Math.min(1, Math.max(0, (window.scrollY - top) / span)) * (items.length - 1)));
    const measure = () => {
      const box = root.current!.getBoundingClientRect();
      top = box.top + window.scrollY;
      span = box.height - innerHeight;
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
  }, [items.length]);

  const go = (i: number) => {
    const el = root.current!;
    const span = el.offsetHeight - innerHeight;
    scrollTo({ top: el.getBoundingClientRect().top + scrollY + (span * i) / (items.length - 1), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return (
    <section className="parade" data-shot="teams" ref={root} aria-label="The twelve teams">
      <div className="parade-pin">
        <div className="parade-text">
          {items.map(({ team, next }, i) => (
            <Slide key={team.slug} team={team} next={next} active={i === active} />
          ))}
        </div>
        <ol className="parade-codes">
          {items.map(({ team }, i) => (
            <li key={team.slug}>
              <button type="button" onClick={() => go(i)} aria-label={team.name} aria-current={i === active || undefined} style={{ "--team": team.color, "--team-ink": team.ink } as React.CSSProperties}>
                {team.code}
              </button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
