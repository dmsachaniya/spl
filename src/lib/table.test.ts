import assert from "node:assert/strict";
import { test } from "node:test";
import { teams } from "../data/teams.ts";
import { demoResults } from "./demo.ts";
import { league } from "../data/league.ts";
import { span } from "./format.ts";
import { dayCount, schedule, weekendCount } from "./schedule.ts";
import { margin, overs, standings, winnerOf, withKnockouts, type Result } from "./table.ts";

const group = (g: "A" | "B") => teams.filter((t) => t.group === g);

test("two groups of six, with a code and slug of their own", () => {
  assert.equal(teams.length, 12);
  assert.equal(group("A").length, 6);
  assert.equal(new Set(teams.map((t) => t.code)).size, 12);
  assert.equal(new Set(teams.map((t) => t.slug)).size, 12);
  assert.ok(teams.every((t) => t.code.length === 2));
});

const league30 = schedule.filter((f) => f.stage === "league");
const of = (t: (typeof teams)[number]) => league30.filter((f) => f.home === t || f.away === t);
const india = (iso: string) => new Date(Date.parse(iso) + 5.5 * 3_600_000).toISOString().slice(0, 16);

test("33 matches in order, over 14 days of 8 weekends, from Saturday 23 January", () => {
  assert.equal(schedule.length, 33);
  assert.equal(dayCount, 14);
  assert.equal(weekendCount, 8);
  assert.deepEqual(schedule.map((f) => f.no), schedule.map((_, i) => i + 1));
  for (let i = 1; i < 33; i++) assert.ok(schedule[i].start >= schedule[i - 1].start);
  assert.equal(india(schedule[0].start), "2027-01-23T07:00");
});

test("every weekend is one match on Saturday and four on Sunday, at the times and grounds agreed", () => {
  for (let w = 0; w < 6; w++) {
    const five = league30.slice(w * 5, w * 5 + 5);
    assert.deepEqual(five.map((f) => new Date(`${india(f.start)}Z`).getUTCDay()), [6, 0, 0, 0, 0]);
    assert.deepEqual(five.map((f) => `${span(f.start, f.end)} ${f.ground}`), [
      "7 to 10 am pramukh",
      "9 am to 12 noon shreeHari",
      "12 noon to 2:30 pm pramukh",
      "12 noon to 3 pm shreeHari",
      "2:30 to 5 pm pramukh",
    ]);
  }
});

test("no ground has two matches at once", () => {
  for (const a of schedule) for (const b of schedule) if (a.no < b.no && a.ground === b.ground) assert.ok(a.end <= b.start || b.end <= a.start, `${a.no} and ${b.no}`);
});

test("everyone meets their own group once, plays once a weekend at most, and gets each slot once", () => {
  const pairs = league30.map((f) => [f.home!.code, f.away!.code].sort().join("-"));
  assert.equal(new Set(pairs).size, 30);
  for (const f of league30) assert.equal(f.home!.group, f.away!.group);
  for (const t of teams) {
    const mine = of(t).map((f) => f.no - 1);
    assert.equal(mine.length, 5);
    assert.equal(new Set(mine.map((n) => Math.floor(n / 5))).size, 5);
    assert.equal(new Set(mine.map((n) => n % 5)).size, league.slots.length);
  }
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
