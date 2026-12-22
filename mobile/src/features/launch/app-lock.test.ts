import {
  isAppCovered,
  isAppLocked,
  setAppCovered,
  setAppLocked,
  showsCover,
  showsUnlock,
} from './app-lock';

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

describe('what stays up while the person switches account', () => {
  it('keeps the unlock screen through the switch, though the session is gone', () => {
    expect(showsUnlock({ hasSession: false, locked: true, switching: true })).toBe(true);
    expect(showsUnlock({ hasSession: false, locked: false, switching: true })).toBe(true);
  });

  it('shows the unlock screen only for a signed-in, locked person otherwise', () => {
    expect(showsUnlock({ hasSession: true, locked: true, switching: false })).toBe(true);
    expect(showsUnlock({ hasSession: true, locked: false, switching: false })).toBe(false);
    expect(showsUnlock({ hasSession: false, locked: true, switching: false })).toBe(false);
  });

  it('keeps the cover through the switch, and drops it for a signed-out person otherwise', () => {
    expect(showsCover({ covered: true, hasSession: false, switching: true })).toBe(true);
    expect(showsCover({ covered: true, hasSession: false, switching: false })).toBe(false);
    expect(showsCover({ covered: true, hasSession: true, switching: false })).toBe(true);
    expect(showsCover({ covered: false, hasSession: true, switching: true })).toBe(false);
  });
});
