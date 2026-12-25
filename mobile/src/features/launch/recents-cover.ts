import { Platform } from 'react-native';

import { getSession, onSessionChange } from '@/lib/session';

import { RecentsCover } from '../../../modules/recents-cover';

let watching = false;

/**
 * While someone is signed in, Android's recent-apps screen shows an empty page instead of their things.
 * Set at sign-in and not on leaving, because Android may take its picture before the app knows.
 */
export function hideFromRecentsWhileSignedIn() {
  const cover = RecentsCover;
  if (Platform.OS !== 'android' || !cover || watching) return;
  watching = true;
  let told: boolean | undefined;
  const tell = () => {
    const signedIn = getSession() !== undefined;
    if (signedIn === told) return;
    told = signedIn;
    // A failure never stops the app, and the next change of the session tries again.
    cover.setHidden(signedIn).catch(() => (told = undefined));
  };
  tell();
  onSessionChange(tell);
}
