import { raceDayDate } from '@/features/races/race-text';
import { type Language, type MessageKey, translate, translateIfPresent } from '@/i18n';
import type { ServerNotice, ServerNoticeKind } from '@/lib/api/notifications';
import { getWin } from '@/lib/data/wins';

import type { NoticeWords } from './notifications';

type Say = (key: MessageKey, values?: Record<string, string>) => string;
type Words = (notice: ServerNotice, say: Say, language: Language) => NoticeWords;

// The update's own page; without its id, Updates. Notifications sits in the Updates tab, so a push keeps Back.
const updateHref = ({ updateId }: ServerNotice): NoticeWords['href'] =>
  updateId ? `/members/post/${encodeURIComponent(updateId)}` : '/members/home';

const updateWords: Words = (notice, say) => ({
  who: notice.actorName ?? say('notifications.club'),
  text: notice.horseName
    ? say(`notifications.${notice.kind as 'newPost'}`, { horse: notice.horseName })
    : say(`notifications.${notice.kind as 'newPost'}Plain`),
  href: updateHref(notice),
});

// A reply opens the update, where the comment and its replies are. It names no horse: the update may have none.
const replyWords: Words = (notice, say) => ({
  who: notice.actorName ?? say('notifications.club'),
  text: say('notifications.newReply'),
  href: updateHref(notice),
});

// The horse's own page; without its link, Horses, where owners and the admin see every horse.
const horseWords: Words = (notice, say) => ({
  who: notice.actorName ?? say('notifications.club'),
  text: say('notifications.horseAdded', { horse: notice.horseName ?? '' }),
  href: notice.horseSlug
    ? `/members/horse/${encodeURIComponent(notice.horseSlug)}`
    : '/members/(horses)/horses',
});

const winWords: Words = ({ win }, say, language) => {
  const who = say('notifications.club');
  if (!win) return { who, text: '', href: '/members/home' };
  const arabic = language === 'ar';
  return {
    who,
    text: say('notifications.newWin', {
      race: arabic ? win.raceAr : win.raceEn,
      venue: arabic ? win.venueAr : win.venueEn,
      horse: win.horse,
    }),
    // A win the app already holds opens its report; a newer one opens Updates.
    href: getWin(win.slug) ? `/win/${win.slug}` : '/members/home',
  };
};

// Lists are named with their tab: a plain /members/races would open Races inside Updates, without Back.
const raceDayWords: Words = ({ raceDay }, say, language) => {
  if (!raceDay) return { who: say('notifications.club'), text: '', href: '/members/(races)/races' };
  const venue = translateIfPresent(language, `races.venueNames.${raceDay.venue}`);
  return {
    who: say('notifications.club'),
    text: say('notifications.raceDay', {
      venue: venue ?? raceDay.venue,
      date: raceDayDate(raceDay, language, true),
    }),
    href: '/members/(races)/races',
  };
};

// The race's own page; without its id, Races, where owners and the admin see every trainer's races.
const raceAddedWords: Words = ({ actorName, raceEntry }, say, language) => {
  const who = actorName ?? say('notifications.club');
  if (!raceEntry) return { who, text: '', href: '/members/(races)/races' };
  return {
    who,
    text: say('notifications.raceAdded', {
      horse: raceEntry.horse,
      race: raceEntry.race,
      racecourse: raceEntry.racecourse,
      date: raceDayDate(raceEntry, language, true),
    }),
    href: raceEntry.id
      ? `/members/race/${encodeURIComponent(raceEntry.id)}`
      : '/members/(races)/races',
  };
};

/** Where a report notification opens: the report itself, or the admin's Account tab without its id. */
export const reportHref = (id?: string): NoticeWords['href'] =>
  id ? `/members/admin-report/${encodeURIComponent(id)}` : '/members/(account)/account';

// The system admin may see who reported; nobody else gets this notification (decision 0075).
const reportWords: Words = ({ actorName, report }, say) => ({
  who: actorName ?? say('notifications.club'),
  text: report ? say(`notifications.newReport.${report.kind}`) : '',
  href: reportHref(report?.id),
});

const WORDS: Record<ServerNoticeKind, Words> = {
  newPost: updateWords,
  postLiked: updateWords,
  newComment: updateWords,
  newReply: replyWords,
  horseAdded: horseWords,
  newWin: winWords,
  raceDay: raceDayWords,
  raceAdded: raceAddedWords,
  newReport: reportWords,
};

/** The words of a notification from our server and the page it opens. */
export function serverNoticeWords(notice: ServerNotice, language: Language): NoticeWords {
  const say: Say = (key, values) => translate(language, key, values);
  return WORDS[notice.kind](notice, say, language);
}
