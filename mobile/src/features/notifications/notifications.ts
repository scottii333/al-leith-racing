import type { FeedPost } from '@/features/members/sample-posts';
import type { RaceDay } from '@/lib/data/race-days';
import type { StableHorse } from '@/lib/data/stable-horses';
import type { TeamKey } from '@/lib/data/team';
import type { Win } from '@/lib/data/wins';

/** One line in Notifications. Each kind opens its own page. */
export type Notice =
  | { key: string; kind: 'raceDay'; day: RaceDay }
  | { key: string; kind: 'horseAdded'; horse: StableHorse }
  | { key: string; kind: 'newPost'; post: FeedPost }
  | { key: string; kind: 'newWin'; win: Win };

type NoticeSources = {
  raceDays: readonly RaceDay[];
  myHorses: readonly StableHorse[];
  posts: readonly FeedPost[];
  /** The signed-in trainer, so their own updates are left out. Owners and the admin have none. */
  me?: TeamKey;
};

const RACE_DAYS = 2;
const NEW_POSTS = 3;

/**
 * Notifications built only from real data until our server sends them: the next race days the
 * club added, the horses the admin gave you, and the newest posts by other people (not yours).
 */
export function buildNotices({ raceDays, myHorses, posts, me }: NoticeSources): Notice[] {
  const races = raceDays
    .slice(0, RACE_DAYS)
    .map((day): Notice => ({ key: `race-${day.date}-${day.venue}`, kind: 'raceDay', day }));
  const others = posts
    .filter((post) => post.author.key !== me)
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
 * Notifications for visitors who are not signed in: only the stable's wins, which are public.
 * Members' posts and horses never appear here. Pass the wins newest first.
 */
export function buildVisitorNotices(wins: readonly Win[]): Notice[] {
  return wins.map((win): Notice => ({ key: `win-${win.key}`, kind: 'newWin', win }));
}
