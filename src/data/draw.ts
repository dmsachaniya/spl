export type Seat = `${"A" | "B"}${1 | 2 | 3 | 4 | 5 | 6}`;

/**
 * Who plays whom. A line is a weekend, and its five matches are in the order
 * of `slots` in league.ts. "A1" is the first team of group A in teams.ts, so a
 * new name or a swap of groups there needs nothing changed here.
 *
 * It is drawn so that every team
 *   - meets the other five of its group once,
 *   - plays no more than once a weekend, and has one weekend off,
 *   - plays exactly once in each of the five slots, so the 7 am start and the
 *     two grounds are shared out evenly.
 * `npm test` checks all of that after a change.
 */
export const draw: `${Seat} ${Seat}`[][] = [
  // Sat 7 am, Sun 9 am, Sun 12 noon, Sun 12 noon, Sun 2:30 pm
  ["A1 A3", "B1 B4", "A5 A6", "B3 B2", "A4 A2"],
  ["A6 A4", "B6 B2", "B4 B5", "A2 A3", "B1 B3"],
  ["A2 A5", "A1 A4", "B6 B3", "B5 B1", "A6 A3"],
  ["B3 B4", "A5 A3", "B2 B1", "A1 A6", "B5 B6"],
  ["B2 B5", "A6 A2", "A4 A3", "B4 B6", "A1 A5"],
  ["B6 B1", "B5 B3", "A2 A1", "A4 A5", "B4 B2"],
];
