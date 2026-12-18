import type { FeedPost } from '@/features/members/feed-post';
import { translate } from '@/i18n';
import { getUpcomingRaceDays } from '@/lib/data/race-days';
import { getTeam } from '@/lib/data/team';
import { getLatestWins } from '@/lib/data/wins';

import { buildVisitorNotices, isNewRow, noticeWords, withNewlyUnread } from './notifications';

const post: FeedPost = {
  key: '01900000-0000-7000-8000-0000000000a1',
  createdAt: '2026-12-16T09:30:00.000Z',
  author: { id: 'acct-karl', name: 'Karl Burke' },
  horse: 'Miss Yechance',
  media: [],
  likes: { count: 0, mine: false },
  comments: 0,
};

describe('noticeWords', () => {
  const by = getTeam()[0]!;

  it("names the trainer's account and the horse, and opens the update", () => {
    const words = noticeWords({ key: 'p', kind: 'newPost', post }, 'en');
    expect(words.who).toBe('Karl Burke');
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

describe('isNewRow', () => {
  const none = new Set<string>();

  it('keeps a row that was new when the list opened, even after our server marks it read', () => {
    expect(isNewRow({ id: 'a', unread: false }, new Set(['a']), none)).toBe(true);
  });

  it('shows a row that is new on our server and was not new when the list opened', () => {
    expect(isNewRow({ id: 'a', unread: true }, none, none)).toBe(true);
  });

  it('shows a row that is read and was not new as plain', () => {
    expect(isNewRow({ id: 'a', unread: false }, none, none)).toBe(false);
  });

  it('loses the highlight of a row the person opened, whichever way it was new', () => {
    const opened = new Set(['a']);
    expect(isNewRow({ id: 'a', unread: false }, new Set(['a']), opened)).toBe(false);
    expect(isNewRow({ id: 'a', unread: true }, none, opened)).toBe(false);
  });

  it('leaves the other rows as they were when one is opened', () => {
    expect(isNewRow({ id: 'b', unread: false }, new Set(['a', 'b']), new Set(['a']))).toBe(true);
  });
});

describe('withNewlyUnread', () => {
  it('keeps a row that arrived new under New, even after our server marks it read', () => {
    const kept = withNewlyUnread(new Set(['a']), [
      { id: 'a', unread: false },
      { id: 'b', unread: true },
    ]);
    expect([...kept]).toEqual(['a', 'b']);
  });

  it('gives back the same set when no new row arrived', () => {
    const shown = new Set(['a']);
    expect(withNewlyUnread(shown, [{ id: 'a', unread: true }])).toBe(shown);
    expect(withNewlyUnread(shown, [{ id: 'c', unread: false }])).toBe(shown);
  });

  it('starts from nothing for the first list', () => {
    expect([...withNewlyUnread(new Set(), [{ id: 'a', unread: true }])]).toEqual(['a']);
  });
});
