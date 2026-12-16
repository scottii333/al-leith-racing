import { Stack } from 'expo-router';
import { Platform } from 'react-native';

import { SearchScreen } from '@/features/search/search-screen';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

/** Search, opened from the button beside Notifications on Home. The screen lives in src/features/search. */
export default function SearchRoute() {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <>
      {/* iPhone draws the page under a see-through header and moves it clear by itself; Android's header is solid. */}
      <Stack.Screen
        options={{
          title: t('tabs.search'),
          // No words in the header: the search bar's hint is the one "Search" (option A, 2026-12-15).
          headerTitle: '',
          headerTransparent: Platform.OS === 'ios',
          headerStyle: Platform.OS === 'ios' ? undefined : { backgroundColor: theme.background },
          headerTintColor: theme.foreground,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: theme.background },
        }}
      />
      <SearchScreen />
    </>
  );
}
