import { useQueryClient } from '@tanstack/react-query';

import { type ContentTrainer, readTrainer } from '@/lib/api/admin-content-trainers';
import { changePhoto, type PhotoChange, type PhotoResult, photoDone } from '@/lib/change-photo';
import { CONTENT_KEY } from '@/lib/content/use-content';

/** The trainer inside a kept photo's answer, or nothing for a removal or an answer we cannot read. */
export function trainerAfterPhoto(result: PhotoResult): ContentTrainer | undefined {
  return typeof result === 'string' ? undefined : readTrainer(result.saved);
}

/**
 * Sets, replaces or removes a Team trainer's public photo, then asks the admin's lists and the
 * public screens again. Our server keeps the photo only when its description exists in both languages.
 */
export function useChangeTrainerPhoto() {
  const client = useQueryClient();
  return async (trainerId: string, change: PhotoChange): Promise<PhotoResult> => {
    const result = await changePhoto({ kind: 'content-trainer', id: trainerId }, change);
    if (photoDone(result)) {
      void client.invalidateQueries({ queryKey: ['admin-content'] });
      void client.invalidateQueries({ queryKey: [...CONTENT_KEY] });
    }
    return result;
  };
}
