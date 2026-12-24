import { bestTime } from './best-time';

describe('the best time on the Game tab', () => {
  it('reads as in the game', () => {
    expect(bestTime({ best: 41.2 })).toBe('0:41.20');
    expect(bestTime({ best: 61.239 })).toBe('1:01.24');
  });

  it('is not there before the first finished race', () => {
    expect(bestTime({})).toBeUndefined();
    expect(bestTime({ best: null })).toBeUndefined();
  });

  it.each([0, -3, Number.NaN, Number.POSITIVE_INFINITY, '41.2'])(
    'is not shown when the phone kept %p',
    (best) => {
      expect(bestTime({ best })).toBeUndefined();
    },
  );
});
