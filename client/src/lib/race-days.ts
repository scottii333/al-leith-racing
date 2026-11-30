import type { StaticImageData } from "next/image";
import type { getFormatter } from "next-intl/server";

import { ACHIEVEMENT_PHOTOS } from "./achievement-photos";
import { ACHIEVEMENTS } from "./achievements";
import type { WinCountry } from "./countries";
import { formatLongDate } from "./dates";

type Formatter = Awaited<ReturnType<typeof getFormatter>>;

/**
 * A day an Al Leith Racing horse won, built from the confirmed wins in
 * `achievements.ts` — the one source for the News page, search and the
 * homepage's news. Nothing here is typed in by hand.
 */
export type RaceDay = {
  key: string;
  horse: string;
  isoDate: string;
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
  image: StaticImageData;
  imageAlt: string;
  /** The photo for the News: the win's own `newsPhoto` when it has one, otherwise the same as `image`. */
  newsImage: StaticImageData;
  newsImageAlt: string;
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
      country: record.country,
      race: win(`items.${record.key}.race`),
      venue: win(`items.${record.key}.venue`),
      category: win(`items.${record.key}.category`),
      detail: win(`items.${record.key}.detail`),
      date: formatLongDate(format, record.isoDate),
      day: part({ day: "2-digit" }),
      weekday: part({ weekday: "short" }),
      image: ACHIEVEMENT_PHOTOS[record.photo],
      imageAlt: win(`photos.${record.photo}`),
      newsImage: ACHIEVEMENT_PHOTOS[record.newsPhoto ?? record.photo],
      newsImageAlt: win(`photos.${record.newsPhoto ?? record.photo}`),
    };
  });
}
