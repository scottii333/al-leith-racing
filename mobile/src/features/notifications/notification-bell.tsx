import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { View } from 'react-native';

import { CountBadge } from '@/components/ui/count-badge';
import { GlassPill } from '@/components/ui/glass-pill';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useTranslation } from '@/i18n';
import { useRefreshUnread, useUnreadCount } from '@/lib/api/notifications-unread';

import { bellNumber, bellSpoken } from './bell-number';

/**
 * The members' bell, with a red number when notifications are unread (option A, issue #263). The
 * number is asked again each time the bell's screen comes into view, so coming back from the
 * Notifications page or another tab shows what arrived meanwhile.
 */
export function NotificationBell() {
  const { t, language } = useTranslation();
  const openScreen = useOpenScreen();
  const { ifStale } = useRefreshUnread();
  useFocusEffect(
    useCallback(() => {
      void ifStale();
    }, [ifStale]),
  );
  const count = useUnreadCount();
  const figures = bellNumber(count, language);
  const spoken = bellSpoken(count, language);
  const label = spoken
    ? `${t('members.notifications')}, ${t(spoken.key, { count: spoken.count })}`
    : t('members.notifications');

  return (
    <View>
      <GlassPill label={label} icon="bell" onPress={() => openScreen('/members/notifications')} />
      {figures ? <CountBadge figures={figures} /> : null}
    </View>
  );
}
