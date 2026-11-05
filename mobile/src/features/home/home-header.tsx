import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import { arrowBack } from '@/components/ui/arrow-icons';
import { GlassPill } from '@/components/ui/glass-pill';
import { spacing } from '@/constants/theme';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTranslation } from '@/i18n';

/**
 * The top of Home: Back, the name, a bell and a profile button. The bell looks only for now.
 * The profile button opens the sign-in sheet.
 */
export function HomeHeader() {
  const { t } = useTranslation();
  const router = useRouter();
  const padding = useSafePadding({ top: spacing.md, side: spacing.lg });

  return (
    <View className="pb-lg" style={padding}>
      <View className="flex-row items-center gap-sm">
        <GlassPill
          label={t('home.back')}
          icon={arrowBack()}
          // Replace so the welcome screen starts fresh and Home is not kept behind it.
          onPress={() => router.replace('/')}
        />
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
          // The side margins keep the name off the round buttons; the name shrinks to fit on a small phone.
          className="mx-sm flex-1 text-title text-foreground"
        >
          {t('home.title')}
        </Text>
        <GlassPill
          label={t('home.notifications')}
          icon={{ ios: 'bell', android: 'notifications' }}
          // Does nothing until notifications are built.
          onPress={() => undefined}
        />
        <GlassPill
          label={t('home.goToSignIn')}
          icon={{ ios: 'person', android: 'person' }}
          onPress={() => router.push('/sign-in')}
        />
      </View>
    </View>
  );
}
