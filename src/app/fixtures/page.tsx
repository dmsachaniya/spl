import type { Metadata } from "next";
import { AllMatches } from "@/components/AllMatches";
import { Headline } from "@/components/Headline";
import { Road } from "@/components/Road";
import { Standings } from "@/components/Standings";
import { league } from "@/data/league";
import { fixtures, started } from "@/lib/season";

export const metadata: Metadata = { title: "Fixtures and points table", description: `All ${fixtures.length} matches, the two group tables and the road to the final.` };

export default function Fixtures() {
  return (
    <>
      <section className="matches flat" data-solid data-tone="light">
        <div className="wrap">
          <Headline as="h1">{`All ${fixtures.length} matches`}</Headline>
          <AllMatches />
        </div>
      </section>
      <section className="table-sec" id="table" data-solid data-tone="light">
        <div className="wrap">
          <Headline>Points table</Headline>
          {!started && <p className="lead">It fills in after the first match.</p>}
          <Standings />
          <p className="note">
            Two points for a win, one each for a tie. Teams level on points are split by net run rate, and a side that is bowled out counts as having faced all {league.oversPerInnings} overs.
          </p>
        </div>
      </section>
      <section className="road" data-solid data-tone="light">
        <div className="wrap">
          <Headline>Road to the final</Headline>
          <Road />
        </div>
      </section>
    </>
  );
}
