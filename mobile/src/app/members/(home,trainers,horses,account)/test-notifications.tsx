import { Redirect } from 'expo-router';

import { TestNotificationsScreen } from '@/features/notifications/test-notifications-screen';

/** Settings › Test notifications. Development builds only: a store build goes back to Settings. */
export default function MembersTestNotificationsRoute() {
  if (!__DEV__) return <Redirect href="/members/settings" />;
  return <TestNotificationsScreen />;
}
