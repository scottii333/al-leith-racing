import { openBrowserAsync } from 'expo-web-browser';

import { claimAppOpen, OPEN_LOCK_MS } from './use-open-screen';
import { openWebsitePage } from './use-website-page';

jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(() => Promise.resolve({ type: 'opened' })),
}));

let now = 0;

beforeEach(() => {
  jest.mocked(openBrowserAsync).mockClear();
  // Each test starts after the last one's lock has run out.
  now += 10 * OPEN_LOCK_MS;
  jest.spyOn(performance, 'now').mockImplementation(() => now);
});

afterEach(() => jest.restoreAllMocks());

describe('openWebsitePage', () => {
  it("opens the privacy policy and the terms in the app's language", () => {
    openWebsitePage('en', 'privacy');
    now += OPEN_LOCK_MS;
    openWebsitePage('ar', 'terms');
    expect(jest.mocked(openBrowserAsync).mock.calls).toEqual([
      ['https://al-leithracing.com/en/privacy'],
      ['https://al-leithracing.com/ar/terms'],
    ]);
  });

  it('opens once on a double tap, and once when both links are tapped together', () => {
    openWebsitePage('en', 'privacy');
    now += 200;
    openWebsitePage('en', 'privacy');
    openWebsitePage('en', 'terms');
    expect(openBrowserAsync).toHaveBeenCalledTimes(1);
  });

  it('opens again on a real second tap, after the page was closed', () => {
    openWebsitePage('en', 'privacy');
    now += OPEN_LOCK_MS;
    openWebsitePage('en', 'privacy');
    expect(openBrowserAsync).toHaveBeenCalledTimes(2);
  });

  it('stays shut while one of the app’s own pages is opening', () => {
    expect(claimAppOpen()).toBe(true);
    openWebsitePage('en', 'privacy');
    expect(openBrowserAsync).not.toHaveBeenCalled();
  });
});
