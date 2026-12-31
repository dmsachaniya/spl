"use client";

import { useEffect, useRef, useState } from "react";
import { dayMonth, longDay, weekday } from "@/lib/format";
import { fixtures } from "@/lib/season";
import { nextMatch } from "@/lib/state";
import { useNow } from "@/lib/useNow";
import { MatchRow } from "./MatchRow";

const days = [...new Set(fixtures.map((f) => f.day))].map((n) => fixtures.filter((f) => f.day === n));

/** One tab a match day, opening on the next one. */
export function MatchDays() {
  const now = useNow(30_000);
  const [picked, setPicked] = useState<number | null>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const current = picked ?? (nextMatch(now)?.day ?? days.length) - 1;
  const list = days[current];

  useEffect(() => {
    // Keeps the open day in sight on a phone, without moving the page.
    const box = tabs.current;
    const tab = box?.children[current] as HTMLElement | undefined;
    if (box && tab) box.scrollTo({ left: tab.offsetLeft - box.clientWidth / 2 + tab.offsetWidth / 2, behavior: "smooth" });
  }, [current]);

  const key = (e: React.KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const to = (current + step + days.length) % days.length;
    setPicked(to);
    (tabs.current?.children[to] as HTMLElement).focus({ preventScroll: true });
  };

  return (
    <div className="days">
      <div className="days-tabs" role="tablist" aria-label="Match days" ref={tabs} onKeyDown={key}>
        {days.map((n, i) => (
          <button key={i} type="button" role="tab" id={`day-${i}`} aria-controls="match-day" aria-selected={i === current} tabIndex={i === current ? 0 : -1} onClick={() => setPicked(i)}>
            <small>{n[0].stage === "final" ? "Final" : n[0].stage === "semi" ? "Semis" : weekday(n[0].start)}</small>
            <b>{dayMonth(n[0].start).split(" ")[0]}</b>
            <small>{dayMonth(n[0].start).split(" ")[1]}</small>
          </button>
        ))}
      </div>
      <div role="tabpanel" id="match-day" aria-labelledby={`day-${current}`}>
        <p className="days-date">{longDay(list[0].start)}</p>
        <ul className="rows" key={current}>
          {list.map((f) => <MatchRow key={f.no} f={f} now={now} />)}
        </ul>
      </div>
    </div>
  );
}
