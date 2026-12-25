import type { MessageKey } from '@/i18n';
import { todayIso } from '@/lib/data/race-days';

// The same number of days our server keeps (backend/src/content/wins/win-news.ts, spec R40).
const NEWS_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

/** What the Add question says: the app's copy of our server's rule, used for these words only. */
export function addAskWords(raceDate: string, now: Date = new Date()): MessageKey {
  const oldest = todayIso(new Date(now.getTime() - NEWS_DAYS * DAY_MS));
  return `adminContent.wins.addAsk.${raceDate >= oldest ? 'text' : 'textOldRace'}`;
}
