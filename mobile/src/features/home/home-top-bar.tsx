import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { arrowBack } from '@/components/ui/arrow-icons';
import { GlassPill } from '@/components/ui/glass-pill';
import { spacing } from '@/constants/theme';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTranslation } from '@/i18n';

/**
 * The strip at the top of Home: Back to the welcome screen on one side, Sign in on the other.
 */
export function HomeTopBar() {
  const { t } = useTranslation();
  const router = useRouter();
  const padding = useSafePadding({ top: spacing.sm, side: spacing.lg });

  return (
    <View className="flex-row items-center justify-between" style={padding}>
      <GlassPill
        label={t('home.back')}
        icon={arrowBack()}
        // Replace so the welcome screen starts fresh and Home is not kept behind it.
        onPress={() => router.replace('/')}
      />
      <GlassPill
        label={t('home.goToSignIn')}
        title={t('home.goToSignIn')}
        onPress={() => router.push('/sign-in')}
      />
    </View>
  );
}
