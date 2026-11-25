import { getFormatter, getTranslations } from "next-intl/server";

import type { StaticImageData } from "next/image";

import { ACHIEVEMENT_PHOTOS } from "./achievement-photos";
import { formatLongDate } from "./dates";

export type VenueKey = "meydan" | "jebelali" | "abudhabi" | "alain" | "sharjah";

type Breed = "thoroughbred" | "arabian";
type RaceClass =
  "G1" | "G2" | "G3" | "listed" | "maiden" | "conditions" | "handicap";
type Ages =
  /** "For 4YO+" (plus) or "For 4YO" (that age only). */
  | { age: number; plus: boolean }
  /** "For NH 2YO, SH 3YO": Northern and Southern Hemisphere-bred horses. */
  | { nh: number; sh: number };

type RaceRecord = {
  /** The race's own name, kept in its official spelling; unnamed races use their number. */
  name?: string;
  number?: number;
  breed: Breed;
  class: RaceClass;
  /** A handicap's rating band, e.g. "85-105". */
  band?: string;
  ages: Ages;
  metres: number;
  surface: "turf" | "dirt";
  /** Prize money in UAE dirhams. */
  prize: number;
};

type RaceDayRecord = {
  /** "YYYY-MM-DD", the day of the meeting. */
  date: string;
  venue: VenueKey;
  races: readonly RaceRecord[];
};

/**
 * Upcoming UAE race days and their published races, soonest first, as given
 * by the stable from the racing calendar. Race days that have passed when the
 * site is built are left out.
 */
