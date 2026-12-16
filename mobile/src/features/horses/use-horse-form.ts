import { useRef, useState } from 'react';

import { useTranslation } from '@/i18n';
import { useAddHorse } from '@/lib/api/horses';
import type { SaveProblem } from '@/lib/api/save-problem';
import { checkHorse, type HorseInput, type HorseProblem } from '@/lib/data/horse-input';
import { todayIso } from '@/lib/data/race-days';
import { showToast } from '@/lib/toast';

import { outcomeOfAdd } from './horse-form-outcome';

const EMPTY: HorseInput = { name: '', foaled: '' };

/** Which problems belong to which box. */
const PROBLEMS_OF: Partial<Record<keyof HorseInput, readonly HorseProblem[]>> = {
  name: ['name', 'duplicate'],
  foaled: ['foaled'],
};

/**
 * Add a horse's boxes, its problems, and Add. Add checks the boxes on the phone, then our server
 * checks again and keeps the horse for the signed-in trainer (rule R9).
 */
export function useHorseForm(existing: readonly { key: string }[], onDone: () => void) {
  const add = useAddHorse();
  const { t } = useTranslation();
  const [form, setForm] = useState<HorseInput>(EMPTY);
  const [problems, setProblems] = useState<readonly HorseProblem[]>([]);
  const [saveProblem, setSaveProblem] = useState<SaveProblem>();
  // Counts the times the sheet was closed, so a late answer never writes on a sheet opened again.
  const closes = useRef(0);

  // Changing a box clears its own problem, so the red goes away as soon as it is fixed.
  const set = <K extends keyof HorseInput>(key: K, value: HorseInput[K]) => {
    setForm((before) => ({ ...before, [key]: value }));
    const own: readonly HorseProblem[] = PROBLEMS_OF[key] ?? [];
    setProblems((before) => before.filter((problem) => !own.includes(problem)));
    setSaveProblem(undefined);
  };

  const cancel = () => {
    closes.current += 1;
    setForm(EMPTY);
    setProblems([]);
    setSaveProblem(undefined);
    onDone();
  };

  const save = async () => {
    // The UAE's year, the one our server checks the year foaled against.
    const result = checkHorse(form, existing, Number(todayIso().slice(0, 4)));
    if (!result.ok) {
      setProblems(result.problems);
      return;
    }
    setSaveProblem(undefined);
    const opened = closes.current;
    const outcome = outcomeOfAdd(await add(result.horse));
    if (opened !== closes.current) return;
    if (outcome.done) {
      cancel();
      showToast(t('addHorse.added'));
      return;
    }
    setProblems(outcome.problems);
    setSaveProblem(outcome.saveProblem);
  };

  return { form, set, problems, saveProblem, save, cancel };
}
