import type { StaticImageData } from "next/image";
import type { getFormatter } from "next-intl/server";

import { ACHIEVEMENT_PHOTOS } from "./achievement-photos";
import { ACHIEVEMENTS } from "./achievements";
import type { WinCountry } from "./countries";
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
  country: WinCountry;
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
  /** The photo for the News: the win's own `newsPhoto` when it has one, otherwise the same as `image`. */
  newsImage: StaticImageData;
  newsImageAlt: string;
};

export type RaceDayMonth = {
  /** "YYYY-MM" */
  month: string;
  /** "2026" */
  year: string;
  /** That month's race days, newest first. */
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
      newsImage: ACHIEVEMENT_PHOTOS[record.newsPhoto ?? record.photo],
      newsImageAlt: win(`photos.${record.newsPhoto ?? record.photo}`),
    };
  });
}

/** The race days grouped by month, newest month first; months without a win are left out. */
export function groupByMonth(
  days: RaceDay[],
  format: Formatter,
): RaceDayMonth[] {
  const months: RaceDayMonth[] = [];
  for (const day of [...days].sort((a, b) =>
    b.isoDate.localeCompare(a.isoDate),
  )) {
    const last = months[months.length - 1];
    if (last?.month === day.month) {
      last.days.push(day);
    } else {
      months.push({
        month: day.month,
        year: format.dateTime(new Date(`${day.month}-15T12:00:00Z`), {
          timeZone: "UTC",
          year: "numeric",
        }),
        days: [day],
      });
    }
  }
  return months;
}
