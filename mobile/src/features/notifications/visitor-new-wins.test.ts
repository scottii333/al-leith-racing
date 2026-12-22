import { formatNumber } from '@/lib/format-number';

import { bellNumber, bellSpoken } from './bell-number';
import { buildVisitorNotices } from './notifications';
import { newWinSlugs, shownWinSlugs, VISITOR_WINS } from './visitor-new-wins';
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

  it('stays at nothing when a seen win is later removed', () => {
    expect(newWinSlugs(['a', 'b', 'c', 'd'], slugs)).toEqual([]);
  });

  it('is nothing when there are no wins', () => {
    expect(newWinSlugs([], undefined)).toEqual([]);
    expect(newWinSlugs([], slugs)).toEqual([]);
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
