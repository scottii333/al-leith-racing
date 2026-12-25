import { formatNumber } from '@/lib/format-number';

import { bellNumber, bellSpoken } from './bell-number';
import { buildVisitorNotices } from './notifications';
import { newWinSlugs, seenAfter, shownWins, VISITOR_WINS } from './visitor-new-wins';
import { noticeWinsOf } from './win-notice';
import { SNAPSHOT } from '@/lib/content/snapshot';

const slugs = ['a', 'b', 'c', 'd', 'e'];
const now = new Date('2026-12-26T08:00:00Z');
// A race of a few days ago, unless a day is given: only a recent race is news.
const win = (slug: string, raceDate = '2026-12-20') => ({ slug, raceDate });
const wins = slugs.map((slug) => win(slug));

describe('shownWins', () => {
  it('keeps the newest few, in the order the content sends them', () => {
    const more = [...slugs, 'f', 'g'].map((slug) => win(slug));
    expect(shownWins(more).map((one) => one.slug)).toEqual(slugs);
    expect(shownWins(more)).toHaveLength(VISITOR_WINS);
  });

  it('lists the same wins, in the same order, as the bell page', () => {
    const page = buildVisitorNotices(noticeWinsOf(SNAPSHOT).slice(0, VISITOR_WINS)).map(
      (notice) => notice.key,
    );
    expect(shownWins(SNAPSHOT.wins).map((one) => `win-${one.slug}`)).toEqual(page);
  });
});

describe('newWinSlugs', () => {
  it('on a fresh phone makes the newest three new, as the page always did', () => {
    expect(newWinSlugs(wins, undefined, now)).toEqual(['a', 'b', 'c']);
    expect(newWinSlugs([win('a')], undefined, now)).toEqual(['a']);
    expect(newWinSlugs([win('old', '2019-03-30')], undefined, now)).toEqual(['old']);
  });

  it('is nothing once every shown win was seen', () => {
    expect(newWinSlugs(wins, slugs, now)).toEqual([]);
  });

  it('counts only the wins that arrived after the last visit', () => {
    const list = [win('n2'), win('n1'), ...wins.slice(0, 3)];
    expect(newWinSlugs(list, slugs, now)).toEqual(['n2', 'n1']);
  });

  it('does not count a past win typed in later (spec R40)', () => {
    const list = [win('today', '2026-12-26'), win('edge', '2026-12-12'), win('old', '2026-12-11')];
    expect(newWinSlugs(list, slugs, now)).toEqual(['today', 'edge']);
  });

  it('is nothing when there are no wins', () => {
    expect(newWinSlugs([], undefined, now)).toEqual([]);
    expect(newWinSlugs([], slugs, now)).toEqual([]);
  });
});

describe('what stays seen', () => {
  // The server's list: one win newer than the app's built-in copy, and two beyond the five shown.
  const server = ['n1', 'a', 'b', 'c', 'd', 'e', 'f'].map((slug) => win(slug));
  const builtIn = server.slice(1);
  const unseen = (list: { slug: string; raceDate: string }[], seen: string[]) =>
    newWinSlugs(shownWins(list), seen, now);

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
    expect(bellNumber(newWinSlugs(wins, slugs, now).length, 'en')).toBeUndefined();
    expect(bellNumber(newWinSlugs(wins, undefined, now).length, 'en')).toBe('3');
    expect(bellNumber(3, 'ar')).toBe(formatNumber(3, 'ar'));
    expect(bellSpoken(3, 'en')).toEqual({ key: 'notifications.unreadCount', count: '3' });
  });
});
