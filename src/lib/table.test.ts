import assert from "node:assert/strict";
import { test } from "node:test";
import { teams } from "../data/teams.ts";
import { demoResults } from "./demo.ts";
import { nightCount, roundRobin, schedule } from "./schedule.ts";
import { margin, overs, standings, winnerOf, withKnockouts, type Result } from "./table.ts";

const group = (g: "A" | "B") => teams.filter((t) => t.group === g);

test("two groups of six, with a code and slug of their own", () => {
  assert.equal(teams.length, 12);
  assert.equal(group("A").length, 6);
  assert.equal(new Set(teams.map((t) => t.code)).size, 12);
  assert.equal(new Set(teams.map((t) => t.slug)).size, 12);
  assert.ok(teams.every((t) => t.code.length === 2));
});

test("round robin meets every pair once, and no side twice in a round", () => {
  const rounds = roundRobin([1, 2, 3, 4, 5, 6]);
  const pairs = rounds.flat().map((p) => [...p].sort().join("-"));
  assert.equal(new Set(pairs).size, 15);
  assert.equal(pairs.length, 15);
  for (const r of rounds) assert.equal(new Set(r.flat()).size, 6);
});

test("33 matches over 12 nights, and nobody plays two nights running", () => {
  assert.equal(schedule.length, 33);
  assert.equal(nightCount, 12);
  assert.deepEqual(schedule.map((f) => f.no), schedule.map((_, i) => i + 1));
  for (const t of teams) {
    const nights = schedule.filter((f) => f.home === t || f.away === t).map((f) => f.night);
    assert.equal(nights.length, 5);
    for (let i = 1; i < nights.length; i++) assert.ok(nights[i] - nights[i - 1] >= 2);
  }
});

test("the first match starts at 7.30 in the evening in India", () => {
  assert.equal(schedule[0].start, "2027-01-22T14:00:00.000Z");
});

const r = (over: Partial<Result>): Result => ({ first: "home", home: [90, 5, 60], away: [80, 7, 60], ...over });

test("winner and margin", () => {
  assert.equal(margin(r({})), "Won by 10 runs");
  assert.equal(margin(r({ away: [91, 6, 55] })), "Won by 4 wickets");
  assert.equal(margin(r({ away: [89, 6, 60] })), "Won by 1 run");
  assert.equal(margin(r({ away: [90, 6, 60] })), "Tied");
  assert.equal(margin(r({ away: [90, 6, 60], winner: "away" })), "Won the super over");
  assert.equal(winnerOf(r({ away: [90, 6, 60] })), null);
  assert.equal(overs(57), "9.3");
  assert.equal(overs(60), "10");
});

test("net run rate counts a side that is all out as facing its full overs", () => {
  const [a, b] = group("A");
  const f = { ...schedule[0], home: a, away: b };
  const rows = standings([a, b], [f], { [f.no]: r({ home: [100, 4, 60], away: [50, 10, 30] }) }, 10);
  assert.equal(rows[0].team, a);
  assert.equal(rows[0].points, 2);
  assert.equal(rows[0].nrr.toFixed(2), "5.00");
  assert.equal(rows[1].nrr.toFixed(2), "-5.00");
});

test("a tie gives a point each", () => {
  const [a, b] = group("A");
  const f = { ...schedule[0], home: a, away: b };
  const rows = standings([a, b], [f], { [f.no]: r({ away: [90, 6, 60] }) }, 10);
  assert.deepEqual(rows.map((x) => x.points), [1, 1]);
});

test("the semi-finals and final fill in only once they are decided", () => {
  const fill = (upTo: number) => {
    const res = demoResults(schedule, upTo);
    const [ta, tb] = [standings(group("A"), schedule, res, 10), standings(group("B"), schedule, res, 10)];
    return { ta, tb, res, all: withKnockouts(schedule, res, ta, tb) };
  };
  assert.equal(fill(29).all[30].away, null);
  const done = fill(30);
  assert.equal(done.all[30].home, done.ta[0].team);
  assert.equal(done.all[30].away, done.tb[1].team);
  assert.equal(done.all[31].home, done.tb[0].team);
  assert.equal(done.all[32].home, null);
  const played = fill(32);
  const w = winnerOf(played.res[31])!;
  assert.equal(played.all[32].home, played.all[30][w]);
});
