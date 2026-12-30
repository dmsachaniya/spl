import Link from "next/link";
import { signed } from "@/lib/format";
import { started, tables } from "@/lib/season";
import { Crest } from "./Crest";

export function Standings() {
  return (
    <div className="tables">
      {(["A", "B"] as const).map((g) => (
        <table key={g}>
          <caption>Group {g}</caption>
          <thead>
            <tr>
              <th scope="col">Team</th>
              <th scope="col"><abbr title="Played">P</abbr></th>
              <th scope="col"><abbr title="Won">W</abbr></th>
              <th scope="col"><abbr title="Lost">L</abbr></th>
              <th scope="col" className="tied"><abbr title="Tied">T</abbr></th>
              <th scope="col"><abbr title="Net run rate">NRR</abbr></th>
              <th scope="col"><abbr title="Points">Pts</abbr></th>
            </tr>
          </thead>
          <tbody>
            {tables[g].map((r, i) => (
              <tr key={r.team.code} data-through={(started && i < 2) || undefined}>
                <th scope="row">
                  <Link href={`/teams/${r.team.slug}`}><Crest team={r.team} /><span>{r.team.name}</span></Link>
                </th>
                <td>{r.played}</td>
                <td>{r.won}</td>
                <td>{r.lost}</td>
                <td className="tied">{r.tied}</td>
                <td>{r.played ? signed(r.nrr) : "0.00"}</td>
                <td><b>{r.points}</b></td>
              </tr>
            ))}
          </tbody>
        </table>
      ))}
    </div>
  );
}
