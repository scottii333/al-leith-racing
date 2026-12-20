import { Stack } from 'expo-router';

import { SearchScreen } from '@/features/search/search-screen';
import { useLiquidGlass } from '@/hooks/use-liquid-glass';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

/** Search, opened from the button beside Notifications on Home. The screen lives in src/features/search. */
export default function SearchRoute() {
  const { t } = useTranslation();
  const theme = useTheme();
  const glass = useLiquidGlass();

  return (
    <>
      {/* iOS 26 or newer draws the page under a see-through glass header and moves it clear by itself; every other phone gets a solid header. */}
      <Stack.Screen
        options={{
          title: t('tabs.search'),
          // No words in the header: the search bar's hint is the one "Search" (option A, 2026-12-15).
          headerTitle: '',
          headerTransparent: glass,
          headerStyle: glass ? undefined : { backgroundColor: theme.background },
          headerTintColor: theme.foreground,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: theme.background },
        }}
      />
      <SearchScreen />
    </>
  );
}
