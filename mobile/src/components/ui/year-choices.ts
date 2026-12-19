/** Every year from the oldest to the newest, oldest first, as the wheel shows them. */
export function yearChoices(minYear: number, maxYear: number): number[] {
  const count = Math.max(0, maxYear - minYear + 1);
  return Array.from({ length: count }, (_, step) => minYear + step);
}

/** The year the wheel lands on at the first tap: three years back, as on the canvas, kept in range. */
export function startYear(minYear: number, maxYear: number): number {
  return Math.min(maxYear, Math.max(minYear, maxYear - 3));
}
