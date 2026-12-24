import { useState } from 'react';

import { SAVE_PROBLEM_WORDS } from '@/components/ui/save-problem-text';
import { usePhotoPicker } from '@/hooks/use-photo-picker';
import type { MessageKey } from '@/i18n';
import type { ContentTrainer } from '@/lib/api/admin-content-trainers';
import { trainerAfterPhoto, useChangeTrainerPhoto } from '@/lib/api/admin-content-trainers-photo';
import type { SaveProblem } from '@/lib/api/save-problem';
import type { PhotoChange } from '@/lib/change-photo';

/** What the photo row shows: the photo, the wait while one is sent or taken away, or why that did not work. */
export type PhotoState =
  | { status: 'idle' }
  | { status: 'sending' | 'removing' }
  | { status: 'failed'; words: MessageKey; button: { title: MessageKey; press: () => void } };

type Parts = {
  trainer: ContentTrainer;
  /** Keeps the typed description first, because our server takes a photo only with its description. False means it did not. */
  keepText: () => Promise<boolean>;
  /** The trainer as our server holds it after the photo changed. */
  onKept: (trainer: ContentTrainer) => void;
  /** Asks the list again, for the answer to a removal, which has no body. */
  reload: () => Promise<readonly ContentTrainer[] | undefined>;
  /** Someone else changed the trainer meanwhile, so the form must be reloaded. */
  onConflict: () => void;
};

const failedWords = (result: 'upload-failed' | SaveProblem): MessageKey =>
  result === 'upload-failed'
    ? 'adminContent.trainers.photo.nothingChanged'
    : SAVE_PROBLEM_WORDS[result];

/** Sending, replacing and removing a trainer's photo, one request at a time, as the photo row draws it. */
export function useTrainerPhoto({ trainer, keepText, onKept, reload, onConflict }: Parts) {
  const changePhoto = useChangeTrainerPhoto();
  const [state, setState] = useState<PhotoState>({ status: 'idle' });

  // The answer to a removal has no body, so the list says what version our server holds now.
  const adoptFromList = async () => {
    const fresh = (await reload())?.find((other) => other.id === trainer.id);
    if (fresh && fresh.version === trainer.version + 1) onKept(fresh);
    else onConflict();
  };

  const run = async (change: PhotoChange, status: 'sending' | 'removing') => {
    setState({ status });
    const result = await changePhoto(trainer.id, change);
    if (typeof result === 'string' && result !== 'removed') {
      // On a full day the same photo fails again, so the row only offers to go back.
      const button =
        result === 'daily-files'
          ? ({ title: 'common.ok', press: () => setState({ status: 'idle' }) } as const)
          : ({ title: 'loadProblem.retry', press: () => void start(change) } as const);
      return setState({ status: 'failed', words: failedWords(result), button });
    }
    const kept = trainerAfterPhoto(result);
    if (kept) onKept(kept);
    else await adoptFromList();
    setState({ status: 'idle' });
  };

  const start = async (change: PhotoChange) => {
    if (change.kind === 'set' && !(await keepText())) return;
    await run(change, change.kind === 'set' ? 'sending' : 'removing');
  };

  const choose = usePhotoPicker((photo) => void start({ kind: 'set', photo }));
  return { state, choose, remove: () => void start({ kind: 'remove' }) };
}
