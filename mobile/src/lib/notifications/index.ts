import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';

import { inAppPath } from './in-app-path';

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
