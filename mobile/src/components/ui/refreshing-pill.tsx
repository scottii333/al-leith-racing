import { ActivityIndicator, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { useRefreshingPill } from '@/lib/refreshing';

/**
 * On an iPhone, "Refreshing…" under the status bar while a page asks our server again after a pull-down,
 * because the phone's own spinner sits under the Dynamic Island and is hard to see. Put once at the root.
 */
export function RefreshingPill() {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  if (!useRefreshingPill()) return null;
  return (
    <View
      pointerEvents="none"
      className="absolute end-0 start-0 items-center"
      style={{ top: insets.top + spacing.sm }}
    >
      <View
        accessibilityRole="progressbar"
        accessibilityLabel={t('loadProblem.refreshing')}
        accessibilityLiveRegion="polite"
        className="min-h-touch flex-row items-center gap-sm rounded-full border border-hairline bg-surface px-md"
      >
        <ActivityIndicator size="small" color={theme.primary} />
        <Text className="text-label font-semibold text-foreground">
          {t('loadProblem.refreshing')}
        </Text>
      </View>
    </View>
  );
}
