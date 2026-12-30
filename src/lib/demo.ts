import type { Fixture } from "./schedule.ts";
import type { Results } from "./table.ts";

/**
 * Made-up scores for `npm run demo`, to see the site as it looks mid-tournament.
 * They never reach a normal build.
 */
export function demoResults(fixtures: Fixture[], upTo: number): Results {
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const out: Results = {};
  for (const f of fixtures.slice(0, upTo)) {
    const a = 62 + Math.floor(rnd() * 58);
    const chased = rnd() > 0.5;
    const b = chased ? a + 1 + Math.floor(rnd() * 4) : a - 1 - Math.floor(rnd() * 28);
    out[f.no] = {
      first: "home",
      home: [a, 3 + Math.floor(rnd() * 6), 60],
      away: [b, 2 + Math.floor(rnd() * 7), chased ? 44 + Math.floor(rnd() * 15) : 60],
    };
  }
  return out;
}
