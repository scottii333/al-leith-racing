import type { FeedPost } from '@/features/members/feed-post';
import { translate } from '@/i18n';
import { getUpcomingRaceDays } from '@/lib/data/race-days';
import { SNAPSHOT } from '@/lib/content/snapshot';
import { nameAfterThe } from '@/lib/name-after-the';

import {
  buildVisitorNotices,
  firstShown,
  isNewRow,
  noticeWords,
  withArrivals,
} from './notifications';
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

describe('noticeWords', () => {
  const by = { name: 'Doug Watson' };

  it("names the trainer's account and the horse, and opens the update", () => {
    const words = noticeWords({ key: 'p', kind: 'newPost', post }, 'en');
    expect(words.who).toBe('Karl Burke');
    expect(words.text).toBe(`posted an update about ${post.horse}.`);
    expect(words.href).toBe(`/members/post/${post.key}`);
  });

  it('says who liked your update and opens the likes', () => {
    const words = noticeWords({ key: 'l', kind: 'postLiked', post, by }, 'en');
    expect(words.who).toBe('Doug Watson');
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
  const wins = noticeWinsOf(SNAPSHOT).slice(0, 5);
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

  it.each(['en', 'ar'] as const)(
    'says each win with its race, racecourse and horse, in %s',
    (language) => {
      notices.forEach((notice, index) => {
        const win = SNAPSHOT.wins[index]!;
        const arabic = language === 'ar';
        expect(noticeWords(notice, language)).toEqual({
          who: translate(language, 'notifications.club'),
          text: translate(language, 'notifications.newWin', {
            race: arabic ? win.raceNameAr : nameAfterThe(win.raceNameEn),
            venue: arabic ? win.racecourseAr : win.racecourseEn,
            horse: SNAPSHOT.horses.find((horse) => horse.id === win.horseId)?.name ?? '',
          }),
          href: `/win/${win.slug}`,
        });
      });
    },
  );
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

const row = (id: string, unread = false) => ({ id, unread });

describe('firstShown', () => {
  it('puts the unread rows under New and remembers every row', () => {
    const shown = firstShown([row('a', true), row('b')]);
    expect([...shown.fresh]).toEqual(['a']);
    expect([...shown.known]).toEqual(['a', 'b']);
  });
});

describe('withArrivals', () => {
  it('keeps a row that was new under New, even after our server marks it read', () => {
    const shown = firstShown([row('a', true)]);
    const next = withArrivals(shown, [row('a')]);
    expect(next).toBe(shown);
    expect([...next.fresh]).toEqual(['a']);
  });

  it('adds a row that arrived unread, for example after a pull down', () => {
    const next = withArrivals(firstShown([row('a')]), [row('b', true), row('a')]);
    expect([...next.fresh]).toEqual(['b']);
    expect([...next.known]).toEqual(['a', 'b']);
  });

  it('adds a row that arrived already marked read, since the person never saw it', () => {
    const next = withArrivals(firstShown([row('a')]), [row('c'), row('b'), row('a')]);
    expect([...next.fresh]).toEqual(['c', 'b']);
  });

  it('does not make an older row new when it slides into the list', () => {
    const next = withArrivals(firstShown([row('a'), row('b')]), [row('a'), row('b'), row('z')]);
    expect([...next.fresh]).toEqual([]);
    expect([...next.known]).toEqual(['a', 'b', 'z']);
  });

  it('shows every row of a list that was empty before as new', () => {
    const next = withArrivals(firstShown([]), [row('a'), row('b')]);
    expect([...next.fresh]).toEqual(['a', 'b']);
  });

  it('adds only the unread ones when no earlier row is left in the answer', () => {
    const next = withArrivals(firstShown([row('a')]), [row('x', true), row('y')]);
    expect([...next.fresh]).toEqual(['x']);
  });

  it('gives back the same object when nothing changed', () => {
    const shown = firstShown([row('a', true), row('b')]);
    expect(withArrivals(shown, [row('a', true), row('b')])).toBe(shown);
  });
});
