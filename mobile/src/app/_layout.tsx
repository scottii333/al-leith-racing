import '../../global.css';

import { Stack, ThemeProvider } from 'expo-router';
import { View } from 'react-native';

import { themeVariables } from '@/constants/theme';
import { useNavigationTheme } from '@/hooks/use-navigation-theme';
import { useOrientationLock } from '@/hooks/use-orientation-lock';
import { useScheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

export default function RootLayout() {
  const navigationTheme = useNavigationTheme();
  const scheme = useScheme();
  const { t } = useTranslation();
  useOrientationLock();

  return (
    <ThemeProvider value={navigationTheme}>
      <View style={themeVariables[scheme]} className="flex-1">
        <Stack>
          <Stack.Screen name="index" options={{ headerShown: false, animation: 'fade' }} />
          {/* The title is only used as the back-button label on screens opened from the tabs. */}
          <Stack.Screen name="(tabs)" options={{ headerShown: false, title: t('home.title') }} />
        </Stack>
      </View>
    </ThemeProvider>
  );
}
