import type { StaticImageData } from "next/image";
import type { getFormatter } from "next-intl/server";

import { ACHIEVEMENT_PHOTOS } from "./achievement-photos";
import { ACHIEVEMENTS } from "./achievements";
import type { RacingCountry } from "./countries";
import { formatLongDate } from "./dates";

type Formatter = Awaited<ReturnType<typeof getFormatter>>;

/**
 * A day an Al Leith Racing horse won, built from the confirmed wins in
 * `achievements.ts` — the one source for the Calendar page, the News page
 * and the homepage's race days and news. Nothing here is typed in by hand.
 */
export type RaceDay = {
  key: string;
  horse: string;
  isoDate: string;
  /** "YYYY-MM", for grouping by month. */
  month: string;
  country: RacingCountry;
  race: string;
  venue: string;
  category: string;
  detail: string;
  /** "4 October 2026" */
  date: string;
  /** "04" */
  day: string;
  /** "Sat" */
  weekday: string;
  /** "4 Oct 2026" */
  shortDate: string;
  image: StaticImageData;
  imageAlt: string;
};

export type SeasonMonth = {
  month: string;
  /** "Oct" */
  label: string;
  year: string;
  days: RaceDay[];
};

const utc = (iso: string) => new Date(`${iso}T12:00:00Z`);

/** Every win as a race day, newest first. */
export function buildRaceDays(
  win: (path: string) => string,
  format: Formatter,
): RaceDay[] {
  return [...ACHIEVEMENTS].reverse().map((record) => {
    const date = utc(record.isoDate);
    const part = (
      options: Pick<
        Intl.DateTimeFormatOptions,
        "day" | "month" | "year" | "weekday"
      >,
    ) => format.dateTime(date, { timeZone: "UTC", ...options });
    return {
      key: record.key,
      horse: record.horse,
      isoDate: record.isoDate,
      month: record.isoDate.slice(0, 7),
      country: record.country,
      race: win(`items.${record.key}.race`),
      venue: win(`items.${record.key}.venue`),
      category: win(`items.${record.key}.category`),
      detail: win(`items.${record.key}.detail`),
      date: formatLongDate(format, record.isoDate),
      day: part({ day: "2-digit" }),
      weekday: part({ weekday: "short" }),
      // Day, month, year in that order, like the long dates.
      shortDate: [
        part({ day: "numeric" }),
        part({ month: "short" }),
        part({ year: "numeric" }),
      ].join(" "),
      image: ACHIEVEMENT_PHOTOS[record.photo],
      imageAlt: win(`photos.${record.photo}`),
    };
  });
}

/** Every month from the first win to the latest, oldest first, with that month's race days. */
export function buildSeason(days: RaceDay[], format: Formatter): SeasonMonth[] {
  if (days.length === 0) return [];
  const months = days.map((day) => day.month).sort();
  const [firstYear, firstMonth] = months[0].split("-").map(Number);
  const [lastYear, lastMonth] = months[months.length - 1]
    .split("-")
    .map(Number);
  const season: SeasonMonth[] = [];
  for (
    let y = firstYear, m = firstMonth;
    y < lastYear || (y === lastYear && m <= lastMonth);
    m === 12 ? ((m = 1), y++) : m++
  ) {
    const month = `${y}-${String(m).padStart(2, "0")}`;
    const date = new Date(Date.UTC(y, m - 1, 15));
    season.push({
      month,
      label: format.dateTime(date, { timeZone: "UTC", month: "short" }),
      year: format.dateTime(date, { timeZone: "UTC", year: "numeric" }),
      days: days.filter((day) => day.month === month).reverse(),
    });
  }
  return season;
}
