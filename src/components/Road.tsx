import Link from "next/link";
import { grounds } from "@/data/league";
import { clock, dayMonth, weekday } from "@/lib/format";
import { fixtures, started, tables } from "@/lib/season";
import type { Fixture } from "@/lib/schedule";
import { Crest } from "./Crest";

function Group({ name, side }: { name: "A" | "B"; side: "left" | "right" }) {
  return (
    <div className={`road-group ${side}`}>
      <h3>Group {name}</h3>
      <ol>
        {tables[name].map(({ team, points }, i) => (
          <li key={team.code} data-through={i < 2 || undefined}>
            <Link href={`/teams/${team.slug}`}>
              <Crest team={team} />
              <span>{team.name}</span>
              {started && <b>{points}</b>}
            </Link>
          </li>
        ))}
      </ol>
      <p>{started ? "The top two go through." : "The top two go through. Listed by name until the first match."}</p>
    </div>
  );
}

const Box = ({ f, title }: { f: Fixture; title: string }) => (
  <div className={`road-box ${f.stage}`}>
    <b>{title}</b>
    <span>{f.home?.name ?? f.homeLabel}</span>
    <i>v</i>
    <span>{f.away?.name ?? f.awayLabel}</span>
    <small>{weekday(f.start)} {dayMonth(f.start)}, {clock(f.start)}</small>
  </div>
);

/** How the league becomes one winner, chalked on the outfield. */
export function Road() {
  const semis = fixtures.filter((f) => f.stage === "semi");
  const final = fixtures.find((f) => f.stage === "final")!;
  return (
    <div className="road-map" data-draw>
      <Group name="A" side="left" />
      <div className="road-mid">
        <i className="wire a1" data-line="0" />
        <i className="wire b2" data-line="0" />
        <i className="wire turn a2" data-line="0.2" />
        <i className="wire turn b1" data-line="0.2" />
        <i className="wire a2-end" data-line="0.7" />
        <i className="wire b1-end" data-line="0.7" />
        <Box f={semis[0]} title="Semi-final 1" />
        <i className="wire down" data-line="0.8" />
        <Box f={final} title="The final" />
        <i className="wire up" data-line="0.8" />
        <Box f={semis[1]} title="Semi-final 2" />
      </div>
      <Group name="B" side="right" />
      <span className="sr">Final at {grounds[final.ground].name}</span>
    </div>
  );
}
