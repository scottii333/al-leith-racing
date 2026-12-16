import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { useUpdatesSeen } from '@/lib/api/updates-seen';

/**
 * Marks Updates as seen each time the feed is opened, once it has loaded, and again when a newer
 * update loads while it is open (pull to refresh, or the app back in front). Trainers are never counted.
 */
export function useMarkUpdatesSeen() {
  const { newest, markSeen } = useUpdatesSeen();
  useFocusEffect(
    useCallback(() => {
      if (newest !== undefined) void markSeen();
    }, [newest, markSeen]),
  );
}
