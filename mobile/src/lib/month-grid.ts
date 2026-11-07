/** One square of a month calendar: a day of the month, or an empty square before the 1st or after the last day. */
export type MonthCell = { day: number | null; iso: string | null };

/**
 * The squares of one month for a calendar whose weeks start on Monday, as the UAE racing calendar does.
 * `month` is 1 to 12. The list always fills whole weeks.
 */
export function monthGrid(year: number, month: number): MonthCell[] {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const length = new Date(Date.UTC(year, month, 0)).getUTCDate();
  // getUTCDay gives Sunday as 0; Monday-first weeks need Sunday last.
  const lead = (first.getUTCDay() + 6) % 7;
  const cells: MonthCell[] = Array.from({ length: lead }, () => ({ day: null, iso: null }));
  for (let day = 1; day <= length; day += 1) {
    const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    cells.push({ day, iso });
  }
  while (cells.length % 7 !== 0) cells.push({ day: null, iso: null });
  return cells;
}

/** The year and month ("YYYY-MM") of an ISO date. */
export function monthOf(isoDate: string): string {
  return isoDate.slice(0, 7);
}

/** Every month that has at least one of the given dates, in order. */
export function monthsWith(isoDates: readonly string[]): string[] {
  return [...new Set(isoDates.map(monthOf))].sort();
}
