import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import { GlassPill } from '@/components/ui/glass-pill';
import { spacing } from '@/constants/theme';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTranslation } from '@/i18n';
import { formatToday } from '@/lib/format-date';

/** The top of Home: today's date, the stable's name in the display font, Notifications and Sign in. */
export function HomeHeader() {
  const { t, language } = useTranslation();
  const router = useRouter();
  const { paddingLeft, paddingRight } = useSafePadding({ side: spacing.edge });

  return (
    <View className="flex-row items-end gap-sm" style={{ paddingLeft, paddingRight }}>
      <View className="flex-1 gap-xs">
        <Text className="text-eyebrow uppercase tracking-wider text-muted">
          {formatToday(language)}
        </Text>
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          className="font-display text-hero text-foreground tablet:text-hero-lg"
        >
          {t('home.title')}
        </Text>
      </View>
      <GlassPill
        label={t('notifications.title')}
        icon={{ ios: 'bell', android: 'notifications' }}
        onPress={() => router.push('/notifications')}
      />
      <GlassPill
        label={t('home.goToSignIn')}
        icon={{ ios: 'person', android: 'person' }}
        onPress={() => router.push('/sign-in')}
      />
    </View>
  );
}
