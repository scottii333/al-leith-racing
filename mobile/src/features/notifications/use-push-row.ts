import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking } from 'react-native';

import { currentPushPermission, registerPhoneForPush } from '@/lib/notifications/push';
import { pressPushRow, type PushRow, pushRowFor } from '@/lib/notifications/push-row';

/**
 * The row for people with no account: what it offers now, and what a tap does. It looks again when
 * the app comes back, because the person may have changed the answer in the phone's Settings.
 */
export function usePushRow(): { row: PushRow; press: () => Promise<void> } {
  const [row, setRow] = useState<PushRow>('none');
  const shown = useRef<PushRow>('none');
  const lookAgain = useRef<() => Promise<void>>(async () => undefined);

  useEffect(() => {
    let stopped = false;
    const look = async () => {
      const next = pushRowFor(await currentPushPermission());
      // A yes given in Settings reaches our server here, since nothing else would send it.
      if (next === 'none' && shown.current !== 'none') await registerPhoneForPush(false, false);
      if (stopped) return;
      shown.current = next;
      setRow(next);
    };
    lookAgain.current = look;
    void look();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void look();
    });
    return () => {
      stopped = true;
      subscription.remove();
    };
  }, []);

  const press = useCallback(async () => {
    await pressPushRow(row, {
      ask: () => registerPhoneForPush(false, true),
      openSettings: () => Linking.openSettings(),
    });
    await lookAgain.current();
  }, [row]);

  return { row, press };
}
