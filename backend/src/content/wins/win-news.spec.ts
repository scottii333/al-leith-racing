import { isWinNews } from './win-news.js';

describe('isWinNews (spec R40)', () => {
  // 20:00 UTC is already the next day, 27 December, in the UAE.
  const now = new Date('2026-12-26T20:00:00Z');

  it('counts a race of today and of up to 14 days before it', () => {
    expect(isWinNews('2026-12-27', now)).toBe(true);
    expect(isWinNews('2026-12-13', now)).toBe(true);
  });

  it('does not count a race 15 days ago or longer', () => {
    expect(isWinNews('2026-12-12', now)).toBe(false);
    expect(isWinNews('2019-03-30', now)).toBe(false);
  });

  it('counts the days across a new year', () => {
    const january = new Date('2027-01-05T08:00:00Z');
    expect(isWinNews('2026-12-22', january)).toBe(true);
    expect(isWinNews('2026-12-21', january)).toBe(false);
  });
});
