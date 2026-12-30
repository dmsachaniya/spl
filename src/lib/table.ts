import type { Team } from "../data/teams.ts";
import type { Fixture } from "./schedule.ts";

/** Runs, wickets lost, balls faced. */
export type Innings = [runs: number, wickets: number, balls: number];

export interface Result {
  first: "home" | "away";
  home: Innings;
  away: Innings;
  /** Only for a tie that a super over settled. */
  winner?: "home" | "away";
  /** Player of the match. */
  best?: string;
}

export interface Row {
  team: Team;
  played: number;
  won: number;
  lost: number;
  tied: number;
  points: number;
  /** Net run rate, in runs an over. */
  nrr: number;
}

export type Results = Record<number, Result>;

export function winnerOf(r: Result): "home" | "away" | null {
  if (r.home[0] !== r.away[0]) return r.home[0] > r.away[0] ? "home" : "away";
  return r.winner ?? null;
}

/** "Won by 12 runs", "Won by 4 wickets", "Tied". */
export function margin(r: Result): string {
  const w = winnerOf(r);
  if (!w) return "Tied";
  if (r.home[0] === r.away[0]) return "Won the super over";
  if (w === r.first) {
    const by = Math.abs(r.home[0] - r.away[0]);
    return `Won by ${by} ${by === 1 ? "run" : "runs"}`;
  }
  const left = 10 - r[w][1];
  return `Won by ${left} ${left === 1 ? "wicket" : "wickets"}`;
}

/** Legal balls as overs: 57 → "9.3". */
export const overs = (balls: number) => (balls % 6 ? `${Math.floor(balls / 6)}.${balls % 6}` : `${balls / 6}`);

/** Group standings: points, then net run rate, then name. */
export function standings(teams: Team[], fixtures: Fixture[], results: Results, oversPerInnings: number): Row[] {
  const quota = oversPerInnings * 6;
  // A side that is all out is counted as having used its full overs.
  const faced = ([, wickets, balls]: Innings) => (wickets >= 10 ? quota : balls);
  const sums = new Map(teams.map((t) => [t.code, { rf: 0, bf: 0, ra: 0, ba: 0 }]));
  const rows = new Map<string, Row>(
    teams.map((team) => [team.code, { team, played: 0, won: 0, lost: 0, tied: 0, points: 0, nrr: 0 }]),
  );

  for (const f of fixtures) {
    const r = results[f.no];
    if (f.stage !== "league" || !r || !f.home || !f.away) continue;
    const w = winnerOf(r);
    for (const side of ["home", "away"] as const) {
      const other = side === "home" ? "away" : "home";
      const code = f[side]!.code;
      const row = rows.get(code);
      const s = sums.get(code);
      if (!row || !s) continue;
      row.played++;
      if (w === null) {
        row.tied++;
        row.points += 1;
      } else if (w === side) {
        row.won++;
        row.points += 2;
      } else row.lost++;
      s.rf += r[side][0];
      s.bf += faced(r[side]);
      s.ra += r[other][0];
      s.ba += faced(r[other]);
    }
  }

  for (const [code, s] of sums) {
    if (s.bf && s.ba) rows.get(code)!.nrr = (s.rf / s.bf - s.ra / s.ba) * 6;
  }
  return [...rows.values()].sort((a, b) => b.points - a.points || b.nrr - a.nrr || a.team.name.localeCompare(b.team.name, "en", { numeric: true }));
}

/** Puts the real sides into the semi-finals and final as soon as they are known. */
export function withKnockouts(fixtures: Fixture[], results: Results, a: Row[], b: Row[]): Fixture[] {
  const groupDone = (g: "A" | "B") => fixtures.filter((f) => f.group === g).every((f) => results[f.no]);
  const [doneA, doneB] = [groupDone("A"), groupDone("B")];
  const semis = fixtures.filter((f) => f.stage === "semi");
  const filled = new Map<number, Fixture>();
  if (semis[0]) filled.set(semis[0].no, { ...semis[0], home: doneA ? a[0].team : null, away: doneB ? b[1].team : null });
  if (semis[1]) filled.set(semis[1].no, { ...semis[1], home: doneB ? b[0].team : null, away: doneA ? a[1].team : null });
  const through = (no: number) => {
    const f = filled.get(no);
    const r = results[no];
    const w = r && winnerOf(r);
    return f && w ? f[w] : null;
  };
  return fixtures.map((f) => {
    if (f.stage === "semi") return filled.get(f.no) ?? f;
    if (f.stage === "final") return { ...f, home: through(semis[0].no), away: through(semis[1].no) };
    return f;
  });
}
