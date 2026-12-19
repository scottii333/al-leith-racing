import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

import { useTranslation } from '@/i18n';
import type { ContentTrainer } from '@/lib/api/admin-content-trainers';
import { useTrainerWrites } from '@/lib/api/admin-content-trainers-write';
import { showToast } from '@/lib/toast';

import { askVisibility, showVisibilityFailure } from '../shared/content-asks';
import { shownName } from './trainer-list';

/**
 * Hiding and bringing back a trainer from the editor: ask first, send, then go back to the list with
 * a short toast. `left` is true from the moment it worked, so leaving does not ask about changes.
 */
export function useTrainerVisibility(trainer: ContentTrainer | undefined) {
  const { t, language } = useTranslation();
  const router = useRouter();
  const writes = useTrainerWrites();
  const [done, setDone] = useState<'hide' | 'restore'>();

  useEffect(() => {
    if (!done) return;
    router.back();
    showToast(t(`adminContent.trainers.${done === 'hide' ? 'hiddenToast' : 'restoredToast'}`));
  }, [done, router, t]);

  const ask = (action: 'hide' | 'restore') => {
    if (!trainer) return;
    const words = { action, kind: 'trainer', name: shownName(trainer, language), t } as const;
    askVisibility(words, async () => {
      const result = await (action === 'hide'
        ? writes.hide(trainer.id)
        : writes.restore(trainer.id));
      if (result.ok) setDone(action);
      else showVisibilityFailure(words, result.problem);
    });
  };

  return { ask, left: done !== undefined };
}
