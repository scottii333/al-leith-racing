import { biometricUnlockIsOn, restoreSignIn } from '@/lib/auth';
import { takeLanguageReload } from '@/lib/language-choice';

import { isAppLocked } from './app-lock';
import {
  getSignedInLanding,
  isRestoringSignIn,
  landedAfterSignIn,
  openWhenSignedIn,
  signedInLanding,
  startUp,
  withTimeLimit,
} from './start-up';

jest.mock('@/lib/auth', () => ({ restoreSignIn: jest.fn(), biometricUnlockIsOn: jest.fn() }));
jest.mock('@/lib/language-choice', () => ({ takeLanguageReload: jest.fn() }));

const restore = jest.mocked(restoreSignIn);
const tookReload = jest.mocked(takeLanguageReload);
const faceIdOn = jest.mocked(biometricUnlockIsOn);

beforeEach(() => faceIdOn.mockResolvedValue(false));

describe('signedInLanding', () => {
  it('opens the members home on a normal start', () => {
    expect(signedInLanding(false)).toBe('/members/home');
  });

  it('comes back to Language, in the Account tab, after a language reload', () => {
    expect(signedInLanding(true)).toBe('/members/(account)/language');
  });
});

describe('withTimeLimit', () => {
  it('finishes when the work finishes', async () => {
    await expect(withTimeLimit(Promise.resolve(), 1000)).resolves.toBeUndefined();
  });

  it('stops waiting at the limit when the work hangs', async () => {
    await expect(withTimeLimit(new Promise<void>(() => undefined), 10)).resolves.toBeUndefined();
  });
});

describe('startUp', () => {
  it('restores sign-in and remembers to land on Language after a language reload', async () => {
    tookReload.mockReturnValue(true);
    restore.mockResolvedValue(undefined);
    await startUp();
    expect(restore).toHaveBeenCalledTimes(1);
    expect(getSignedInLanding()).toBe('/members/(account)/language');
  });

  it('lands on the members home on a normal start', async () => {
    tookReload.mockReturnValue(false);
    restore.mockResolvedValue(undefined);
    await startUp();
    expect(getSignedInLanding()).toBe('/members/home');
  });

  it('locks the app when Face ID is on, so the unlock screen shows first', async () => {
    tookReload.mockReturnValue(false);
    faceIdOn.mockResolvedValue(true);
    await startUp();
    expect(isAppLocked()).toBe(true);
  });

  it('reads Face ID only after the restore, which may have turned it off (issue #185)', async () => {
    const steps: string[] = [];
    restore.mockImplementation(async () => {
      // A real restore waits on the network before it is done.
      await Promise.resolve();
      steps.push('restore');
    });
    faceIdOn.mockImplementation(async () => (steps.push('face id'), false));
    await startUp();
    expect(steps).toEqual(['restore', 'face id']);
  });

  it('does not lock after a language reload, even with Face ID on', async () => {
    tookReload.mockReturnValue(true);
    faceIdOn.mockResolvedValue(true);
    await startUp();
    expect(isAppLocked()).toBe(false);
  });

  it('says sign-in is being restored until the restore itself ends, not the time limit', async () => {
    tookReload.mockReturnValue(false);
    let finish = () => undefined as void;
    restore.mockReturnValueOnce(new Promise<void>((resolve) => (finish = resolve)));
    const started = startUp();
    expect(isRestoringSignIn()).toBe(true);
    finish();
    await started;
    expect(isRestoringSignIn()).toBe(false);
  });

  it('drops a page kept during the restore when no one turned out to be signed in', async () => {
    tookReload.mockReturnValue(false);
    let finish = () => undefined as void;
    restore.mockReturnValueOnce(new Promise<void>((resolve) => (finish = resolve)));
    const started = startUp();
    openWhenSignedIn('/members/(horses)/horse/miss-yechance');
    finish();
    await started;
    expect(getSignedInLanding()).toBe('/members/home');
  });

  it('does not lock when Face ID is off', async () => {
    tookReload.mockReturnValue(false);
    await startUp();
    expect(isAppLocked()).toBe(false);
  });
});

describe('openWhenSignedIn', () => {
  it('lands on a page tapped while Face ID was asked for', () => {
    openWhenSignedIn('/members/(horses)/horse/miss-yechance');
    expect(getSignedInLanding()).toBe('/members/(horses)/horse/miss-yechance');
  });

  it('uses the page once, so a later unlock opens the members home again', () => {
    openWhenSignedIn('/members/(horses)/horse/miss-yechance');
    landedAfterSignIn();
    expect(getSignedInLanding()).toBe('/members/home');
  });
});
