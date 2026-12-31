import Link from "next/link";
import { Backers } from "@/components/Backers";
import { BrandTry } from "@/components/BrandTry";
import { Headline } from "@/components/Headline";
import { Icon } from "@/components/Icon";
import { NextMatch } from "@/components/NextMatch";
import { MatchDays } from "@/components/MatchDays";
import { Parade } from "@/components/Parade";
import { Road } from "@/components/Road";
import { Seam } from "@/components/Seam";
import { SixButton } from "@/components/SixButton";
import { grounds, league } from "@/data/league";
import { spots } from "@/data/sponsors";
import { teams } from "@/data/teams";
import { clock, dayMonth, weekday } from "@/lib/format";
import { weekendCount } from "@/lib/schedule";
import { fixtures, fixturesOf, results } from "@/lib/season";

const first = fixtures[0];
const last = fixtures[fixtures.length - 1];

function nextFor(code: string) {
  const f = fixturesOf(code).find((x) => !results[x.no]);
  if (!f) return "All group matches played.";
  const other = f.home?.code === code ? f.away : f.home;
  return `Next: ${other?.name ?? "to be decided"}, ${weekday(f.start)} ${dayMonth(f.start)}, ${clock(f.start)}.`;
}

export default function Home() {
  return (
    <>
      <section className="hero" data-shot="hero">
        <div className="hero-text">
          <h1>
            <span className="w"><span>Society</span></span>{" "}
            <br className="wide" />
            <span className="w"><span>Premier</span></span>{" "}
            <span className="w"><span>League</span></span>
          </h1>
          <div className="hero-side">
            <p>
              Twelve teams from {league.area}, {league.city}. {dayMonth(first.start)} to {dayMonth(last.start)} {new Date(last.start).getFullYear()}.
            </p>
            <div className="btns">
              <Link href="/fixtures" className="btn btn-main">See the fixtures <Icon name="arrow" /></Link>
              <Link href="/sponsors" className="btn btn-line">Sponsor the league</Link>
            </div>
          </div>
        </div>
        <SixButton />
      </section>

      <section className="aerial" data-shot="aerial">
        <div className="aerial-text">
          <Headline>Every balcony is a seat</Headline>
          <dl data-stagger>
            <div><dt>{teams.length}</dt><dd>teams, in two groups of six</dd></div>
            <div><dt>{fixtures.length}</dt><dd>matches, first ball to final</dd></div>
            <div><dt>{weekendCount}</dt><dd>weekends, on two grounds</dd></div>
          </dl>
        </div>
      </section>

      <Parade items={teams.map((team) => ({ team, next: nextFor(team.code) }))} />

      <section className="matches" data-solid data-ball data-tone="light" id="fixtures">
        <Seam />
        <div className="wrap">
          <Headline>Next on the ground</Headline>
          <NextMatch />
          <MatchDays />
          <Link href="/fixtures" className="btn btn-chalk">All {fixtures.length} matches <Icon name="arrow" /></Link>
        </div>
      </section>

      <section className="road" data-solid data-tone="light">
        <div className="wrap">
          <Headline>Road to the final</Headline>
          <Road />
          <Link href="/fixtures#table" className="btn btn-chalk">Points table <Icon name="arrow" /></Link>
        </div>
      </section>

      <section className="boards">
        <i className="at" data-shot="boards" />
        <div className="boards-pin">
          <div className="boards-text">
            <Headline>Your name on the rope</Headline>
            <p>Type your brand. The boundary boards and the towers behind them change as you do.</p>
          </div>
          <BrandTry />
        </div>
        <i className="at late" data-shot="boards" />
      </section>

      <section className="spots" data-solid data-tone="dark">
        <div className="wrap">
          <Backers />
          <Headline>Four ways in</Headline>
          <ul data-stagger>
            {spots.map((s) => (
              <li key={s.name}>
                <Link href="/sponsors#spots">
                  <b>{s.name}</b>
                  <span>{s.text}</span>
                  <em>{s.count}</em>
                  <Icon name="arrow" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="finale" data-shot="finale">
        <div>
          <p className="big gu" lang="gu">ચાલો, મેદાનમાં મળીએ</p>
          <p>See you at the ground. First ball {weekday(first.start)} {dayMonth(first.start)}, {clock(first.start)}, at {grounds[first.ground].name}.</p>
          <div className="btns">
            {Object.values(grounds).map((g) => (
              <a key={g.name} href={g.mapsUrl} target="_blank" rel="noreferrer" className="btn btn-main"><Icon name="pin" /> {g.short}</a>
            ))}
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`${league.name}, ${league.area} ${league.city}. Fixtures and teams: ${league.url}`)}`}
              target="_blank" rel="noreferrer" className="btn btn-line"
            >
              Share on WhatsApp
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
