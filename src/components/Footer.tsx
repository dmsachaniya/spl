import Link from "next/link";
import { league } from "@/data/league";
import { teams } from "@/data/teams";
import { demo } from "@/lib/season";

export function Footer() {
  const { email, instagram, whatsapp } = league.contact;
  const named = teams.filter((t) => !t.open).length;
  return (
    <footer className="foot" data-solid>
      <p className="foot-name">
        {league.name}
        <span lang="gu">{league.gujarati}</span>
      </p>
      <nav aria-label="Footer">
        <Link href="/teams">Teams</Link>
        <Link href="/fixtures">Fixtures and table</Link>
        <Link href="/sponsors">Sponsors</Link>
        {whatsapp && <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer">WhatsApp</a>}
        {email && <a href={`mailto:${email}`}>Email</a>}
        {instagram && <a href={`https://instagram.com/${instagram}`} target="_blank" rel="noreferrer">Instagram</a>}
      </nav>
      <p>{league.area}, {league.city}</p>
      {(league.draft || demo) && (
        <p className="foot-draft" id="draft">
          This is a draft. {named} of the {teams.length} teams are in. The groups, the order of the matches, the semi-finals, the final and the number of overs are samples until the committee confirms them.
          {demo && " Scores are made up, to show the site mid-tournament."}
        </p>
      )}
    </footer>
  );
}
