import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { GlassPill } from '@/components/ui/glass-pill';
import { spacing } from '@/constants/theme';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTranslation } from '@/i18n';

/** The strip at the top of Home. Sign in sits on the end side. */
export function HomeTopBar() {
  const { t } = useTranslation();
  const router = useRouter();
  const padding = useSafePadding({ top: spacing.sm, side: spacing.lg });

  return (
    <View className="flex-row items-center justify-end" style={padding}>
      <GlassPill
        label={t('home.goToSignIn')}
        title={t('home.goToSignIn')}
        onPress={() => router.push('/sign-in')}
      />
    </View>
  );
}
