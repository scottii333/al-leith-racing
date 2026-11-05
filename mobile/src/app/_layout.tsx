import '../../global.css';

import { Stack, ThemeProvider } from 'expo-router';
import { View } from 'react-native';

import { themeVariables } from '@/constants/theme';
import { useNavigationTheme } from '@/hooks/use-navigation-theme';
import { useOrientationLock } from '@/hooks/use-orientation-lock';
import { useScheme } from '@/hooks/use-theme';

export default function RootLayout() {
  const navigationTheme = useNavigationTheme();
  const scheme = useScheme();
  useOrientationLock();

  return (
    <ThemeProvider value={navigationTheme}>
      <View style={themeVariables[scheme]} className="flex-1">
        <Stack />
      </View>
    </ThemeProvider>
  );
}
