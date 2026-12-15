import type { Href } from 'expo-router';

import type { FeedPost } from '@/features/members/sample-posts';
import { raceDayDate } from '@/features/races/race-text';
import { type Language, type MessageKey, translate } from '@/i18n';
import type { RaceDay } from '@/lib/data/race-days';
import type { StableHorse } from '@/lib/data/stable-horses';
import type { TeamMember } from '@/lib/data/team';
import type { Win } from '@/lib/data/wins';

/**
 * One line in Notifications, and the page it opens. Likes and comments on your update (`by` is who
 * did it) need our server, so for now only the test screen makes them.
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

type NoticeSources = {
  raceDays: readonly RaceDay[];
  myHorses: readonly StableHorse[];
  posts: readonly FeedPost[];
  /** The signed-in trainer's account id, so their own updates are left out. Owners and the admin have none. */
  me?: string;
};

const RACE_DAYS = 2;
const NEW_POSTS = 3;

/**
 * Notifications built only from real data until our server sends them: the next race days, the
 * horses given to you and, for owners and the admin, the newest updates (rules R3 and R10).
 */
export function buildNotices({ raceDays, myHorses, posts, me }: NoticeSources): Notice[] {
  const races = raceDays
    .slice(0, RACE_DAYS)
    .map((day): Notice => ({ key: `race-${day.date}-${day.venue}`, kind: 'raceDay', day }));
  // A trainer sees only their own updates and is never told about those, so trainers get none.
  const others = (me ? [] : posts)
    .slice(0, NEW_POSTS)
    .map((post): Notice => ({ key: `post-${post.key}`, kind: 'newPost', post }));
  const horses = myHorses.map((horse): Notice => ({
    key: `horse-${horse.key}`,
    kind: 'horseAdded',
    horse,
  }));
  return [...races, ...others, ...horses];
}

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
  const person = notice.kind === 'newPost' ? post.author : notice.by;
  const who = translate(language, `team.members.${person.key}.name`);
  const horse = { horse: post.horse };
  switch (notice.kind) {
    case 'newPost':
      return {
        who,
        text: translate(language, 'notifications.newPost', horse),
        href: `/members/post/${post.key}`,
      };
    case 'postLiked':
      return {
        who,
        text: translate(language, 'notifications.postLiked', horse),
        href: `/members/likes/${post.key}`,
      };
    case 'newComment':
      return {
        who,
        text: translate(language, 'notifications.newComment', horse),
        href: `/members/comments/${post.key}`,
      };
  }
}
