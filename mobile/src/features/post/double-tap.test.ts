import { DOUBLE_TAP_MS, isDoubleTap } from './double-tap';

describe('isDoubleTap', () => {
  it('counts two taps within 300 ms', () => {
    expect(isDoubleTap(1000, 1000 + DOUBLE_TAP_MS)).toBe(true);
    expect(isDoubleTap(1000, 1150)).toBe(true);
  });

  it('does not count a slow second tap, or a first tap', () => {
    expect(isDoubleTap(1000, 1000 + DOUBLE_TAP_MS + 1)).toBe(false);
    expect(isDoubleTap(0, 5000)).toBe(false);
  });
});
