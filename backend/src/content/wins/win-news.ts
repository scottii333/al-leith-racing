import { uaeToday } from '../../common/uae-date.js';

const NEWS_DAYS = 14;

// The admin also types in past wins, which must not buzz anyone's phone, so only a recent race is news (spec R40).
export function isWinNews(raceDate: string, now = new Date()): boolean {
  const oldest = new Date(`${uaeToday(now)}T00:00:00Z`);
  oldest.setUTCDate(oldest.getUTCDate() - NEWS_DAYS);
  return raceDate >= oldest.toISOString().slice(0, 10);
}
