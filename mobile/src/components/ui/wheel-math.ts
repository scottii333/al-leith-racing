/** Which row sits under the middle band for a scroll position, kept inside the list. */
export function nearestRow(offset: number, rowHeight: number, rowCount: number): number {
  const row = Math.round(offset / rowHeight);
  return Math.min(Math.max(0, row), Math.max(0, rowCount - 1));
}

/** Where to scroll to put a row under the middle band. */
export function offsetOfRow(row: number, rowHeight: number): number {
  return row * rowHeight;
}

/** The words of a wheel row fade and shrink the further they are from the middle, as on the canvas. */
const LOOK = [
  { fontSize: 20, opacity: 1 },
  { fontSize: 18, opacity: 0.5 },
  { fontSize: 15.5, opacity: 0.28 },
  { fontSize: 14, opacity: 0.12 },
] as const;

export function rowLook(distance: number): { fontSize: number; opacity: number } {
  return LOOK[Math.min(Math.abs(distance), LOOK.length - 1)] ?? LOOK[0];
}

/** Two digits, such as 07, for the hour and minute wheels. */
export function twoDigits(value: number): string {
  return String(value).padStart(2, '0');
}

/** The same day with a new hour and minute, for the time wheels. */
export function withTime(day: Date, hours: number, minutes: number): Date {
  const next = new Date(day);
  next.setHours(hours, minutes, 0, 0);
  return next;
}
