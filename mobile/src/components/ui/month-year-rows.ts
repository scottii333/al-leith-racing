/** The wheel lists of the month and year choice: row 0 of each wheel is always the "Any" row. */
export function monthRows(anyMonth: string, monthNames: readonly string[]): string[] {
  return [anyMonth, ...monthNames];
}

export function yearRows(anyYear: string, years: readonly number[]): string[] {
  return [anyYear, ...years.map(String)];
}

/** The wheel row of a month: 1 to 12 sit on rows 1 to 12, and no month is row 0. */
export function monthToRow(month: number | undefined): number {
  return month !== undefined && month >= 1 && month <= 12 ? month : 0;
}

export function rowToMonth(row: number): number | undefined {
  return row >= 1 && row <= 12 ? row : undefined;
}

/** The wheel row of a year; a year that is not in the list counts as no year. */
export function yearToRow(year: number | undefined, years: readonly number[]): number {
  const at = year === undefined ? -1 : years.indexOf(year);
  return at + 1;
}

export function rowToYear(row: number, years: readonly number[]): number | undefined {
  return row >= 1 ? years[row - 1] : undefined;
}
