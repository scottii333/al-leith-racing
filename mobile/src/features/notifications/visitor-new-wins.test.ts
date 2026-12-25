import { formatNumber } from '@/lib/format-number';

import { bellNumber, bellSpoken } from './bell-number';
import { buildVisitorNotices } from './notifications';
import { newWinSlugs, seenAfter, shownWinSlugs, VISITOR_WINS } from './visitor-new-wins';
import { noticeWinsOf } from './win-notice';
import { SNAPSHOT } from '@/lib/content/snapshot';

const slugs = ['a', 'b', 'c', 'd', 'e'];

describe('shownWinSlugs', () => {
  it('keeps the newest few, in the order the content sends them', () => {
    const wins = [...slugs, 'f', 'g'].map((slug) => ({ slug }));
    expect(shownWinSlugs(wins)).toEqual(slugs);
    expect(shownWinSlugs(wins)).toHaveLength(VISITOR_WINS);
  });

  it('lists the same wins, in the same order, as the bell page', () => {
    const page = buildVisitorNotices(noticeWinsOf(SNAPSHOT).slice(0, VISITOR_WINS)).map(
      (notice) => notice.key,
    );
    expect(shownWinSlugs(SNAPSHOT.wins).map((slug) => `win-${slug}`)).toEqual(page);
  });
});

describe('newWinSlugs', () => {
  it('on a fresh phone makes the newest three new, as the page always did', () => {
    expect(newWinSlugs(slugs, undefined)).toEqual(['a', 'b', 'c']);
    expect(newWinSlugs(['a'], undefined)).toEqual(['a']);
  });

  it('is nothing once every shown win was seen', () => {
    expect(newWinSlugs(slugs, slugs)).toEqual([]);
  });

  it('counts only the wins that arrived after the last visit', () => {
    expect(newWinSlugs(['n2', 'n1', ...slugs.slice(0, 3)], slugs)).toEqual(['n2', 'n1']);
  });

  it('is nothing when there are no wins', () => {
    expect(newWinSlugs([], undefined)).toEqual([]);
    expect(newWinSlugs([], slugs)).toEqual([]);
  });
});

describe('what stays seen', () => {
  const win = (slug: string) => ({ slug });
  // The server's list: one win newer than the app's built-in copy, and two beyond the five shown.
  const server = ['n1', 'a', 'b', 'c', 'd', 'e', 'f'].map(win);
  const builtIn = server.slice(1);
  const unseen = (wins: { slug: string }[], seen: string[]) =>
    newWinSlugs(shownWinSlugs(wins), seen);

  it('does not bring old wins back while only the built-in copy is there', () => {
    const seen = seenAfter(server, undefined);
    expect(unseen(builtIn, seen)).toEqual([]);
    expect(unseen(server, seenAfter(builtIn, seen))).toEqual([]);
  });

  it('counts only the really new win when it arrives after the page opened', () => {
    const seenAtOpen = seenAfter(builtIn, undefined);
    expect(unseen(builtIn, seenAtOpen)).toEqual([]);
    expect(unseen(server, seenAtOpen)).toEqual(['n1']);
  });

  it('does not make an old win new when a removal moves it into the five', () => {
    const without = server.filter((one) => one.slug !== 'b');
    expect(unseen(without, seenAfter(server, undefined))).toEqual([]);
  });

  it('keeps each win once', () => {
    expect(seenAfter([win('a'), win('b')], ['b', 'z'])).toEqual(['b', 'z', 'a']);
  });
});

describe('the bell number for the new wins', () => {
  it('is hidden at zero and shows the count with the same figures as the members bell', () => {
    expect(bellNumber(newWinSlugs(slugs, slugs).length, 'en')).toBeUndefined();
    expect(bellNumber(newWinSlugs(slugs, undefined).length, 'en')).toBe('3');
    expect(bellNumber(3, 'ar')).toBe(formatNumber(3, 'ar'));
    expect(bellSpoken(3, 'en')).toEqual({ key: 'notifications.unreadCount', count: '3' });
  });
});
