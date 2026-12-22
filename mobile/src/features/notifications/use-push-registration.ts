import { useEffect } from 'react';

import { useTranslation } from '@/i18n';
import { setBeforeSignOut } from '@/lib/auth/sign-out-steps';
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
    if (ready) void registerPhoneForPush(signedIn, false);
  }, [ready, signedIn, userId, language]);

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
