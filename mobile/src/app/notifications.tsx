import { NotificationsScreen } from '@/features/notifications/notifications-screen';

/** The bell on the public Home, for visitors who are not signed in: public wins only. */
export default function VisitorNotificationsRoute() {
  return <NotificationsScreen visitor />;
}
