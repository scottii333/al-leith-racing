import { getAllPosts } from '@/features/post/all-posts';
import { getUpcomingRaceDays } from '@/lib/data/race-days';
import { stableHorsesOf } from '@/lib/data/stable-horses';
import { getLatestWins } from '@/lib/data/wins';

import { buildNotices, buildVisitorNotices } from './notifications';

const sources = {
  raceDays: getUpcomingRaceDays('2026-11-01'),
  myHorses: stableHorsesOf('burke'),
  posts: getAllPosts(),
  me: 'burke' as const,
};

describe('buildNotices', () => {
  const notices = buildNotices(sources);

  it('starts with the next two race days, then new posts, then your horses', () => {
    expect(notices.slice(0, 2).every((notice) => notice.kind === 'raceDay')).toBe(true);
    expect(notices.filter((notice) => notice.kind === 'horseAdded')).toHaveLength(4);
    expect(notices.at(-1)?.kind).toBe('horseAdded');
  });

  it('never tells you about your own posts', () => {
    const posts = notices.flatMap((notice) => (notice.kind === 'newPost' ? [notice.post] : []));
    expect(posts.length).toBeGreaterThan(0);
    expect(posts.every((post) => post.author.key !== 'burke')).toBe(true);
  });

  it('gives every notice its own key', () => {
    const keys = notices.map((notice) => notice.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe('buildVisitorNotices', () => {
  const wins = getLatestWins(5);
  const notices = buildVisitorNotices(wins);

  it('shows only wins, so members-only posts and horses never reach visitors', () => {
    expect(notices).toHaveLength(5);
    expect(notices.every((notice) => notice.kind === 'newWin')).toBe(true);
  });

  it('keeps the newest win first', () => {
    expect(notices[0]).toMatchObject({ kind: 'newWin', win: wins[0] });
  });

  it('gives every notice its own key', () => {
    const keys = notices.map((notice) => notice.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
