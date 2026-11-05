import { Stack } from 'expo-router';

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
        headerTransparent: true,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: theme.background },
      }}
    />
  );
}
