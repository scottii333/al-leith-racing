import { useState } from 'react';

import { photoCacheKey, photoToShow } from '@/lib/photo-url';

/**
 * The photo to draw, and what to call when it fails to load: after a failure the same picture is
 * not tried again, so the logo or initials stay instead of an empty hole.
 */
export function useWorkingPhoto(link: string | undefined) {
  const [failedKey, setFailedKey] = useState<string>();
  return {
    url: photoToShow(link, failedKey),
    onError: () => {
      if (link) setFailedKey(photoCacheKey(link));
    },
  };
}
