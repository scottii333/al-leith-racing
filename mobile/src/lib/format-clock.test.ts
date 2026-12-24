import { formatClock, knownLength, playedShare, videoTime } from '@/lib/format-clock';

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

describe('knownLength', () => {
  it("takes the player's own length, else the one the phone or our server gave", () => {
    expect(knownLength(12.4, 0, 12)).toBe(12.4);
    expect(knownLength(undefined, 0, 12)).toBe(12);
    expect(knownLength(Number.NaN, 12)).toBe(12);
  });

  it('is 0 until a length is known', () => {
    expect(knownLength(undefined, 0, undefined)).toBe(0);
    expect(knownLength()).toBe(0);
  });
});

describe('videoTime', () => {
  it('is the length before the video plays', () => {
    expect(videoTime(0, 65, false)).toBe('1:05');
  });

  it('says nothing before the length is known, never 0:00', () => {
    expect(videoTime(0, 0, false)).toBeUndefined();
  });

  it('shows the same length before and after the video has loaded', () => {
    expect(videoTime(0, 10, false)).toBe('0:10');
    expect(videoTime(0, 9.6, false)).toBe('0:10');
    expect(videoTime(0, 0.4, false)).toBe('0:01');
  });

  it('is how far the video is once it plays', () => {
    expect(videoTime(3.2, 9.6, true)).toBe('0:03 / 0:10');
    expect(videoTime(3.2, 0, true)).toBe('0:03');
  });

  it('reaches the full length at the end of the video', () => {
    expect(videoTime(9.6, 9.6, true)).toBe('0:10 / 0:10');
    expect(videoTime(9, 9.6, true)).toBe('0:09 / 0:10');
    expect(videoTime(0.4, 0.4, true)).toBe('0:01 / 0:01');
  });
});
