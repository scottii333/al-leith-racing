import * as Notifications from 'expo-notifications';

/** A push that arrives while the app is open still shows as a banner, but makes no sound and sets no badge. */
export const FOREGROUND_BEHAVIOR = {
  shouldShowBanner: true,
  shouldShowList: true,
  shouldPlaySound: false,
  shouldSetBadge: false,
} as const;

/** Call once when the app starts. */
export function showPushWhileOpen(): void {
  Notifications.setNotificationHandler({ handleNotification: async () => FOREGROUND_BEHAVIOR });
}
