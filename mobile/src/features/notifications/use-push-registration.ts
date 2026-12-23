import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useTranslation } from '@/i18n';
import { setAfterSignOut, setBeforeSignOut } from '@/lib/auth/sign-out-steps';
import {
  forgetPhoneForPush,
  onPushAddressChange,
  registerNewPushAddress,
  registerPhoneForPush,
} from '@/lib/notifications/push';
import { useSession } from '@/lib/session';

/**
 * Keeps our server's copy of this iPhone right: its address, its language and whose it is, whenever
 * the person has already said yes to push. It never asks a question (the sign-in question does), and
 * at sign out it makes our server forget the phone first, so the next person never gets this one's news.
 */
export function usePushRegistration(ready: boolean) {
  const { language } = useTranslation();
  const userId = useSession()?.userId;
  const signedIn = userId !== undefined;

  useEffect(() => {
    if (!ready) return;
    void registerPhoneForPush(signedIn, false);
    // Also on each return, so a message that failed offline (such as after a sign-out) gets through.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void registerPhoneForPush(signedIn, false);
    });
    return () => subscription.remove();
  }, [ready, signedIn, userId, language]);

  // A sign-out with no session on screen changes nothing above, so it is told here.
  useEffect(() => {
    setAfterSignOut(() => void registerPhoneForPush(false, false));
    return () => setAfterSignOut(undefined);
  }, []);

  useEffect(() => {
    if (!ready) return;
    return onPushAddressChange((address) => void registerNewPushAddress(address, signedIn));
  }, [ready, signedIn]);

  useEffect(() => {
    if (!signedIn) return;
    setBeforeSignOut(() => forgetPhoneForPush(true));
    return () => setBeforeSignOut(undefined);
  }, [signedIn]);
}
