"use client";

import { useState } from "react";
import { teams } from "@/data/teams";
import { longDay } from "@/lib/format";
import { fixtures } from "@/lib/season";
import { MatchList } from "./MatchList";

/** Every match, by night, for everyone or for one group or team. */
export function AllMatches() {
  const [pick, setPick] = useState("all");
  const list = fixtures.filter((f) => pick === "all" || f.group === pick || f.home?.code === pick || f.away?.code === pick);
  const nights = [...new Set(list.map((f) => f.night))].map((n) => list.filter((f) => f.night === n));
  return (
    <>
      <div className="picker">
        <div role="group" aria-label="Show">
          {[["all", "All"], ["A", "Group A"], ["B", "Group B"]].map(([v, label]) => (
            <button key={v} type="button" aria-pressed={pick === v} onClick={() => setPick(v)}>{label}</button>
          ))}
        </div>
        <label>
          <span className="sr">One team</span>
          <select value={pick.length === 2 ? pick : ""} onChange={(e) => setPick(e.target.value || "all")}>
            <option value="">One team</option>
            {teams.map((t) => <option key={t.code} value={t.code}>{t.name}</option>)}
          </select>
        </label>
      </div>
      {nights.map((n) => (
        <section key={`${pick}-${n[0].night}`} className="night">
          <h2>{longDay(n[0].start)}</h2>
          <MatchList list={n} />
        </section>
      ))}
    </>
  );
}
