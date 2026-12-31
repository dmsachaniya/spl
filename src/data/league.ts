export type GroundKey = "pramukh" | "shreeHari";

export interface Ground {
  name: string;
  /** For a tight space, such as a button. */
  short: string;
  /** Opens the ground itself in Google Maps. */
  mapsUrl: string;
}

const inMaps = (place: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;

export const grounds: Record<GroundKey, Ground> = {
  // On Google Maps they are Pramukh Sports Ground and Shree Hari Farm, both confirmed by the committee.
  pramukh: { name: "Pramukh Cricket Ground", short: "Pramukh ground", mapsUrl: inMaps("Pramukh Sports Ground, Adalaj, Gujarat") },
  shreeHari: { name: "Shree Hari Cricket Ground", short: "Shree Hari ground", mapsUrl: "https://maps.app.goo.gl/69FSUXw2njtZtJYx6" },
};

interface Slot {
  day: "Sat" | "Sun";
  from: string;
  to: string;
  ground: GroundKey;
}

interface Knockout extends Omit<Slot, "day"> {
  date: string;
}

/**
 * Everything about the tournament that is not a team, a match or a sponsor.
 * This is the first file to fill in.
 */
export const league = {
  /**
   * While this is true the site carries a small "Sample details" note, because
   * the draw, the knockouts and some of the teams are placeholders.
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

  /** The first Saturday of the league. Every group match is dated from here. */
  firstSaturday: "2027-01-23",

  /** The five matches of a weekend, in the order they start. India time. */
  slots: [
    { day: "Sat", from: "07:00", to: "10:00", ground: "pramukh" },
    { day: "Sun", from: "09:00", to: "12:00", ground: "shreeHari" },
    { day: "Sun", from: "12:00", to: "14:30", ground: "pramukh" },
    { day: "Sun", from: "12:00", to: "15:00", ground: "shreeHari" },
    { day: "Sun", from: "14:30", to: "17:00", ground: "pramukh" },
  ] as Slot[],

  /** The weekend after the groups, then the one after that. */
  semiFinals: [
    { date: "2027-03-07", from: "12:00", to: "14:30", ground: "pramukh" },
    { date: "2027-03-07", from: "14:30", to: "17:00", ground: "pramukh" },
  ] as [Knockout, Knockout],
  final: { date: "2027-03-14", from: "12:00", to: "17:00", ground: "pramukh" } as Knockout,

  oversPerInnings: 10,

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
};
