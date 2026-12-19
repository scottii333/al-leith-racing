import { type MessageKey, useTranslation } from '@/i18n';
import type { ContentTrainer } from '@/lib/api/admin-content-trainers';
import { useTrainerWrites } from '@/lib/api/admin-content-trainers-write';

import { askVisibility, showVisibilityFailure } from '../shared/content-asks';
import { shownName } from './trainer-list';

/**
 * Hiding and bringing back a trainer from the editor: ask first, send, then `finish` goes back to
 * the list with a short toast and without asking about unsaved changes.
 */
export function useTrainerVisibility(
  trainer: ContentTrainer | undefined,
  finish: (toast: MessageKey) => void,
) {
  const { t, language } = useTranslation();
  const writes = useTrainerWrites();

  return (action: 'hide' | 'restore') => {
    if (!trainer) return;
    const words = { action, kind: 'trainer', name: shownName(trainer, language), t } as const;
    askVisibility(words, async () => {
      const result = await (action === 'hide'
        ? writes.hide(trainer.id)
        : writes.restore(trainer.id));
      if (!result.ok) return showVisibilityFailure(words, result.problem);
      finish(
        action === 'hide'
          ? 'adminContent.trainers.hiddenToast'
          : 'adminContent.trainers.restoredToast',
      );
    });
  };
}
