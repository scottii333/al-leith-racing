import { nextSlowWaitStep, SHOW_AFTER_MS, STAY_AT_LEAST_MS } from './use-slow-wait';

describe('nextSlowWaitStep', () => {
  it('shows the shimmer only once the wait passes 0.3 seconds', () => {
    expect(nextSlowWaitStep(true, null, 1000)).toEqual({ show: true, afterMs: SHOW_AFTER_MS });
    expect(SHOW_AFTER_MS).toBe(300);
  });

  it('keeps a shimmer that just appeared until half a second has passed', () => {
    expect(nextSlowWaitStep(false, 1000, 1200)).toEqual({ show: false, afterMs: 300 });
    expect(STAY_AT_LEAST_MS).toBe(500);
  });

  it('hides a shimmer that has shown long enough straight away', () => {
    expect(nextSlowWaitStep(false, 1000, 2000)).toEqual({ show: false, afterMs: 0 });
  });

  it('changes nothing while the shimmer shows and the wait goes on', () => {
    expect(nextSlowWaitStep(true, 1000, 5000)).toBeUndefined();
  });

  it('changes nothing when nothing is loading and nothing shows', () => {
    expect(nextSlowWaitStep(false, null, 5000)).toBeUndefined();
  });
});
