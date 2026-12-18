import { View } from 'react-native';

import { CountBadge } from '@/components/ui/count-badge';
import { GlassPill } from '@/components/ui/glass-pill';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useTranslation } from '@/i18n';
import { useUnreadCount } from '@/lib/api/notifications';

import { bellNumber } from './bell-number';

/** The members' bell, with a red number when notifications are unread (option A, issue #263). */
export function NotificationBell() {
  const { t, language } = useTranslation();
  const openScreen = useOpenScreen();
  const figures = bellNumber(useUnreadCount(), language);
  const label = figures
    ? `${t('members.notifications')}, ${t('notifications.unreadCount', { count: figures })}`
    : t('members.notifications');

  return (
    <View>
      <GlassPill label={label} icon="bell" onPress={() => openScreen('/members/notifications')} />
      {figures ? <CountBadge figures={figures} /> : null}
    </View>
  );
}
