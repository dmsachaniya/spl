"use client";

import type { Fixture } from "@/lib/schedule";
import { grounds } from "@/data/league";
import { span } from "@/lib/format";
import { results } from "@/lib/season";
import { stateOf } from "@/lib/state";
import { margin, overs, winnerOf, type Innings } from "@/lib/table";
import type { Team } from "@/data/teams";
import { Crest } from "./Crest";

const Score = ({ s }: { s: Innings }) => (
  <span className="score">
    {s[0]}<i>/{s[1]}</i> <small>{overs(s[2])} ov</small>
  </span>
);

export function MatchRow({ f, now, day }: { f: Fixture; now: number | null; day?: string }) {
  const r = results[f.no];
  const won = r && winnerOf(r);
  const live = stateOf(f, now) === "live";
  const side = (s: "home" | "away", team: Team | null, label?: string) => (
    <div className={`row-side ${s}`} data-lost={(won && won !== s) || undefined}>
      <Crest team={team} />
      <span>{team?.name ?? label}</span>
      {r && <Score s={r[s]} />}
    </div>
  );
  return (
    <li className="row" style={{ "--home": f.home?.color ?? "#ffffff", "--away": f.away?.color ?? "#ffffff" } as React.CSSProperties}>
      <div className="row-when">
        <b>{r ? (won ? margin(r) : "Tied") : live ? "In play" : span(f.start, f.end)}</b>
        <small>{day ?? (f.stage === "final" ? "Final" : f.stage === "semi" ? "Semi-final" : `Match ${f.no}`)}</small>
        <small>{grounds[f.ground].name}</small>
      </div>
      {side("home", f.home, f.homeLabel)}
      <span className="row-v">v</span>
      {side("away", f.away, f.awayLabel)}
    </li>
  );
}
