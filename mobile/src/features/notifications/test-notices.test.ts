import type { FeedPost } from '@/features/members/feed-post';
import { getUpcomingRaceDays } from '@/lib/data/race-days';
import { buildPublicViews } from '@/features/public-content/public-views';
import { buildListedHorses } from '@/features/public-content/listed-horses';
import { SNAPSHOT } from '@/lib/content/snapshot';
import { inAppPath } from '@/lib/notifications/in-app-path';

import { noticeWords } from './notifications';
import { buildTestNotices, toLocalNotice } from './test-notices';
import { noticeWinsOf } from './win-notice';

const post: FeedPost = {
  key: '01900000-0000-7000-8000-0000000000a1',
  createdAt: '2026-12-16T09:30:00.000Z',
  author: { id: 'acct-karl', name: 'Karl Burke' },
  horse: 'Miss Yechance',
  media: [],
  likes: { count: 0, mine: false },
  comments: 0,
};

const sources = {
  wins: noticeWinsOf(SNAPSHOT).slice(0, 1),
  raceDays: getUpcomingRaceDays(''),
  horses: buildListedHorses(SNAPSHOT, buildPublicViews(SNAPSHOT, 'en').wins),
  posts: [post],
  team: [{ name: 'Doug Watson' }],
};

describe('buildTestNotices', () => {
  const notices = buildTestNotices(sources);

  it('makes one notice of each kind, in the order of the test screen', () => {
    expect(notices.map((notice) => notice.kind)).toEqual([
      'newWin',
      'raceDay',
      'newPost',
      'horseAdded',
      'postLiked',
      'newComment',
    ]);
  });

  it('has the like and the comment come from a Team page trainer, never the update’s account', () => {
    for (const notice of notices) {
      if (notice.kind === 'postLiked' || notice.kind === 'newComment') {
        expect(notice.by.name).not.toBe(notice.post.author.name);
      }
    }
  });

  it('leaves out a kind when there is no data for it', () => {
    const fewer = buildTestNotices({ ...sources, wins: [], posts: [] });
    expect(fewer.map((notice) => notice.kind)).toEqual(['raceDay', 'horseAdded']);
  });
});

describe('toLocalNotice', () => {
  const notices = buildTestNotices(sources);

  it('is titled with who it is from and says the Notifications list’s sentence, in both languages', () => {
    for (const language of ['en', 'ar'] as const) {
      for (const notice of notices) {
        const { who, text } = noticeWords(notice, language);
        const local = toLocalNotice(notice, language);
        expect(local.title).toBe(who);
        expect(local.body.toLowerCase()).toBe(text.toLowerCase());
      }
    }
  });

  it('starts the sentence with a capital letter', () => {
    const local = toLocalNotice({ key: 'p', kind: 'newPost', post }, 'en');
    expect(local.body).toBe(`Posted an update about ${post.horse}.`);
    const club = toLocalNotice(notices[0]!, 'en');
    expect(club.title).toBe('Al Leith Racing');
    expect(club.body).toMatch(/^Won the /);
  });

  it('keeps Arabic as it is, since Arabic has no capital letters', () => {
    const local = toLocalNotice({ key: 'p', kind: 'newPost', post }, 'ar');
    expect(local.body).toBe(noticeWords({ key: 'p', kind: 'newPost', post }, 'ar').text);
  });

  it('never leaves a {name} unfilled', () => {
    for (const notice of notices) {
      for (const language of ['en', 'ar'] as const) {
        const { title, body } = toLocalNotice(notice, language);
        expect(`${title} ${body}`).not.toMatch(/[{}]/);
      }
    }
  });

  it('opens a page of the app that a tap is allowed to open', () => {
    for (const notice of notices) {
      const { path } = toLocalNotice(notice, 'en');
      expect(inAppPath(path)).toBe(path);
    }
  });
});
