/**
 * Everything about the tournament that is not a team, a match or a sponsor.
 * This is the first file to fill in.
 */
export const league = {
  /**
   * While this is true the site carries a small "Sample details" note, because
   * the team names, dates and fixtures below are placeholders.
   * Set it to false once they are the real ones.
   */
  draft: true,

  name: "Society Premier League",
  short: "SPL",
  gujarati: "સોસાયટી પ્રીમિયર લીગ",
  area: "Gota",
  city: "Ahmedabad",

  /** The site's own address, used for share links and search engines. */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3100",

  /** Night one of the league stage. Every league fixture is dated from here. */
  firstNight: "2027-01-22",
  semiFinals: "2027-02-05",
  final: "2027-02-06",

  /** Start times of the matches on a league night, in India time. */
  startTimes: ["19:30", "21:00", "22:30"],
  /** How long a match is shown as "In play" when it has no result yet. */
  matchMinutes: 85,
  oversPerInnings: 10,

  venue: {
    /** The ground's name, once it is fixed. Blank shows only the area. */
    name: "",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Gota%2C+Ahmedabad",
  },

  contact: {
    /**
     * WhatsApp number with the country code and digits only, e.g. "919812345678".
     * While it is blank a sponsor's message still opens in WhatsApp, but they
     * have to choose who gets it.
     */
    whatsapp: "",
    email: "",
    instagram: "",
  },
} as const;
