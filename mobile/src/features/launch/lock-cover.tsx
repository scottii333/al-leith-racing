import { type ReactNode, useEffect } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';

import { useSession } from '@/lib/session';

import { setAppCovered, showsCover, useAppCovered, useSwitchingAccount } from './app-lock';
import { UnlockScreen } from './unlock-screen';

/**
 * The unlock screen over the whole app, shown when the app comes back after a while away with Face
 * ID on. It is a cover, not a page, so the person's place and any draft stay as they were.
 */
export function LockCover() {
  const covered = useAppCovered();
  const session = useSession();
  const switching = useSwitchingAccount();
  // A cover left from a person who has since signed out must never meet the next sign-in.
  useEffect(() => {
    if (covered && !session && !switching) setAppCovered(false);
  }, [covered, session, switching]);

  const showing = showsCover({ covered, hasSession: !!session, switching });
  // Back must not reach the page under the cover, and must not leave the app from the unlock screen.
  useEffect(() => {
    if (!showing) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => back.remove();
  }, [showing]);

  if (!showing) return null;
  return (
    <View style={StyleSheet.absoluteFill} className="bg-surface" accessibilityViewIsModal>
      <UnlockScreen />
    </View>
  );
}

/**
 * The app's pages, hidden from screen readers while the cover is up. `accessibilityViewIsModal`
 * works on iPhone only, so on Android TalkBack would otherwise still reach the page underneath.
 */
export function HiddenWhenCovered({ children }: { children: ReactNode }) {
  const covered = useAppCovered();
  return (
    <View
      className="flex-1"
      accessibilityElementsHidden={covered}
      importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'}
    >
      {children}
    </View>
  );
}
