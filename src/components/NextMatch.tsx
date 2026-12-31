"use client";

import { grounds } from "@/data/league";
import type { Fixture } from "@/lib/schedule";
import { longDay, span } from "@/lib/format";
import { nextMatch, stateOf } from "@/lib/state";
import { useNow } from "@/lib/useNow";
import { Crest } from "./Crest";
import { Dots } from "./Dots";

const two = (n: number) => String(n).padStart(2, "0");

export function Countdown({ to, now }: { to: string; now: number | null }) {
  const left = now === null ? null : Math.max(0, Date.parse(to) - now) / 1000;
  const parts: [string, string][] =
    left === null
      ? [["--", "days"], ["--", "hours"], ["--", "minutes"], ["--", "seconds"]]
      : [
          [two(Math.floor(left / 86400)), "days"],
          [two(Math.floor(left / 3600) % 24), "hours"],
          [two(Math.floor(left / 60) % 60), "minutes"],
          [two(Math.floor(left) % 60), "seconds"],
        ];
  return (
    <div className="count" role="timer" aria-label={left === null ? undefined : `${parts[0][0]} days, ${parts[1][0]} hours and ${parts[2][0]} minutes to go`}>
      {parts.map(([n, unit]) => (
        <span key={unit} aria-hidden="true">
          <Dots text={n} />
          {unit}
        </span>
      ))}
    </div>
  );
}

const stageName = (f: Fixture) => (f.stage === "final" ? "The final" : f.stage === "semi" ? "Semi-final" : `Match ${f.no}, group ${f.group}`);

export function NextMatch() {
  const now = useNow();
  const f = nextMatch(now);
  if (!f) return null;
  const live = stateOf(f, now) === "live";
  return (
    <div className="next">
      <div className="next-side">
        <Crest team={f.home} />
        <b>{f.home?.name ?? f.homeLabel}</b>
      </div>
      <div className="next-mid">
        <p>{live ? "In play now" : stageName(f)}</p>
        <Countdown to={f.start} now={now} />
        <p>
          <time dateTime={f.start}>{longDay(f.start)}, {span(f.start, f.end)}</time>
          <br />
          <a href={grounds[f.ground].mapsUrl} target="_blank" rel="noreferrer" className="under">{grounds[f.ground].name}</a>
        </p>
      </div>
      <div className="next-side">
        <Crest team={f.away} />
        <b>{f.away?.name ?? f.awayLabel}</b>
      </div>
    </div>
  );
}
