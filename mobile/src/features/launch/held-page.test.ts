import { router } from 'expo-router';

import { setAppCovered } from './app-lock';
import { holdPage, pageOfLink, releaseHeldPage } from './held-page';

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
