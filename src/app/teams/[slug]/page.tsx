import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Crest } from "@/components/Crest";
import { Headline } from "@/components/Headline";
import { Icon } from "@/components/Icon";
import { MatchList } from "@/components/MatchList";
import { Shirt } from "@/components/Shirt";
import { about, teamBySlug, teams } from "@/data/teams";
import { signed } from "@/lib/format";
import { fixturesOf, started, tables } from "@/lib/season";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => teams.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const team = teamBySlug((await params).slug);
  return team ? { title: team.name, description: `Fixtures, results and squad of ${team.name}, group ${team.group}.` } : {};
}

const PLACES = ["First", "Second", "Third", "Fourth", "Fifth", "Sixth"];

export default async function TeamPage({ params }: Props) {
  const team = teamBySlug((await params).slug);
  if (!team) notFound();
  const i = teams.indexOf(team);
  const before = teams[(i + teams.length - 1) % teams.length];
  const after = teams[(i + 1) % teams.length];
  const table = tables[team.group];
  const at = table.findIndex((r) => r.team === team);
  const row = table[at];
  const tone = team.ink === "#ffffff" ? "light" : "dark";

  return (
    <div style={{ "--team": team.color, "--team-ink": team.ink } as React.CSSProperties}>
      <section className="team-hero" data-shot={`team-${i}`}>
        <div>
          <Crest team={team} />
          <Headline as="h1">{team.name}</Headline>
          <p>
            Group {team.group}
            {started && row.played > 0 && `. ${PLACES[at]} with ${row.points} ${row.points === 1 ? "point" : "points"}, net run rate ${signed(row.nrr)}`}
            {about(team) && `. ${about(team)}`}
            {team.captain && `. Captain: ${team.captain}`}.
          </p>
        </div>
      </section>

      <section className="team-body" data-solid data-tone={tone}>
        <div className="wrap">
          <Headline>Their matches</Headline>
          <MatchList list={fixturesOf(team.code)} dated />
        </div>
      </section>

      <section className="team-squad" data-solid data-tone="light">
        <div className="wrap">
          <div>
            <Headline>The squad</Headline>
            {team.squad.length ? (
              <ol className="squad">
                {team.squad.map((p) => (
                  <li key={p.name}><b>{p.name}</b><span>{p.role}{p.name === team.captain && ", captain"}</span></li>
                ))}
              </ol>
            ) : (
              <p className="lead">{team.open ? "This team will be announced soon." : "The squad has not been named yet."}</p>
            )}
            {!team.sponsor && (
              <p className="lead">
                This shirt has no name on it yet.{" "}
                <Link href={`/sponsors?team=${team.slug}#shirt`} className="under">Put yours there</Link>
              </p>
            )}
          </div>
          <Shirt team={team} brand={team.sponsor ?? ""} />
        </div>
      </section>

      <nav className="team-next" aria-label="Other teams" data-solid>
        {[before, after].map((t, k) => (
          <Link key={t.slug} href={`/teams/${t.slug}`} style={{ "--team": t.color, "--team-ink": t.ink } as React.CSSProperties} data-side={k ? "after" : "before"}>
            <Icon name="arrow" />
            <span>{t.name}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
