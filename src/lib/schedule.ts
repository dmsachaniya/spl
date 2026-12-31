import { draw, type Seat } from "../data/draw.ts";
import { league, type GroundKey } from "../data/league.ts";
import { teams, type Team } from "../data/teams.ts";

export type Stage = "league" | "semi" | "final";

export interface Fixture {
  no: number;
  stage: Stage;
  group?: "A" | "B";
  /** 1-based count of days with cricket. */
  day: number;
  /** Start and end, as instants. */
  start: string;
  end: string;
  ground: GroundKey;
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

/** "A3" is the third team of group A, in the order of teams.ts. */
const seated = (seat: Seat) => teams.filter((t) => t.group === seat[0])[Number(seat[1]) - 1];

function build(): Fixture[] {
  const out: Omit<Fixture, "no" | "day">[] = [];
  draw.forEach((weekend, w) => {
    weekend.forEach((pair, i) => {
      const [home, away] = pair.split(" ") as [Seat, Seat];
      const slot = league.slots[i];
      const date = addDays(league.firstSaturday, w * 7 + (slot.day === "Sat" ? 0 : 1));
      out.push({ stage: "league", group: home[0] as "A" | "B", start: at(date, slot.from), end: at(date, slot.to), ground: slot.ground, home: seated(home), away: seated(away) });
    });
  });
  const { semiFinals: [one, two], final } = league;
  const knockout = (k: { date: string; from: string; to: string; ground: GroundKey }) => ({ start: at(k.date, k.from), end: at(k.date, k.to), ground: k.ground, home: null, away: null });
  out.push(
    { stage: "semi", ...knockout(one), homeLabel: "First in group A", awayLabel: "Second in group B" },
    { stage: "semi", ...knockout(two), homeLabel: "First in group B", awayLabel: "Second in group A" },
    { stage: "final", ...knockout(final), homeLabel: "Winner of semi-final 1", awayLabel: "Winner of semi-final 2" },
  );
  const days = [...new Set(out.map((f) => f.start.slice(0, 10)))];
  return out.map((f, i) => ({ no: i + 1, day: days.indexOf(f.start.slice(0, 10)) + 1, ...f }));
}

export const schedule = build();
export const dayCount = Math.max(...schedule.map((f) => f.day));
export const weekendCount = new Set(schedule.map((f) => Math.floor((Date.parse(f.start) - Date.parse(schedule[0].start)) / (7 * DAY)))).size;
