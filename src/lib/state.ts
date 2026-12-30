import { league } from "../data/league.ts";
import type { Fixture } from "./schedule.ts";
import { fixtures, results } from "./season.ts";

export type State = "done" | "live" | "soon";

export function stateOf(f: Fixture, now: number | null): State {
  if (results[f.no]) return "done";
  if (now === null) return "soon";
  const start = Date.parse(f.start);
  return now >= start && now < start + league.matchMinutes * 60_000 ? "live" : "soon";
}

/** The match being played, or else the next one without a result. */
export function nextMatch(now: number | null): Fixture | null {
  const open = fixtures.filter((f) => !results[f.no]);
  if (now === null) return open[0] ?? null;
  return open.find((f) => Date.parse(f.start) + league.matchMinutes * 60_000 > now) ?? null;
}
