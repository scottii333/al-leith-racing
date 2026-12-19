import { useEffect, useRef } from 'react';

import { useMarkAllRead } from '@/lib/api/notifications-unread';

import { shouldMarkRead, type VisitMoment } from './mark-read';

/**
 * Tells our server the list was seen once this visit's answer is on screen, so the bell's number
 * goes away. A failure is tried again with the next answer, a pull down or a later visit.
 */
export function useMarkRead(moment: VisitMoment) {
  const markAllRead = useMarkAllRead();
  const marking = useRef(false);
  const ready = shouldMarkRead(moment);
  const { answeredAt } = moment;
  useEffect(() => {
    if (!ready || marking.current) return;
    marking.current = true;
    void markAllRead().finally(() => {
      marking.current = false;
    });
  }, [ready, answeredAt, markAllRead]);
}
