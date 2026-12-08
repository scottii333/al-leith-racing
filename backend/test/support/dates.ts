import { uaeToday } from '../../src/common/uae-date.js';

// A date counted from today in the UAE, as "YYYY-MM-DD".
export function daysFromToday(days: number): string {
  const date = new Date(`${uaeToday()}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
