import { openFromPush, refreshAfterPush } from './push-arrival';

const mockSteps: string[] = [];
jest.mock('@/features/launch/tapped-page', () => ({
  openTappedPage: (path: string) => void mockSteps.push(`open ${path}`),
}));
jest.mock('@/lib/api/notifications-unread', () => ({
  refreshNotices: async () => void mockSteps.push('ask for notifications'),
}));
jest.mock('@/lib/content/use-content', () => ({
  refreshContent: async () => void mockSteps.push('ask for the public content'),
}));

const ASKED = ['ask for notifications', 'ask for the public content'];

beforeEach(() => {
  mockSteps.length = 0;
});

describe('a push that arrives while the app is open', () => {
  it('asks again for the bell’s number, the list and the public content', () => {
    refreshAfterPush();

    expect(mockSteps).toEqual(ASKED);
  });
});

describe('a tapped push', () => {
  it('asks again before its page opens, so a win just added is not “not found”', () => {
    openFromPush('/win/dubawi-legend');

    expect(mockSteps).toEqual([...ASKED, 'open /win/dubawi-legend']);
  });
});
