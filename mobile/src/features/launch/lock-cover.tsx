import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { useSession } from '@/lib/session';

import { setAppCovered, useAppCovered } from './app-lock';
import { UnlockScreen } from './unlock-screen';

/**
 * The unlock screen over the whole app, shown when the app comes back after a while away with Face
 * ID on. It is a cover, not a page, so the person's place and any draft stay as they were.
 */
export function LockCover() {
  const covered = useAppCovered();
  const session = useSession();
  // A cover left from a person who has since signed out must never meet the next sign-in.
  useEffect(() => {
    if (covered && !session) setAppCovered(false);
  }, [covered, session]);

  if (!covered || !session) return null;
  return (
    <View style={StyleSheet.absoluteFill} className="bg-surface" accessibilityViewIsModal>
      <UnlockScreen />
    </View>
  );
}