const RACE_DAYS: readonly RaceDayRecord[] = [
  {
    date: "2026-11-12",
    venue: "abudhabi",
    races: [
      {
        name: "HH The President Cup Prep",
        breed: "arabian",
        class: "G3",
        ages: { age: 4, plus: true },
        metres: 2200,
        surface: "turf",
        prize: 111_000,
      },
    ],
  },
  {
    date: "2026-11-20",
    venue: "meydan",
    races: [
      {
        name: "The Dubai Creek Mile",
        breed: "thoroughbred",
        class: "listed",
        ages: { age: 3, plus: true },
        metres: 1600,
        surface: "dirt",
        prize: 500_000,
      },
      {
        name: "Bani Yas",
        breed: "arabian",
        class: "G2",
        ages: { age: 4, plus: true },
        metres: 1400,
        surface: "dirt",
        prize: 300_000,
      },
    ],
  },
  {
    date: "2026-11-26",
    venue: "abudhabi",
    races: [
      {
        name: "Pride Of The Nation Stakes (National Day Cup)",
        breed: "arabian",
        class: "G3",
        ages: { age: 4, plus: true },
        metres: 1600,
        surface: "turf",
        prize: 500_000,
      },
    ],
  },
  {
    date: "2026-12-04",
    venue: "meydan",
    races: [
      {
        name: "Al Garhoud Sprint",
        breed: "thoroughbred",
        class: "listed",
        ages: { age: 3, plus: true },
        metres: 1200,
        surface: "dirt",
        prize: 500_000,
      },
      {
        number: 2,
        breed: "thoroughbred",
        class: "maiden",
        ages: { nh: 2, sh: 3 },
        metres: 1200,
        surface: "dirt",
        prize: 165_000,
      },
      {
        number: 3,
        breed: "thoroughbred",
        class: "conditions",
        ages: { nh: 2, sh: 3 },
        metres: 1400,
        surface: "dirt",
        prize: 210_000,
      },
      {
        number: 4,
        breed: "thoroughbred",
        class: "handicap",
        band: "85-105",
        ages: { age: 3, plus: true },
        metres: 1400,
        surface: "dirt",
        prize: 300_000,
      },
      {
        number: 5,
        breed: "thoroughbred",
        class: "handicap",
        band: "70-90",
        ages: { age: 3, plus: true },
        metres: 1600,
        surface: "dirt",
        prize: 190_000,
      },
      {
        number: 6,
        breed: "thoroughbred",
        class: "maiden",
        ages: { age: 3, plus: true },
        metres: 1600,
        surface: "dirt",
        prize: 165_000,
      },
      {
        number: 7,
        breed: "thoroughbred",
        class: "handicap",
        band: "75-95",
        ages: { age: 3, plus: true },
        metres: 2000,
        surface: "dirt",
        prize: 190_000,
      },
    ],
  },
  {
    date: "2026-12-06",
    venue: "alain",
    races: [
      {
        number: 5,
        breed: "arabian",
        class: "listed",
        ages: { age: 4, plus: true },
        metres: 1800,
        surface: "dirt",
        prize: 150_000,
      },
    ],
  },
  {
    date: "2026-12-12",
    venue: "abudhabi",
    races: [
      {
        name: "Yas Sprint",
        breed: "arabian",
        class: "G3",
        ages: { age: 4, plus: true },
        metres: 1400,
        surface: "turf",
        prize: 400_000,
      },
      {
        name: "Abu Dhabi Derby",
        breed: "arabian",
        class: "G3",
        ages: { age: 4, plus: false },
        metres: 2200,
        surface: "turf",
        prize: 400_000,
      },
      {
        name: "HH The President Cup",
        breed: "arabian",
        class: "G1",
        ages: { age: 4, plus: true },
        metres: 2200,
        surface: "turf",
        prize: 8_000_000,
      },
      {
        name: "HH The President Cup",
        breed: "thoroughbred",
        class: "G3",
        ages: { age: 3, plus: true },
        metres: 1400,
        surface: "turf",
        prize: 1_000_000,
      },
    ],
  },
  {
    date: "2026-12-18",
    venue: "meydan",
    races: [
      {
        name: "Ertijaal Dubai Dash",
        breed: "thoroughbred",
        class: "listed",
        ages: { age: 3, plus: true },
        metres: 1000,
        surface: "turf",
        prize: 500_000,
      },
      {
        name: "Business Bay Challenge",
        breed: "thoroughbred",
        class: "listed",
        ages: { age: 3, plus: true },
        metres: 1400,
        surface: "turf",
        prize: 500_000,
      },
      {
        name: "Al Maktoum Mile",
        breed: "thoroughbred",
        class: "G2",
        ages: { age: 3, plus: true },
        metres: 1600,
        surface: "dirt",
        prize: 1_000_000,
      },
      {
        name: "Al Rashidiya",
        breed: "thoroughbred",
        class: "G2",
        ages: { age: 3, plus: true },
        metres: 1800,
        surface: "turf",
        prize: 850_000,
      },
      {
        name: "The Entisar",
        breed: "thoroughbred",
        class: "listed",
        ages: { age: 3, plus: true },
        metres: 1900,
        surface: "dirt",
        prize: 500_000,
      },
      {
        name: "Al Maktoum Challenge R1",
        breed: "arabian",
        class: "G1",
        ages: { age: 4, plus: true },
        metres: 1600,
        surface: "dirt",
        prize: 500_000,
      },
    ],
  },
];

/** Strongest first: the day's headline class is the best of its races. */
const CLASS_ORDER: readonly RaceClass[] = ["G1", "G2", "G3", "listed"];

/** One race, worded: its name and a line of facts. */
export type CalendarRace = {
  key: string;
  title: string;
  /** "Purebred Arabian • Group 3 • For 4YO+ • 2,200m • Turf • AED 111,000" */
  details: string;
  /** A Group or Listed race. */
  feature: boolean;
};

export type CalendarEntry = {
  key: string;
  /** "YYYY-MM-DD" */
  date: string;
  venue: VenueKey;
  /** The racecourse's full name for the race day's heading ("Abu Dhabi Turf Club"). */
  venueName: string;
  /** Where the owner's photo from this racecourse is, when there is one. */
  venuePhotoSrc?: string;
  races: CalendarRace[];
  /** The best class run that day ("Group 1"), or how many races there are. */
  headline: string;
  /** "Thursday 12 November 2026" */
  longDate: string;
  weekday: string;
  day: string;
  month: string;
};

/** The owner's own photo from each racecourse, so a race day can be pictured truthfully. */
const VENUE_PHOTOS: Partial<Record<VenueKey, keyof typeof ACHIEVEMENT_PHOTOS>> = {
  meydan: "vercorsMeydan",
  abudhabi: "alLaithAbuDhabi",
  alain: "alLaithAlAin",
  jebelali: "thunderJebelAli",
};

