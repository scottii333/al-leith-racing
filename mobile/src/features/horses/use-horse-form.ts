import { useState } from 'react';

import { sayNeedsServer } from '@/features/admin/needs-server';
import { useTranslation } from '@/i18n';
import { checkHorse, type HorseInput, type HorseProblem } from '@/lib/data/horse-input';
import { getStableHorses } from '@/lib/data/stable-horses';
import { pickPhoto } from '@/lib/pick-photo';

const EMPTY: HorseInput = { name: '', foaled: '' };

/** Which problems belong to which box. */
const PROBLEMS_OF: Partial<Record<keyof HorseInput, readonly HorseProblem[]>> = {
  name: ['name', 'duplicate'],
  foaled: ['foaled'],
};

/**
 * Add a horse's boxes, its problems, the photo, and Add. Add checks the boxes, then says our server is
 * needed to keep the horse (issue #156).
 */
export function useHorseForm(onDone: () => void) {
  const { t } = useTranslation();
  const [form, setForm] = useState<HorseInput>(EMPTY);
  const [problems, setProblems] = useState<readonly HorseProblem[]>([]);
  const [photoProblem, setPhotoProblem] = useState<'tooLarge' | 'wrongType' | 'pickFailed'>();

  // Changing a box clears its own problem, so the red goes away as soon as it is fixed.
  const set = <K extends keyof HorseInput>(key: K, value: HorseInput[K]) => {
    setForm((before) => ({ ...before, [key]: value }));
    const own: readonly HorseProblem[] = PROBLEMS_OF[key] ?? [];
    setProblems((before) => before.filter((problem) => !own.includes(problem)));
  };

  const choosePhoto = async () => {
    // The picker can fail on a photo the phone cannot read; the person is told instead of nothing happening.
    const picked = await pickPhoto([4, 3]).catch(() => 'failed' as const);
    if (picked === 'failed') {
      setPhotoProblem('pickFailed');
      return;
    }
    if (!picked) return;
    if (!picked.ok) {
      setPhotoProblem(picked.problem);
      return;
    }
    setPhotoProblem(undefined);
    set('photo', { uri: picked.photo.uri });
  };

  const cancel = () => {
    setForm(EMPTY);
    setProblems([]);
    setPhotoProblem(undefined);
    onDone();
  };

  const save = () => {
    const result = checkHorse(form, getStableHorses(), new Date().getFullYear());
    if (!result.ok) {
      setProblems(result.problems);
      return;
    }
    sayNeedsServer(t, cancel);
  };

  return { form, set, problems, photoProblem, choosePhoto, save, cancel };
}
