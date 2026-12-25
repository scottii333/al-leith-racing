import type { MessageKey } from '@/i18n';
import { isNewsRace } from '@/lib/data/race-days';

/** What the Add question says: the app's copy of our server's rule, used for these words only. */
export function addAskWords(raceDate: string, now: Date = new Date()): MessageKey {
  return `adminContent.wins.addAsk.${isNewsRace(raceDate, now) ? 'text' : 'textOldRace'}`;
}