export type CalendarLabels = {
  seasonCalendar: string;
  previousMonth: string;
  nextMonth: string;
  noRuns: string;
  raceday: string;
  legendRace: string;
  legendTrial: string;
};

/**
 * Everything the upcoming-races calendar needs, in the visitor's language —
 * shared by the homepage and the Calendar page so both show the same days.
 */
export async function getRaceCalendar(locale: string) {
  const t = await getTranslations({ locale, namespace: "calendar" });
  const tPhotos = await getTranslations({
    locale,
    namespace: "achievements.photos",
  });
  const format = await getFormatter({ locale });
  const today = new Date().toISOString().slice(0, 10);

  const venues = {
    meydan: t("venues.meydan"),
    jebelali: t("venues.jebelali"),
    abudhabi: t("venues.abudhabi"),
    alain: t("venues.alain"),
    sharjah: t("venues.sharjah"),
  } satisfies Record<VenueKey, string>;

  const ages = (value: Ages) =>
    "nh" in value
      ? t("details.ages.hemispheres", { nh: value.nh, sh: value.sh })
      : t(value.plus ? "details.ages.plus" : "details.ages.only", {
          age: value.age,
        });

  const dayDate = (
    date: string,
    options: Pick<Intl.DateTimeFormatOptions, "day" | "month" | "weekday">,
  ) =>
    format.dateTime(new Date(`${date}T12:00:00Z`), {
      timeZone: "UTC",
      ...options,
    });

  const venuePhotoSrc = (venue: VenueKey) => {
    const key = VENUE_PHOTOS[venue];
    return key ? (ACHIEVEMENT_PHOTOS[key] as StaticImageData).src : undefined;
  };

  const entries: CalendarEntry[] = RACE_DAYS.filter(
    (day) => day.date >= today,
  ).map((day) => {
    const best = CLASS_ORDER.find((level) =>
      day.races.some((race) => race.class === level),
    );
    return {
      key: `${day.venue}-${day.date}`,
      date: day.date,
      venue: day.venue,
      venueName: t(`venueNames.${day.venue}`),
      venuePhotoSrc: venuePhotoSrc(day.venue),
      headline: best
        ? t(`details.classes.${best}`, { band: "" })
        : t("labels.races", { count: day.races.length }),
      longDate: `${dayDate(day.date, { weekday: "long" })} ${formatLongDate(format, day.date)}`,
      weekday: dayDate(day.date, { weekday: "short" }),
      day: dayDate(day.date, { day: "numeric" }),
      month: dayDate(day.date, { month: "short" }),
      races: day.races.map((race, i) => ({
        key: `${i}`,
        title:
          race.name ??
          t("details.raceNumber", { number: race.number ?? i + 1 }),
        feature: CLASS_ORDER.includes(race.class),
        details: [
          t(`details.breeds.${race.breed}`),
          t(`details.classes.${race.class}`, { band: race.band ?? "" }),
          ages(race.ages),
          t("details.distance", { metres: format.number(race.metres) }),
          t(`details.surfaces.${race.surface}`),
          t("details.prize", { amount: format.number(race.prize) }),
        ].join(" • "),
      })),
    };
  });

  const labels: CalendarLabels = {
    seasonCalendar: t("labels.seasonCalendar"),
    previousMonth: t("labels.previousMonth"),
    nextMonth: t("labels.nextMonth"),
    noRuns: t("labels.noRuns"),
    raceday: t("labels.raceday"),
    legendRace: t("labels.legendRace"),
    legendTrial: t("labels.legendTrial"),
  };

  return {
    eyebrow: t("eyebrow"),
    heading: t("heading"),
    intro: t("intro"),
    cta: t("cta"),
    venues,
    entries,
    labels,
    // The owner's photos from the two racecourses with the most race days here.
    photos: (["vercorsMeydan", "alLaithAbuDhabi"] as const).map((key) => ({
      image: ACHIEVEMENT_PHOTOS[key] as StaticImageData,
      alt: tPhotos(key),
    })),
  };
}
