import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import { GlassPill } from '@/components/ui/glass-pill';
import { spacing } from '@/constants/theme';
import { useTranslation } from '@/i18n';
import { useUnreadCount } from '@/lib/api/notifications';

import { bellNumber } from './bell-number';

// As tall as one line of caption figures with a little room, so one figure makes a round dot.
const BADGE = spacing.md + spacing.xs;

/** The members' bell, with a red number when notifications are unread (option A, issue #263). */
export function NotificationBell() {
  const { t, language } = useTranslation();
  const router = useRouter();
  const figures = bellNumber(useUnreadCount(), language);
  const label = figures
    ? `${t('members.notifications')}, ${t('notifications.unreadCount', { count: figures })}`
    : t('members.notifications');

  return (
    <View>
      <GlassPill label={label} icon="bell" onPress={() => router.push('/members/notifications')} />
      {figures ? (
        <View
          accessible={false}
          pointerEvents="none"
          className="absolute items-center justify-center rounded-full bg-badge px-xs"
          style={{ top: -spacing.xs, end: -spacing.xs, minWidth: BADGE, height: BADGE }}
        >
          <Text className="text-caption font-semibold text-on-badge" numberOfLines={1}>
            {figures}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
