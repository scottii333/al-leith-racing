import { useEffect, useRef } from 'react';

import { useRecordView } from '@/lib/api/update-views';

/** How long a photo stays on screen before it counts as seen, so scrolling past does not. */
export const PHOTO_SEEN_AFTER_MS = 1000;

/** Calls `record` after the wait; the returned function stops it. */
export function startPhotoTimer(record: () => void, wait = PHOTO_SEEN_AFTER_MS): () => void {
  const timer = setTimeout(record, wait);
  return () => clearTimeout(timer);
}

/** Records one view of an update once its photo has stayed on screen, as a played video does. */
export function usePhotoView(postKey: string, active: boolean) {
  const recordView = useRecordView();
  const latest = useRef(recordView);
  useEffect(() => {
    latest.current = recordView;
  });
  const done = useRef(false);
  useEffect(() => {
    if (!active || done.current) return undefined;
    return startPhotoTimer(() => {
      done.current = true;
      latest.current(postKey);
    });
  }, [active, postKey]);
}
