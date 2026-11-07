import { buildSamplePosts } from '@/features/members/sample-posts';
import { getUpcomingRaceDays } from '@/lib/data/race-days';
import { stableHorsesOf } from '@/lib/data/stable-horses';
import { getMember } from '@/lib/data/team';
import { getAllWins } from '@/lib/data/wins';

import { buildNotices } from './notifications';

const sources = {
  raceDays: getUpcomingRaceDays('2026-11-01'),
  myHorses: stableHorsesOf('burke'),
  posts: buildSamplePosts(getAllWins(), getMember, 50),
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
