export interface Player {
  name: string;
  role: "Batter" | "Bowler" | "All-rounder" | "Keeper";
}

export interface Team {
  slug: string;
  name: string;
  /** Two letters. They are what the team's tower spells out in its windows. */
  code: string;
  group: "A" | "B";
  /** The team's colour, bright enough to be a lit window. */
  color: string;
  /** Text that is readable on that colour. */
  ink: string;
  society: string;
  captain?: string;
  squad: Player[];
  /** The brand on this team's shirt, if the shirt is sold. */
  sponsor?: string;
}

const DARK = "#070b2b";
const LIGHT = "#ffffff";

/** The order here is the order of the towers around the ground, left to right. */
export const teams: Team[] = [
  { slug: "gota-gladiators", name: "Gota Gladiators", code: "GG", group: "A", color: "#ff4433", ink: DARK, society: "Gota", squad: [] },
  { slug: "ognaj-eagles", name: "Ognaj Eagles", code: "OE", group: "B", color: "#2bb8ff", ink: DARK, society: "Ognaj", squad: [] },
  { slug: "jagatpur-jaguars", name: "Jagatpur Jaguars", code: "JJ", group: "A", color: "#ff8a1f", ink: DARK, society: "Jagatpur", squad: [] },
  { slug: "sola-strikers", name: "Sola Strikers", code: "SS", group: "B", color: "#22d46a", ink: DARK, society: "Sola", squad: [] },
  { slug: "tragad-tuskers", name: "Tragad Tuskers", code: "TT", group: "A", color: "#7d5cff", ink: LIGHT, society: "Tragad", squad: [] },
  { slug: "chandlodia-chargers", name: "Chandlodia Chargers", code: "CC", group: "B", color: "#ffd91a", ink: DARK, society: "Chandlodia", squad: [] },
  { slug: "ghatlodia-rhinos", name: "Ghatlodia Rhinos", code: "GR", group: "A", color: "#00cdbb", ink: DARK, society: "Ghatlodia", squad: [] },
  { slug: "vande-mataram-warriors", name: "Vande Mataram Warriors", code: "VW", group: "B", color: "#ff4fa3", ink: DARK, society: "Vande Mataram", squad: [] },
  { slug: "science-city-rockets", name: "Science City Rockets", code: "SR", group: "A", color: "#e6eeff", ink: DARK, society: "Science City", squad: [] },
  { slug: "khodiyar-kites", name: "Khodiyar Kites", code: "KK", group: "B", color: "#b8f01c", ink: DARK, society: "Khodiyar", squad: [] },
  { slug: "lapkaman-lions", name: "Lapkaman Lions", code: "LL", group: "A", color: "#e0a030", ink: DARK, society: "Lapkaman", squad: [] },
  { slug: "chenpur-cheetahs", name: "Chenpur Cheetahs", code: "CH", group: "B", color: "#8cf7cf", ink: DARK, society: "Chenpur", squad: [] },
];

export const teamBySlug = (slug: string) => teams.find((t) => t.slug === slug);
export const teamByCode = (code: string) => teams.find((t) => t.code === code);
