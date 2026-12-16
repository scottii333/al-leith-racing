import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { shouldMarkSeen, useUpdatesSeen } from '@/lib/api/updates-seen';

/**
 * Each time an owner or the admin opens Updates, the feed is asked again, and Updates is marked seen
 * once that answer is shown. A newer update loaded while it stays open (pull down, back to the app) is marked too.
 */
export function useMarkUpdatesSeen() {
  const { allowed, refresh, markSeen, ...feed } = useUpdatesSeen();
  const [openedAt, setOpenedAt] = useState<number>();
  useFocusEffect(
    useCallback(() => {
      if (!allowed) return;
      setOpenedAt(Date.now());
      void refresh();
      return () => setOpenedAt(undefined);
    }, [allowed, refresh]),
  );
  const ready = openedAt !== undefined && shouldMarkSeen({ ...feed, openedAt });
  const { newest } = feed;
  useEffect(() => {
    if (ready && newest !== undefined) void markSeen(newest);
  }, [ready, newest, markSeen]);
}
