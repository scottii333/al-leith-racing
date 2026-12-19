import type { Href } from 'expo-router';

import type { FeedPost } from '@/features/members/feed-post';
import { raceDayDate } from '@/features/races/race-text';
import { type Language, type MessageKey, translate } from '@/i18n';
import type { ServerNotice } from '@/lib/api/notifications';
import type { RaceDay } from '@/lib/data/race-days';
import type { StableHorse } from '@/lib/data/stable-horses';
import type { TeamMember } from '@/lib/data/team';
import type { Win } from '@/lib/data/wins';

/**
 * One line of the app's own notifications: visitors' wins, and the test screen's samples. Members'
 * notifications come from our server instead (`ServerNotice`).
 */
export type Notice =
  | { key: string; kind: 'raceDay'; day: RaceDay }
  | { key: string; kind: 'horseAdded'; horse: StableHorse }
  | { key: string; kind: 'newPost'; post: FeedPost }
  | { key: string; kind: 'newWin'; win: Win }
  | { key: string; kind: 'postLiked'; post: FeedPost; by: TeamMember }
  | { key: string; kind: 'newComment'; post: FeedPost; by: TeamMember };

type ClubNotice = Extract<Notice, { kind: 'raceDay' | 'horseAdded' | 'newWin' }>;
type PostNotice = Extract<Notice, { kind: 'newPost' | 'postLiked' | 'newComment' }>;

/** Who did it, what happened, and the page it opens. */
export type NoticeWords = { who: string; text: string; href: Extract<Href, string> };

/**
 * Notifications for visitors: only the stable's wins, which are public, so members' posts and
 * horses never appear. Pass the wins newest first.
 */
export function buildVisitorNotices(wins: readonly Win[]): Notice[] {
  return wins.map((win): Notice => ({ key: `win-${win.key}`, kind: 'newWin', win }));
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
      return {
        who,
        text: t('notifications.newWin', {
          race: t(`wins.${notice.win.key}.race`),
          venue: t(`wins.${notice.win.key}.venue`),
          horse: notice.win.horse,
        }),
        href: `/win/${notice.win.key}`,
      };
  }
}

/** A trainer's update, or someone liking or commenting on yours. */
function postWords(notice: PostNotice, language: Language): NoticeWords {
  const { post } = notice;
  const who =
    notice.kind === 'newPost'
      ? post.author.name
      : translate(language, `team.members.${notice.by.key}.name`);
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

/**
 * Adds the rows that arrived new, for example after a pull down, to the ones kept under New. The
 * same set comes back when nothing was added, so the screen does not draw again.
 */
export function withNewlyUnread(
  shownNew: ReadonlySet<string>,
  notices: readonly Pick<ServerNotice, 'id' | 'unread'>[],
): ReadonlySet<string> {
  const arrived = notices.filter((notice) => notice.unread && !shownNew.has(notice.id));
  if (arrived.length === 0) return shownNew;
  return new Set([...shownNew, ...arrived.map((notice) => notice.id)]);
}
