export interface Player {
  name: string;
  role: "Batter" | "Bowler" | "All-rounder" | "Keeper";
}

export interface Team {
  slug: string;
  name: string;
  /** Two letters or digits. They are what the team's tower spells out in its windows. */
  code: string;
  group: "A" | "B";
  /** The team's colour, bright enough to be a lit window. */
  color: string;
  /** Text that is readable on that colour. */
  ink: string;
  /** The people running the team, first names as the committee gave them. */
  leads?: string[];
  captain?: string;
  squad: Player[];
  /** The brand on this team's shirt, if the shirt is sold. */
  sponsor?: string;
  /** A place in the league whose team is not known yet. */
  open?: true;
}

const DARK = "#070b2b";
const LIGHT = "#ffffff";

/**
 * The order here is the order of the towers around the ground, left to right.
 * A team is named after its society. Its place
 * in its group, counted from the top, is its seat in draw.ts.
 */
export const teams: Team[] = [
  { slug: "malabar-county-1", name: "Malabar County 1", code: "M1", group: "A", color: "#ff4433", ink: DARK, leads: ["Darshan", "Ankur"], squad: [] },
  { slug: "malabar-county-2", name: "Malabar County 2", code: "M2", group: "B", color: "#2bb8ff", ink: DARK, leads: ["Jani", "Shelat"], squad: [] },
  { slug: "malabar-county-3", name: "Malabar County 3", code: "M3", group: "A", color: "#ff8a1f", ink: DARK, leads: ["Nilesh", "Akki"], squad: [] },
  { slug: "malabar-exotica", name: "Malabar Exotica", code: "EX", group: "B", color: "#22d46a", ink: DARK, leads: ["Ankit", "Kushal"], squad: [] },
  { slug: "pacifica-reflections", name: "Pacifica Reflections", code: "PR", group: "A", color: "#7d5cff", ink: LIGHT, leads: ["Parth", "Alankar"], squad: [] },
  { slug: "dwarkesh", name: "Dwarkesh", code: "DW", group: "B", color: "#ffd91a", ink: DARK, leads: ["Gaurang", "Vihang"], squad: [] },
  { slug: "shree-vishnudhara-gardens", name: "Shree Vishnudhara Gardens", code: "SV", group: "A", color: "#00cdbb", ink: DARK, leads: ["Dipal", "Raj"], squad: [] },
  { slug: "team-8", name: "Team 8", code: "08", group: "B", color: "#ff4fa3", ink: DARK, squad: [], open: true },
  { slug: "team-9", name: "Team 9", code: "09", group: "A", color: "#e6eeff", ink: DARK, squad: [], open: true },
  { slug: "team-10", name: "Team 10", code: "10", group: "B", color: "#b8f01c", ink: DARK, squad: [], open: true },
  { slug: "team-11", name: "Team 11", code: "11", group: "A", color: "#e0a030", ink: DARK, squad: [], open: true },
  { slug: "team-12", name: "Team 12", code: "12", group: "B", color: "#8cf7cf", ink: DARK, squad: [], open: true },
];

/** One line on who is behind a team, or nothing if nobody has been named. */
export const about = (t: Team) => (t.open ? "To be announced" : t.leads?.length ? `Led by ${t.leads.join(" and ")}` : "");

export const teamBySlug = (slug: string) => teams.find((t) => t.slug === slug);
export const teamByCode = (code: string) => teams.find((t) => t.code === code);
