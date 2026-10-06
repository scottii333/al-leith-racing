import type { getFormatter } from "next-intl/server";

type Formatter = Awaited<ReturnType<typeof getFormatter>>;

/**
 * "6 March 2026" in each language's own words (day, month, year in that order),
 * or "August 2026" when the date is only "YYYY-MM".
 */
export function formatLongDate(format: Formatter, isoDate: string) {
  const parts =
    isoDate.length === 7
      ? (["month", "year"] as const)
      : (["day", "month", "year"] as const);
  return parts
    .map((part) =>
      format.dateTime(new Date(isoDate), {
        timeZone: "UTC",
        [part]: part === "month" ? "long" : "numeric",
      }),
    )
    .join(" ");
}
