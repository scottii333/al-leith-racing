import { setNotificationHandler } from 'expo-notifications';

import { FOREGROUND_BEHAVIOR, showPushWhileOpen } from './foreground';

jest.mock('expo-notifications', () => ({ setNotificationHandler: jest.fn() }));

describe('FOREGROUND_BEHAVIOR', () => {
  it('shows a push while the app is open, quietly', () => {
    expect(FOREGROUND_BEHAVIOR.shouldShowBanner).toBe(true);
    expect(FOREGROUND_BEHAVIOR.shouldShowList).toBe(true);
    expect(FOREGROUND_BEHAVIOR.shouldPlaySound).toBe(false);
    expect(FOREGROUND_BEHAVIOR.shouldSetBadge).toBe(false);
  });
});

describe('showPushWhileOpen', () => {
  it('tells the app of each push that arrives, so it can ask our server again', async () => {
    const arrived = jest.fn();
    showPushWhileOpen(arrived);
    const handler = jest.mocked(setNotificationHandler).mock.calls[0]![0]!;

    const behavior = await handler.handleNotification({} as never);

    expect(arrived).toHaveBeenCalledTimes(1);
    expect(behavior).toBe(FOREGROUND_BEHAVIOR);
  });
});
