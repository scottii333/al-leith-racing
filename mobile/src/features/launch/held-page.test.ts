import { pageOfLink } from './held-page';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/lib/session', () => ({ getSession: () => undefined }));

describe('pageOfLink', () => {
  it('keeps only the page inside the app, so opening it cannot leave the app', () => {
    const page = '/members/(account)/edit-profile';

    expect(pageOfLink(`alleithracing://members/(account)/edit-profile`)).toBe(page);
    expect(pageOfLink(`https://al-leithracing.com${page}`)).toBe(page);
    expect(pageOfLink(page)).toBe(page);
  });
});
