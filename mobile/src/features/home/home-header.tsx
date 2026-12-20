import { Text, View } from 'react-native';

import { Eyebrow } from '@/components/ui/eyebrow';
import { GlassPill } from '@/components/ui/glass-pill';
import { spacing } from '@/constants/theme';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTranslation } from '@/i18n';
import { formatToday } from '@/lib/format-date';

/** The top of Home: today's date, the stable's name in the display font, Notifications and Search (Sign in is in the menu). */
export function HomeHeader() {
  const { t, language } = useTranslation();
  const openScreen = useOpenScreen();
  const { paddingLeft, paddingRight } = useSafePadding({ side: spacing.edge });

  return (
    <View className="flex-row items-end gap-sm" style={{ paddingLeft, paddingRight }}>
      <View className="flex-1 gap-xs">
        <Eyebrow spacing="wider" className="text-eyebrow text-muted">
          {formatToday(language)}
        </Eyebrow>
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          className="font-display text-hero text-foreground"
        >
          {t('home.title')}
        </Text>
      </View>
      <GlassPill
        label={t('notifications.title')}
        icon="bell"
        onPress={() => openScreen('/notifications')}
      />
      <GlassPill label={t('tabs.search')} icon="search" onPress={() => openScreen('/search')} />
    </View>
  );
}
