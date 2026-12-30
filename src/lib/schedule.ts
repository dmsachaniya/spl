import { league } from "../data/league.ts";
import { teams, type Team } from "../data/teams.ts";

export type Stage = "league" | "semi" | "final";

export interface Fixture {
  no: number;
  stage: Stage;
  group?: "A" | "B";
  /** 1-based count of nights with cricket. */
  night: number;
  /** Start, as an instant. */
  start: string;
  /** Null until the league stage decides who it is. */
  home: Team | null;
  away: Team | null;
  /** What to call a side that is not known yet. */
  homeLabel?: string;
  awayLabel?: string;
}

const DAY = 86_400_000;

const at = (date: string, time: string) => new Date(`${date}T${time}:00+05:30`).toISOString();

const addDays = (date: string, n: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);

/** Every pair once, in rounds where each team plays exactly once. */
export function roundRobin<T>(sides: T[]): [T, T][][] {
  const list: (T | null)[] = sides.length % 2 ? [...sides, null] : [...sides];
  const n = list.length;
  const rounds: [T, T][][] = [];
  for (let r = 0; r < n - 1; r++) {
    const round: [T, T][] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = list[i];
      const b = list[n - 1 - i];
      if (a === null || b === null) continue;
      // The fixed side swaps ends each round, so no one is always named first.
      round.push(i === 0 && r % 2 ? [b, a] : [a, b]);
    }
    rounds.push(round);
    list.splice(1, 0, list.pop()!);
  }
  return rounds;
}

function build(): Fixture[] {
  const rounds = {
    A: roundRobin(teams.filter((t) => t.group === "A")),
    B: roundRobin(teams.filter((t) => t.group === "B")),
  };
  const out: Fixture[] = [];
  let night = 0;
  // Group A one night, group B the next, so every side has a night off between matches.
  for (let r = 0; r < Math.max(rounds.A.length, rounds.B.length); r++) {
    for (const group of ["A", "B"] as const) {
      const round = rounds[group][r];
      if (!round) continue;
      const date = addDays(league.firstNight, night);
      night++;
      round.forEach(([home, away], i) => {
        out.push({ no: out.length + 1, stage: "league", group, night, start: at(date, league.startTimes[i]), home, away });
      });
    }
  }
  const [t1, t2] = league.startTimes;
  out.push(
    { no: out.length + 1, stage: "semi", night: night + 1, start: at(league.semiFinals, t1), home: null, away: null, homeLabel: "First in group A", awayLabel: "Second in group B" },
    { no: out.length + 2, stage: "semi", night: night + 1, start: at(league.semiFinals, t2), home: null, away: null, homeLabel: "First in group B", awayLabel: "Second in group A" },
    { no: out.length + 3, stage: "final", night: night + 2, start: at(league.final, t2), home: null, away: null, homeLabel: "Winner of semi-final 1", awayLabel: "Winner of semi-final 2" },
  );
  return out;
}

export const schedule = build();
export const nightCount = Math.max(...schedule.map((f) => f.night));
