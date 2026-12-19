import { isAppCovered, isAppLocked, setAppCovered, setAppLocked } from './app-lock';

describe('the app lock and its cover', () => {
  it('lifts the cover when the app is unlocked, so Face ID opens the app where it was', () => {
    setAppCovered(true);
    expect(isAppCovered()).toBe(true);
    expect(isAppLocked()).toBe(false);
    setAppLocked(false);
    expect(isAppCovered()).toBe(false);
  });

  it('keeps the cover when the app locks at the start, since that is another screen', () => {
    setAppLocked(true);
    expect(isAppCovered()).toBe(false);
    setAppLocked(false);
  });
});
