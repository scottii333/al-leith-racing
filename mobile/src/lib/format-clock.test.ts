import { formatClock, playedShare } from '@/lib/format-clock';

describe('formatClock', () => {
  it('shows minutes and two-digit seconds', () => {
    expect(formatClock(9)).toBe('0:09');
    expect(formatClock(65.8)).toBe('1:05');
    expect(formatClock(600)).toBe('10:00');
  });

  it('shows 0:00 when the time is unknown', () => {
    expect(formatClock(Number.NaN)).toBe('0:00');
    expect(formatClock(-3)).toBe('0:00');
  });
});

describe('playedShare', () => {
  it('is how far through the video, from 0 to 1', () => {
    expect(playedShare(5, 20)).toBe(0.25);
    expect(playedShare(30, 20)).toBe(1);
    expect(playedShare(-1, 20)).toBe(0);
  });

  it('is 0 before the length is known', () => {
    expect(playedShare(5, 0)).toBe(0);
    expect(playedShare(5, Number.NaN)).toBe(0);
  });
});
