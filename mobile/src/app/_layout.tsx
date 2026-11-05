import '../../global.css';

import { Stack, ThemeProvider } from 'expo-router';
import { View } from 'react-native';

import { themeVariables } from '@/constants/theme';
import { useNavigationTheme } from '@/hooks/use-navigation-theme';
import { useOrientationLock } from '@/hooks/use-orientation-lock';
import { useScheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

// Screens opened by a link (such as /sign-in) still have the welcome screen underneath.
export const unstable_settings = { anchor: 'index' };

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
          {/* Sign in slides up from the bottom as a sheet; swipe down or tap Close to dismiss it. */}
          <Stack.Screen
            name="sign-in"
            options={{
              presentation: 'formSheet',
              headerShown: false,
              sheetGrabberVisible: true,
              sheetAllowedDetents: [0.75, 1],
            }}
          />
        </Stack>
      </View>
    </ThemeProvider>
  );
}
