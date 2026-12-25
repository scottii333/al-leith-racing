import { useIsFocused } from 'expo-router';
import { useEffect, useRef } from 'react';

import { useAppCovered } from '@/features/launch/app-lock';
import { useMarkAllRead } from '@/lib/api/notifications-unread';

import { shouldMarkRead, type VisitMoment } from './mark-read';

/**
 * Tells our server the list was seen once this visit's answer is on screen, so the bell's number
 * goes away. A failure is tried again with the next answer, a pull down or a later visit.
 */
export function useMarkRead(moment: Omit<VisitMoment, 'onScreen'>) {
  const markAllRead = useMarkAllRead();
  const marking = useRef(false);
  // The list stays mounted under a page it opened and still hears from our server there.
  const focused = useIsFocused();
  const covered = useAppCovered();
  const ready = shouldMarkRead({ ...moment, onScreen: focused && !covered });
  const { answeredAt } = moment;
  useEffect(() => {
    if (!ready || marking.current) return;
    marking.current = true;
    void markAllRead().finally(() => {
      marking.current = false;
    });
  }, [ready, answeredAt, markAllRead]);
}
