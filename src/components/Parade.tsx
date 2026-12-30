"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { about, type Team } from "@/data/teams";
import { Crest } from "./Crest";
import { Icon } from "./Icon";

export interface ParadeItem {
  team: Team;
  /** The one line that matters now: their next match. */
  next: string;
}

/** Twelve teams, one at a time, as the camera turns to face each tower. */
export function Parade({ items }: { items: ParadeItem[] }) {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const read = () => {
      const el = root.current;
      if (!el) return;
      const box = el.getBoundingClientRect();
      const span = box.height - innerHeight;
      const at = Math.round(Math.min(1, Math.max(0, -box.top / span)) * (items.length - 1));
      setActive(at);
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    return () => window.removeEventListener("scroll", read);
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
            <article key={team.slug} data-active={i === active || undefined} style={{ "--team": team.color, "--team-ink": team.ink } as React.CSSProperties}>
              <Crest team={team} />
              <h3>
                {/* A number stays on the line of the word before it. */}
                {team.name.split(/ (?!\d)/).map((word, k) => (
                  <span className="w" key={k}><span style={{ "--i": k } as React.CSSProperties}>{word}</span></span>
                ))}
              </h3>
              <p>Group {team.group}. {about(team) && `${about(team)}. `}{next}</p>
              <Link href={`/teams/${team.slug}`} className="btn btn-team" tabIndex={i === active ? undefined : -1}>
                Team page <Icon name="arrow" />
              </Link>
            </article>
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
