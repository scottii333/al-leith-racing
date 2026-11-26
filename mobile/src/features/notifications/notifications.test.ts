import { getAllPosts } from '@/features/post/all-posts';
import { translate } from '@/i18n';
import { getUpcomingRaceDays } from '@/lib/data/race-days';
import { stableHorsesOf } from '@/lib/data/stable-horses';
import { getTeam } from '@/lib/data/team';
import { getLatestWins } from '@/lib/data/wins';

import { buildNotices, buildVisitorNotices, noticeWords } from './notifications';

const sources = {
  raceDays: getUpcomingRaceDays('2026-11-01'),
  myHorses: stableHorsesOf('burke'),
  posts: getAllPosts(),
  me: 'burke' as const,
};

describe('buildNotices', () => {
  const notices = buildNotices(sources);

  it('starts with the next two race days, then your horses', () => {
    expect(notices.slice(0, 2).every((notice) => notice.kind === 'raceDay')).toBe(true);
    expect(notices.filter((notice) => notice.kind === 'horseAdded')).toHaveLength(4);
    expect(notices.at(-1)?.kind).toBe('horseAdded');
  });

  it("never tells a trainer about updates: not their own, and not other trainers' (R3, R10)", () => {
    expect(notices.some((notice) => notice.kind === 'newPost')).toBe(false);
  });

  it('tells owners and the admin about the newest updates', () => {
    const forOwner = buildNotices({ ...sources, myHorses: [], me: undefined });
    expect(forOwner.filter((notice) => notice.kind === 'newPost').length).toBeGreaterThan(0);
  });

  it('gives every notice its own key', () => {
    const keys = notices.map((notice) => notice.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe('noticeWords', () => {
  const post = getAllPosts()[0]!;
  const by = getTeam().find((member) => member.key !== post.author.key)!;

  it('names the trainer and the horse, and opens the update', () => {
    const words = noticeWords({ key: 'p', kind: 'newPost', post }, 'en');
    expect(words.text).toBe(`posted an update about ${post.horse}.`);
    expect(words.href).toBe(`/members/post/${post.key}`);
  });

  it('says who liked your update and opens the likes', () => {
    const words = noticeWords({ key: 'l', kind: 'postLiked', post, by }, 'en');
    expect(words.who).toBe(translate('en', `team.members.${by.key}.name`));
    expect(words.text).toBe(`liked your update about ${post.horse}.`);
    expect(words.href).toBe(`/members/likes/${post.key}`);
  });

  it('says who commented and opens the comments', () => {
    const words = noticeWords({ key: 'c', kind: 'newComment', post, by }, 'ar');
    expect(words.text).toBe(`علّق على تحديثك عن ${post.horse}.`);
    expect(words.href).toBe(`/members/comments/${post.key}`);
  });

  it('signs club news with the club’s name and opens the race day list', () => {
    const day = getUpcomingRaceDays('')[0]!;
    const words = noticeWords({ key: 'r', kind: 'raceDay', day }, 'en');
    expect(words.who).toBe('Al Leith Racing');
    expect(words.href).toBe('/members/races');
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
