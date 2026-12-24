import { router } from 'expo-router';

import { setAppCovered } from './app-lock';
import { holdPage, openFromOutside, pageOfLink, releaseHeldPage, setAppScreens } from './held-page';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/lib/session', () => ({ getSession: () => ({ userId: 'a' }) }));

describe('pageOfLink', () => {
  it('keeps only the page inside the app, so opening it cannot leave the app', () => {
    const page = '/members/(account)/edit-profile';

    expect(pageOfLink(`alleithracing://members/(account)/edit-profile`)).toBe(page);
    expect(pageOfLink(`https://al-leithracing.com${page}`)).toBe(page);
    expect(pageOfLink(page)).toBe(page);
  });
});

describe('a held page', () => {
  it('stays held while the cover is up, and opens once after it lifts', () => {
    setAppCovered(true);
    holdPage('/members/(account)/edit-profile');
    releaseHeldPage();
    expect(router.push).not.toHaveBeenCalled();

    setAppCovered(false);
    releaseHeldPage();
    releaseHeldPage();
    expect(router.push).toHaveBeenCalledTimes(1);
  });
});

describe("a members' page over the public pages", () => {
  const steps: string[] = [];
  const routes = ['index', 'members', '(tabs)'].map((name) => ({ name }));
  const state = { key: 'app', index: 2, routes };

  beforeEach(() => {
    steps.length = 0;
    jest.mocked(router.push).mockImplementation((page) => void steps.push(`open ${String(page)}`));
    setAppScreens({
      current: { getRootState: () => state },
      dispatch: (action) => void steps.push(`close ${action.payload.count}`),
    });
  });

  it('closes the public pages before a page kept for after the unlock opens', () => {
    setAppCovered(true);
    holdPage('/members/(horses)/horses');
    releaseHeldPage();
    expect(steps).toEqual([]);

    setAppCovered(false);
    releaseHeldPage();
    expect(steps).toEqual(['close 1', 'open /members/(horses)/horses']);
  });

  it('does the same for a page that opens at once', () => {
    openFromOutside('/members/(horses)/horses');
    expect(steps).toEqual(['close 1', 'open /members/(horses)/horses']);
  });

  it('closes nothing for a public page', () => {
    openFromOutside('/notifications');
    expect(steps).toEqual(['open /notifications']);
  });
});
