import type { Href } from 'expo-router';

import type { FeedPost } from '@/features/members/feed-post';
import { raceDayDate } from '@/features/races/race-text';
import { type Language, type MessageKey, translate } from '@/i18n';
import type { ServerNotice } from '@/lib/api/notifications';
import type { RaceDay } from '@/lib/data/race-days';
import type { StableHorse } from '@/lib/data/stable-horses';

import { type NoticeWin, newWinWords } from './win-notice';

/**
 * One line of the app's own notifications: visitors' wins, and the test screen's samples. Members'
 * notifications come from our server instead (`ServerNotice`).
 */
export type Notice =
  | { key: string; kind: 'raceDay'; day: RaceDay }
  | { key: string; kind: 'horseAdded'; horse: StableHorse }
  | { key: string; kind: 'newPost'; post: FeedPost }
  | { key: string; kind: 'newWin'; win: NoticeWin }
  | { key: string; kind: 'postLiked'; post: FeedPost; by: NoticeActor }
  | { key: string; kind: 'newComment'; post: FeedPost; by: NoticeActor };

/** Who liked or commented, in the test screen's samples: a name is all the words need. */
export type NoticeActor = { name: string };

type ClubNotice = Extract<Notice, { kind: 'raceDay' | 'horseAdded' | 'newWin' }>;
type PostNotice = Extract<Notice, { kind: 'newPost' | 'postLiked' | 'newComment' }>;

/** Who did it, what happened, and the page it opens. */
export type NoticeWords = { who: string; text: string; href: Extract<Href, string> };

/**
 * Notifications for visitors: only the stable's wins, which are public, so members' posts and
 * horses never appear. Pass the wins newest first.
 */
export function buildVisitorNotices(wins: readonly NoticeWin[]): Notice[] {
  return wins.map((win): Notice => ({ key: `win-${win.slug}`, kind: 'newWin', win }));
}

/**
 * The words of a notice and the page it opens. The Notifications list and the phone's lock screen
 * both use this, so they always say the same thing.
 */
export function noticeWords(notice: Notice, language: Language): NoticeWords {
  return notice.kind === 'raceDay' || notice.kind === 'horseAdded' || notice.kind === 'newWin'
    ? clubWords(notice, language)
    : postWords(notice, language);
}

/** News from the club itself. */
function clubWords(notice: ClubNotice, language: Language): NoticeWords {
  const t = (key: MessageKey, values?: Record<string, string>) => translate(language, key, values);
  const who = t('notifications.club');
  switch (notice.kind) {
    case 'raceDay':
      return {
        who,
        text: t('notifications.raceDay', {
          venue: t(`races.venueNames.${notice.day.venue}`),
          date: raceDayDate(notice.day, language, true),
        }),
        href: '/members/races',
      };
    case 'horseAdded':
      return {
        who,
        text: t('notifications.horseAdded', { horse: notice.horse.name }),
        href: `/members/horse/${notice.horse.key}`,
      };
    case 'newWin':
      // Visitors and the test screen only name wins the app holds, so the report always opens.
      return newWinWords(notice.win, language, () => true);
  }
}

/** A trainer's update, or someone liking or commenting on yours. */
function postWords(notice: PostNotice, language: Language): NoticeWords {
  const { post } = notice;
  const who = notice.kind === 'newPost' ? post.author.name : notice.by.name;
  const say = (key: 'newPost' | 'postLiked' | 'newComment') =>
    post.horse
      ? translate(language, `notifications.${key}`, { horse: post.horse })
      : translate(language, `notifications.${key}Plain`);
  switch (notice.kind) {
    case 'newPost':
      return {
        who,
        text: say('newPost'),
        href: `/members/post/${post.key}`,
      };
    case 'postLiked':
      return {
        who,
        text: say('postLiked'),
        href: `/members/likes/${post.key}`,
      };
    case 'newComment':
      return {
        who,
        text: say('newComment'),
        href: `/members/comments/${post.key}`,
      };
  }
}

/**
 * Whether a member's row still shows as new: it was new when the list opened, or is new on our
 * server, and the person has not opened it since. An opened row never turns new again, even when
 * our server was not told it was read.
 */
export function isNewRow(
  notice: Pick<ServerNotice, 'id' | 'unread'>,
  shownNew: ReadonlySet<string>,
  opened: ReadonlySet<string>,
): boolean {
  return (shownNew.has(notice.id) || notice.unread) && !opened.has(notice.id);
}

/** The rows the list has shown: those under New, and every row it has shown at all. */
export type ShownRows = { fresh: ReadonlySet<string>; known: ReadonlySet<string> };

type RowState = Pick<ServerNotice, 'id' | 'unread'>;

/** The rows of the first answer: the unread ones are New. */
export function firstShown(notices: readonly RowState[]): ShownRows {
  return {
    fresh: new Set(notices.filter((notice) => notice.unread).map((notice) => notice.id)),
    known: new Set(notices.map((notice) => notice.id)),
  };
}

/** How many rows at the top are ones the list has not shown before (the list is newest first). */
function arrivedAtTop(known: ReadonlySet<string>, notices: readonly RowState[]): number {
  const firstKnown = notices.findIndex((notice) => known.has(notice.id));
  if (firstKnown !== -1) return firstKnown;
  // With nothing shown before, every row is an arrival; with none left in common, none is.
  return known.size === 0 ? notices.length : 0;
}

/**
 * Adds the rows that arrived (after a pull down, or on coming back to the app) to the ones under
 * New, also a row that arrived already marked read, since the person never saw it. The same object
 * comes back when nothing changed, so the screen does not draw again.
 */
export function withArrivals(shown: ShownRows, notices: readonly RowState[]): ShownRows {
  const top = arrivedAtTop(shown.known, notices);
  const arrived = notices.filter(
    (notice, index) => index < top || (notice.unread && !shown.fresh.has(notice.id)),
  );
  const unseenIds = notices.filter((notice) => !shown.known.has(notice.id));
  if (arrived.length === 0 && unseenIds.length === 0) return shown;
  return {
    fresh: new Set([...shown.fresh, ...arrived.map((notice) => notice.id)]),
    known: new Set([...shown.known, ...unseenIds.map((notice) => notice.id)]),
  };
}
