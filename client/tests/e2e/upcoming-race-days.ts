/**
 * The UAE race days in `src/lib/race-calendar.ts`, as a visitor reads them.
 * The site leaves out race days that have passed when it is built, so the
 * tests check against the days still to come today, never a fixed date. When
 * new race days are added to the site, add them here too.
 */
type RaceDay = {
  date: string;
  /** The short racecourse name on the date card ("Abu Dhabi"). */
  venue: string;
  /** The full racecourse name heading the day ("Abu Dhabi Turf Club"). */
  venueName: string;
  /** The date card ("Thu 12 Nov"). */
  card: string;
  longDate: string;
  /** The day's first race, and its details line where it is checked. */
  race: string;
  details?: string;
  /** The day's best class, shown on its date card. */
  best: string;
};

export const RACE_DAYS: readonly RaceDay[] = [
  {
    date: "2026-11-12",
    venue: "Abu Dhabi",
    venueName: "Abu Dhabi Turf Club",
    card: "Thu 12 Nov",
    longDate: "Thursday 12 November 2026",
    race: "HH The President Cup Prep",
    details:
      "Purebred Arabian • Group 3 • For 4YO+ • 2,200m • Turf • AED 111,000",
    best: "Group 3",
  },
  {
    date: "2026-11-20",
    venue: "Meydan",
    venueName: "Meydan",
    card: "Fri 20 Nov",
    longDate: "Friday 20 November 2026",
    race: "The Dubai Creek Mile",
    details: "Thoroughbred • Listed • For 3YO+ • 1,600m • Dirt • AED 500,000",
    best: "Group 2",
  },
  {
    date: "2026-11-26",
    venue: "Abu Dhabi",
    venueName: "Abu Dhabi Turf Club",
    card: "Thu 26 Nov",
    longDate: "Thursday 26 November 2026",
    race: "Pride Of The Nation Stakes (National Day Cup)",
    best: "",
  },
  {
    date: "2026-12-04",
    venue: "Meydan",
    venueName: "Meydan",
    card: "Fri 4 Dec",
    longDate: "Friday 4 December 2026",
    race: "Al Garhoud Sprint",
    best: "",
  },
  {
    date: "2026-12-06",
    venue: "Al Ain",
    venueName: "Al Ain",
    card: "Sun 6 Dec",
    longDate: "Sunday 6 December 2026",
    race: "Race 5",
    best: "",
  },
  {
    date: "2026-12-12",
    venue: "Abu Dhabi",
    venueName: "Abu Dhabi Turf Club",
    card: "Sat 12 Dec",
    longDate: "Saturday 12 December 2026",
    race: "Yas Sprint",
    details:
      "Purebred Arabian • Group 3 • For 4YO+ • 1,400m • Turf • AED 400,000",
    best: "Group 1",
  },
  {
    date: "2026-12-18",
    venue: "Meydan",
    venueName: "Meydan",
    card: "Fri 18 Dec",
    longDate: "Friday 18 December 2026",
    race: "Ertijaal Dubai Dash",
    details: "Thoroughbred • Listed • For 3YO+ • 1,000m • Turf • AED 500,000",
    best: "Group 1",
  },
];

const VENUE_KEYS: Record<string, string> = {
  "Abu Dhabi": "abudhabi",
  Meydan: "meydan",
  "Al Ain": "alain",
};

/** The race days still to come today, soonest first (what the site shows). */
export const upcomingRaceDays = () => {
  const today = new Date().toISOString().slice(0, 10);
  return RACE_DAYS.filter((day) => day.date >= today);
};

/** The id of a race day's block on the page ("calendar-run-meydan-2026-11-20"). */
export const raceDayId = (day: RaceDay) =>
  `#calendar-run-${VENUE_KEYS[day.venue]}-${day.date}`;
