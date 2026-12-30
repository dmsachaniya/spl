import type { Metadata } from "next";
import Link from "next/link";
import { Crest } from "@/components/Crest";
import { Headline } from "@/components/Headline";
import { about, teams } from "@/data/teams";

export const metadata: Metadata = { title: "Teams", description: "The twelve teams of the league, in two groups of six." };

export default function Teams() {
  return (
    <div className="page-teams" data-solid>
      <header className="page-head" data-tone="light">
        <Headline as="h1">Twelve teams</Headline>
      </header>
      <ul className="tiles">
        {teams.map((t) => (
          <li key={t.slug} style={{ "--team": t.color, "--team-ink": t.ink } as React.CSSProperties} data-tone={t.ink === "#ffffff" ? "light" : "dark"}>
            <Link href={`/teams/${t.slug}`}>
              <Crest team={t} />
              <h2>{t.name}</h2>
              <p>Group {t.group}{about(t) && <><br />{about(t)}</>}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
