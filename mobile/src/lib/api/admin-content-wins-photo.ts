import { useQueryClient } from '@tanstack/react-query';

import { changePhoto, type PhotoChange, type PhotoResult, photoDone } from '@/lib/change-photo';
import { CONTENT_KEY } from '@/lib/content/use-content';

import { readAdminWin } from './admin-content-wins';

/** Which of a win's two photos: the win's own, or the second one for its race report. */
export type WinPhotoSlot = 'photo' | 'news-photo';

/** The win inside a kept photo's answer, or nothing for an answer we cannot read. */
export function winAfterPhoto(result: PhotoResult) {
  return typeof result === 'string' ? undefined : readAdminWin(result.saved);
}

/**
 * Sets or replaces one photo of a public win, then asks the admin's lists and the public screens
 * again. Our server keeps the photo only when its description exists in both languages.
 */
export function useChangeWinPhoto() {
  const client = useQueryClient();
  return async (winId: string, slot: WinPhotoSlot, change: PhotoChange): Promise<PhotoResult> => {
    const result = await changePhoto({ kind: 'content-win', id: winId, slot }, change);
    if (photoDone(result)) {
      void client.invalidateQueries({ queryKey: ['admin-content'] });
      void client.invalidateQueries({ queryKey: [...CONTENT_KEY] });
    }
    return result;
  };
}
