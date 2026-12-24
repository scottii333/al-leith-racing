import { type ReactNode, useEffect } from 'react';
import { Keyboard, Modal, Platform, StyleSheet, View } from 'react-native';
import { FullWindowOverlay } from 'react-native-screens';

import { useSession } from '@/lib/session';

import { setAppCovered, showsCover, useAppCovered, useSwitchingAccount } from './app-lock';
import { releaseHeldPage } from './held-page';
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

  // A page asked for behind the lock opens once the lock lifts.
  useEffect(() => {
    if (!covered) releaseHeldPage();
  }, [covered]);

  const showing = showsCover({ covered, hasSession: !!session, switching });
  // The keyboard has its own window, so it would stay above the cover.
  useEffect(() => {
    if (showing) Keyboard.dismiss();
  }, [showing]);

  if (!showing) return null;
  return (
    <AboveEverything>
      <View style={StyleSheet.absoluteFill} className="bg-surface" accessibilityViewIsModal>
        <UnlockScreen />
      </View>
    </AboveEverything>
  );
}

/** A plain view would sit under the sheets and popups the phone opens over the app, so a cover uses its own layer. */
export function AboveEverything({ children }: { children: ReactNode }) {
  if (Platform.OS === 'ios') return <FullWindowOverlay>{children}</FullWindowOverlay>;
  // Android's Back asks a Modal to close; the lock ignores it.
  return (
    <Modal
      visible
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={ignore}
    >
      {children}
    </Modal>
  );
}

const ignore = () => undefined;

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
