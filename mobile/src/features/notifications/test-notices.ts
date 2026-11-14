import type { FeedPost } from '@/features/members/sample-posts';
import type { Language } from '@/i18n';
import type { RaceDay } from '@/lib/data/race-days';
import type { StableHorse } from '@/lib/data/stable-horses';
import type { TeamMember } from '@/lib/data/team';
import type { Win } from '@/lib/data/wins';
import type { LocalNotice } from '@/lib/notifications';

import { type Notice, noticeWords } from './notifications';

type TestSources = {
  /** Newest first. */
  wins: readonly Win[];
  /** Soonest first. */
  raceDays: readonly RaceDay[];
  horses: readonly StableHorse[];
  posts: readonly FeedPost[];
  team: readonly TeamMember[];
};

/**
 * One notice of each kind, from the app's real data, for the development-only test screen: a win,
 * a race day, a trainer's update, a horse added, a like and a comment on that update.
 */
export function buildTestNotices({ wins, raceDays, horses, posts, team }: TestSources): Notice[] {
  const [win] = wins;
  const [day] = raceDays;
  const [horse] = horses;
  const [post] = posts;
  // Someone other than the update's own trainer likes it and comments on it.
  const by = post ? team.find((member) => member.key !== post.author.key) : undefined;
  return [
    win && { key: 'test-win', kind: 'newWin' as const, win },
    day && { key: 'test-race-day', kind: 'raceDay' as const, day },
    post && { key: 'test-post', kind: 'newPost' as const, post },
    horse && { key: 'test-horse', kind: 'horseAdded' as const, horse },
    post && by && { key: 'test-like', kind: 'postLiked' as const, post, by },
    post && by && { key: 'test-comment', kind: 'newComment' as const, post, by },
  ].filter((notice): notice is Notice => Boolean(notice));
}

/**
 * What the phone shows: who it is from as the title, the Notifications list's sentence as the body
 * (starting with a capital), and the same page a tap on the list's row opens.
 */
export function toLocalNotice(notice: Notice, language: Language): LocalNotice {
  const { who, text, href } = noticeWords(notice, language);
  const body = text.charAt(0).toLocaleUpperCase(language) + text.slice(1);
  return { title: who, body, path: href };
}
