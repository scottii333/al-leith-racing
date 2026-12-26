import { biometricUnlockIsOn, restoreSignIn } from '@/lib/auth';
import { endSession, startSession } from '@/lib/session';

import { setAppCovered, setAppLocked } from './app-lock';
import { dropHeldPage, releaseHeldPage } from './held-page';
import { getSignedInLanding, landedAfterSignIn, startUp } from './start-up';
import { openTappedPage } from './tapped-page';

const mockSteps: string[] = [];
let mockSheetOpen = false;
jest.mock('expo-router', () => ({
  router: {
    push: (page: unknown) => void mockSteps.push(`open ${String(page)}`),
    navigate: (page: unknown) => void mockSteps.push(`go to ${String(page)}`),
    canDismiss: () => mockSheetOpen,
    dismissAll: () => void mockSteps.push('close sheets'),
  },
}));
jest.mock('@/lib/auth', () => ({ restoreSignIn: jest.fn(), biometricUnlockIsOn: jest.fn() }));
jest.mock('@/lib/language-choice', () => ({ takeLanguageReload: () => false }));

const HORSE = '/members/horse/miss-yechance';
const IN_ITS_TAB = '/members/(horses)/horse/miss-yechance';

// The app has started and the look for a kept sign-in has ended, unless a test says otherwise.
beforeAll(async () => {
  jest.mocked(restoreSignIn).mockResolvedValue(undefined);
  jest.mocked(biometricUnlockIsOn).mockResolvedValue(false);
  await startUp();
});

beforeEach(() => {
  mockSteps.length = 0;
  mockSheetOpen = false;
  landedAfterSignIn();
  dropHeldPage();
  setAppCovered(false);
  setAppLocked(false);
  startSession({ role: 'owner', userId: 'p1' });
});

describe('a tapped notification', () => {
  it('opens its page at once while the app is open', () => {
    openTappedPage(HORSE);
    expect(mockSteps).toEqual([`open ${IN_ITS_TAB}`]);
  });

  it('waits behind the lock screen, and opens after it', () => {
    setAppCovered(true);
    openTappedPage(HORSE);
    expect(mockSteps).toEqual([]);
    setAppCovered(false);
    releaseHeldPage();
    expect(mockSteps).toEqual([`open ${IN_ITS_TAB}`]);
  });

  it('asks for Face ID first on the public pages, then lands on its page', () => {
    setAppLocked(true);
    openTappedPage(HORSE);
    expect(mockSteps).toEqual(['go to /']);
    expect(getSignedInLanding()).toBe(IN_ITS_TAB);
  });

  it('closes an open sheet before it asks for Face ID, so nothing opens inside the sheet', () => {
    setAppLocked(true);
    mockSheetOpen = true;
    openTappedPage(HORSE);
    expect(mockSteps).toEqual(['close sheets', 'go to /']);
  });

  it('opens a race report without Face ID, because it is public', () => {
    setAppLocked(true);
    openTappedPage('/win/dubawi-legend');
    expect(mockSteps).toEqual(['open /win/dubawi-legend']);
  });

  it('opens for a visitor too: a members’ page asks to sign in by itself', () => {
    endSession();
    setAppLocked(true);
    openTappedPage(HORSE);
    expect(mockSteps).toEqual([`open ${IN_ITS_TAB}`]);
  });
});

describe('a notification tapped while a slow network still reads the kept sign-in', () => {
  afterEach(() => void jest.useRealTimers());

  it('keeps its page for after Face ID, instead of losing it to the lock', async () => {
    jest.useFakeTimers();
    endSession();
    jest.mocked(restoreSignIn).mockReturnValueOnce(new Promise<void>(() => undefined));
    jest.mocked(biometricUnlockIsOn).mockResolvedValueOnce(true);
    const started = startUp();
    await jest.advanceTimersByTimeAsync(3000);
    await started;

    openTappedPage(HORSE);

    expect(mockSteps).toEqual(['go to /']);
    expect(getSignedInLanding()).toBe(IN_ITS_TAB);
  });
});
