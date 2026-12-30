import { league } from "../data/league.ts";
import { results as real } from "../data/results.ts";
import { teams } from "../data/teams.ts";
import { demoResults } from "./demo.ts";
import { schedule } from "./schedule.ts";
import { standings, withKnockouts } from "./table.ts";

export const demo = process.env.NEXT_PUBLIC_DEMO === "1";
export const results = demo ? demoResults(schedule, 17) : real;

const group = (g: "A" | "B") =>
  standings(teams.filter((t) => t.group === g), schedule, results, league.oversPerInnings);

export const tables = { A: group("A"), B: group("B") };
export const fixtures = withKnockouts(schedule, results, tables.A, tables.B);
export const started = Object.keys(results).length > 0;
export const fixturesOf = (code: string) => fixtures.filter((f) => f.home?.code === code || f.away?.code === code);
