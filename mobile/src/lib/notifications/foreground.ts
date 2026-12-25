import * as Notifications from 'expo-notifications';

/** A push that arrives while the app is open still shows as a banner, but makes no sound and sets no badge. */
export const FOREGROUND_BEHAVIOR = {
  shouldShowBanner: true,
  shouldShowList: true,
  shouldPlaySound: false,
  shouldSetBadge: false,
} as const;

/** Call once when the app starts. `arrived` runs for each push that comes while the app is open. */
export function showPushWhileOpen(arrived: () => void): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => {
      arrived();
      return FOREGROUND_BEHAVIOR;
    },
  });
}
