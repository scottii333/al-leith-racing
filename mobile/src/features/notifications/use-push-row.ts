import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking } from 'react-native';

import { currentPushPermission, registerThisPhone } from '@/lib/notifications/push';
import { pressPushRow, type PushRow, pushRowFor } from '@/lib/notifications/push-row';

/**
 * A row that offers push messages (the visitors' bell page, a member's Settings): what it offers now,
 * and what a tap does. It looks again when the app comes back, since Settings may have changed it.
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
      if (next === 'none' && shown.current !== 'none') await registerThisPhone(false);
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
      ask: () => registerThisPhone(true),
      openSettings: () => Linking.openSettings(),
    });
    await lookAgain.current();
  }, [row]);

  return { row, press };
}
