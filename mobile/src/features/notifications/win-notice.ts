import type { ServerNotice } from '@/lib/api/notifications';
import { type Language, translate } from '@/i18n';
import type { Content } from '@/lib/content/types';
import { nameAfterThe } from '@/lib/name-after-the';

import type { NoticeWords } from './notifications';

/** The win a "new win" notification names, with its words in both languages. */
export type NoticeWin = NonNullable<ServerNotice['win']>;

/** The wins of the public content as notification wins, newest first as our server sends them. */
export function noticeWinsOf(content: Content): NoticeWin[] {
  const horses = new Map(content.horses.map((horse) => [horse.id, horse.name]));
  return content.wins.map((win) => ({
    raceEn: win.raceNameEn,
    raceAr: win.raceNameAr,
    venueEn: win.racecourseEn,
    venueAr: win.racecourseAr,
    horse: horses.get(win.horseId) ?? '',
    slug: win.slug,
  }));
}

/**
 * "Won the race at the racecourse with the horse." It opens the report when the app holds the win,
 * and Updates otherwise (a newer win than the app's copy), so no link goes nowhere.
 */
export function newWinWords(
  win: NoticeWin,
  language: Language,
  holdsWin: (slug: string) => boolean,
): NoticeWords {
  const arabic = language === 'ar';
  return {
    who: translate(language, 'notifications.club'),
    text: translate(language, 'notifications.newWin', {
      // The Arabic sentence says no "the", so it keeps the race's whole name.
      race: arabic ? win.raceAr : nameAfterThe(win.raceEn),
      venue: arabic ? win.venueAr : win.venueEn,
      horse: win.horse,
    }),
    href: holdsWin(win.slug) ? `/win/${win.slug}` : '/members/home',
  };
}
