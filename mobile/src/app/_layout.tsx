import '../../global.css';

import { Fraunces_700Bold } from '@expo-google-fonts/fraunces/700Bold';
import { useFonts } from '@expo-google-fonts/fraunces/useFonts';
import { type Href, router, Stack, ThemeProvider, useNavigationContainerRef } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { RefreshingPill } from '@/components/ui/refreshing-pill';
import { ToastHost } from '@/components/ui/toast';
import { themeVariables } from '@/constants/theme';
import { isAppLocked } from '@/features/launch/app-lock';
import { guardAlerts } from '@/features/launch/guard-alerts';
import { holdPage } from '@/features/launch/held-page';
import { mustWaitForUnlock } from '@/features/launch/relock';
import { LaunchOverlay } from '@/features/launch/launch-overlay';
import { HiddenWhenCovered, LockCover } from '@/features/launch/lock-cover';
import { linkInTab } from '@/features/launch/link-tab';
import { openWhenSignedIn, startUp } from '@/features/launch/start-up';
import { closeOverMembers } from '@/features/members/close-over-members';
import { LoadPublicContent } from '@/features/public-content/load-public-content';
import { useLanguageDirection } from '@/hooks/use-language-direction';
import { useNavigationTheme } from '@/hooks/use-navigation-theme';
import { useOrientationLock } from '@/hooks/use-orientation-lock';
import { useScheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { ServerDataProvider } from '@/lib/api/server-data';
import { usePushRegistration } from '@/features/notifications/use-push-registration';
import { useNotificationTaps } from '@/lib/notifications';
import { showPushWhileOpen } from '@/lib/notifications/foreground';
import { withObserve } from '@/lib/observe';
import { getSession } from '@/lib/session';

// Keep the launch picture up until the title font is ready and sign-in is restored, so nothing flashes.
void SplashScreen.preventAutoHideAsync();

// An alert left open must not act once the app has locked.
guardAlerts();

// A push that arrives while the app is open still shows.
showPushWhileOpen();

// Screens opened by a link (such as /sign-in) still have the welcome screen underneath.
export const unstable_settings = { anchor: 'index' };

type AppScreens = ReturnType<typeof useNavigationContainerRef>;

/** The page is already checked to be one of the app's own (src/lib/notifications). */
function openTappedPage(path: string, screens: AppScreens) {
  // The same tab as a link from outside the app, so Back stays in that tab.
  const page = linkInTab(path) as Href;
  if (mustWaitForUnlock()) return holdPage(page);
  // The lock only waits for Face ID when someone is signed in; otherwise the page opens (and asks to sign in).
  if (isAppLocked() && getSession()) return openWhenSignedIn(page);
  const close = closeOverMembers(path, screens.current?.getRootState());
  if (close) screens.dispatch(close);
  // A tap on a phone notification happens outside the app, so the in-app tap lock must not drop it.
  // eslint-disable-next-line no-restricted-syntax
  router.push(page);
}

/** Every screen above the tabs, and how each one opens. */
function RootStack() {
  const { t } = useTranslation();
  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false, animation: 'fade' }} />
      {/* The title is only used as the back-button label on screens opened from the tabs. */}
      {/* A trainer's details slide up as a sheet, like Sign in; swipe down to close. */}
      <Stack.Screen
        name="trainer/[key]"
        options={{
          presentation: 'formSheet',
          headerShown: false,
          sheetGrabberVisible: true,
          sheetAllowedDetents: [0.9],
        }}
      />
      {/* A race report opens on top of the tabs, from Home or Wins. */}
      <Stack.Screen name="win/[key]" options={{ headerShown: false }} />
      {/* The bell on the public Home opens on top of the tabs, like a race report. */}
      <Stack.Screen name="notifications" options={{ headerShown: false }} />
      {/* The game fills the screen; a swipe during a race must not close it. */}
      <Stack.Screen
        name="game"
        options={{ headerShown: false, animation: 'fade', gestureEnabled: false }}
      />
      <Stack.Screen name="(tabs)" options={{ headerShown: false, title: t('home.title') }} />
      {/* The members' area replaces the public app after sign-in, so Back does not return to Sign in. */}
      <Stack.Screen name="members" options={{ headerShown: false, gestureEnabled: false }} />
      {/* Sign in slides up and covers the whole screen, so the photo can fill it. Close dismisses it. */}
      <Stack.Screen
        name="sign-in"
        options={{
          presentation: 'fullScreenModal',
          animation: 'slide_from_bottom',
          headerShown: false,
        }}
      />
      {/* Set your password takes Sign in's place after an invite, so it fades in over the same photo. */}
      <Stack.Screen
        name="set-password"
        options={{
          presentation: 'fullScreenModal',
          animation: 'fade',
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="forgot-password"
        options={{
          presentation: 'fullScreenModal',
          animation: 'fade',
          headerShown: false,
        }}
      />
    </Stack>
  );
}

function RootLayout() {
  const navigationTheme = useNavigationTheme();
  const scheme = useScheme();
  useOrientationLock();
  useLanguageDirection();
  const [fontsLoaded, fontError] = useFonts({ Fraunces_700Bold });
  const [started, setStarted] = useState(false);
  // If the font fails to load, the app still opens with the phone's own font.
  const ready = (fontsLoaded || fontError !== null) && started;

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  // Tapping a notification opens its page (members' pages still check sign-in themselves).
  const screens = useNavigationContainerRef();
  const openTapped = useCallback((path: string) => openTappedPage(path, screens), [screens]);
  useNotificationTaps(openTapped, ready);
  // Keeps our server's copy of this iPhone right once the person said yes to push.
  usePushRegistration(ready);

  // Sign-in is restored before the first screen, so a signed-in person never sees Welcome first.
  useEffect(() => {
    // Even if start-up fails, the app must open (signed out) rather than keep the launch picture up.
    void startUp()
      .catch(() => undefined)
      .finally(() => setStarted(true));
  }, []);

  if (!ready) return null;

  return (
    // Gestures (the welcome slide) only work inside this view, so it wraps the whole app.
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <ServerDataProvider>
          <ThemeProvider value={navigationTheme}>
            <View style={themeVariables[scheme]} className="flex-1">
              <LoadPublicContent />
              <HiddenWhenCovered>
                <RootStack />
              </HiddenWhenCovered>
              <ToastHost />
              <RefreshingPill />
              {/* The crest glides from the launch screen into the Welcome screen (decision 0024). */}
              <LockCover />
              <LaunchOverlay />
            </View>
          </ThemeProvider>
        </ServerDataProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}

export default withObserve(RootLayout);
