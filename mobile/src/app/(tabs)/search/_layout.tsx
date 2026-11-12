import { Stack } from 'expo-router';
import { Platform } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

/** The Search tab has its own stack so the system can show its search bar (iPhone: beside the tab bar). */
export default function SearchLayout() {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <Stack
      screenOptions={{
        title: t('tabs.search'),
        // iPhone draws the page under a see-through header and moves it clear by itself. Android
        // does not, so there the header is solid and the page starts below it.
        headerTransparent: Platform.OS === 'ios',
        headerStyle: Platform.OS === 'ios' ? undefined : { backgroundColor: theme.background },
        headerTintColor: theme.foreground,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: theme.background },
      }}
    />
  );
}
