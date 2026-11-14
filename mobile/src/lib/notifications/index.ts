import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { inAppPath } from './in-app-path';

/** Who it is from, what it says, and the page of the app it opens when tapped. */
export type LocalNotice = { title: string; body: string; path: string };

// Android groups notifications in "channels" that people can switch off one by one in Settings.
const CHANNEL = 'news';

/**
 * Asks once for permission to show notifications and says whether they may be shown. Notifications
 * then also show while the app is open, so a test is seen without leaving the app.
 */
export async function askNotificationPermission(channelName: string): Promise<boolean> {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  // Android 13 and later only asks once a channel exists.
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: channelName,
      importance: AndroidImportance.HIGH,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/**
 * Shows a notification made on this phone (no server), now or after `afterSeconds`. Real
 * notifications from our server come later (decision 0046).
 */
export async function showLocalNotification(notice: LocalNotice, afterSeconds = 0): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: { title: notice.title, body: notice.body, data: { path: notice.path } },
    trigger:
      afterSeconds > 0
        ? {
            type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
            seconds: afterSeconds,
            channelId: CHANNEL,
          }
        : { channelId: CHANNEL },
  });
}

function pathOf(response: Notifications.NotificationResponse | null): string | undefined {
  return inAppPath(response?.notification.request.content.data?.path);
}

/**
 * Opens the page a tapped notification points to, also when the tap started the app. `ready` waits
 * until the app's screens exist, because nothing can be opened before that.
 */
export function useNotificationTaps(open: (path: string) => void, ready: boolean) {
  useEffect(() => {
    if (!ready) return;
    const openTapped = (response: Notifications.NotificationResponse | null) => {
      const path = pathOf(response);
      if (!path) return;
      open(path);
      Notifications.clearLastNotificationResponse();
    };
    openTapped(Notifications.getLastNotificationResponse());
    const subscription = Notifications.addNotificationResponseReceivedListener(openTapped);
    return () => subscription.remove();
  }, [open, ready]);
}
