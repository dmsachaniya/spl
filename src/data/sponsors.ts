export interface Sponsor {
  name: string;
  /** What they back, in the words shown beside the name. */
  role: string;
  url?: string;
}

/** Confirmed sponsors. Their names go on the boundary boards straight away. */
export const sponsors: Sponsor[] = [];

export interface Spot {
  name: string;
  /** How many of it there are. */
  count: string;
  text: string;
  get: string[];
}

/** What a brand can take. Change these to match what the committee is offering. */
export const spots: Spot[] = [
  {
    name: "Title sponsor",
    count: "One brand",
    text: "Your name goes in front of the league’s, everywhere the league is written.",
    get: ["Name in the tournament title", "Largest place on the boundary boards", "First on the website", "Trophy presentation on final night"],
  },
  {
    name: "Team shirt",
    count: "Twelve teams",
    text: "One society wears your name for the whole tournament.",
    get: ["Chest of the match shirt", "The team’s page on the website", "Every team photo"],
  },
  {
    name: "Boundary board",
    count: "All round the rope",
    text: "The board every four rolls into and every photo has behind it.",
    get: ["Board on every match night", "Name on the website"],
  },
  {
    name: "Match award",
    count: "Every match",
    text: "The player of the match gets it from you, by name, in front of both teams.",
    get: ["Award named after your brand", "You or your team hand it over", "Named beside every result"],
  },
];
