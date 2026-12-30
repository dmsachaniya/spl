import type { Result } from "../lib/table.ts";

/**
 * One entry per finished match, keyed by the match number shown on the site.
 *
 *   1: { first: "home", home: [92, 6, 60], away: [88, 9, 60], best: "Player name" },
 *
 * Each innings is [runs, wickets, balls faced]. `first` is who batted first.
 * Add `winner: "home"` or `"away"` when a tie was settled by a super over.
 * The points table, net run rate, semi-finals and final all follow from this.
 */
export const results: Record<number, Result> = {};
