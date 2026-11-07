import { timeAgo } from './time-ago';

const now = Date.UTC(2026, 10, 7, 12, 0, 0);

describe('timeAgo', () => {
  it('says "now" for under a minute, and for a time in the future (a wrong phone clock)', () => {
    expect(timeAgo(now - 30_000, now)).toEqual({ unit: 'now', count: 0 });
    expect(timeAgo(now + 60_000, now)).toEqual({ unit: 'now', count: 0 });
  });

  it('uses the largest whole unit', () => {
    expect(timeAgo(now - 5 * 60_000, now)).toEqual({ unit: 'minutes', count: 5 });
    expect(timeAgo(now - 3 * 3_600_000, now)).toEqual({ unit: 'hours', count: 3 });
    expect(timeAgo(now - 49 * 3_600_000, now)).toEqual({ unit: 'days', count: 2 });
  });
});
