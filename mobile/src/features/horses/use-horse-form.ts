import { useRef, useState } from 'react';

import { useTranslation } from '@/i18n';
import { useEditHorse } from '@/lib/api/edit-horse';
import { useAddHorse } from '@/lib/api/horses';
import type { SaveProblem } from '@/lib/api/save-problem';
import type { CheckedHorse, HorseInput, HorseProblem } from '@/lib/data/horse-input';
import { todayIso } from '@/lib/data/race-days';
import { showToast } from '@/lib/toast';

import { checkHorseForm, type HorseEditing, horseChanged } from './horse-editing';
import { outcomeOfAdd } from './horse-form-outcome';

const EMPTY: HorseInput = { name: '', foaled: '', colour: '', sire: '', dam: '' };

/** Which problems belong to which box. */
const PROBLEMS_OF: Partial<Record<keyof HorseInput, readonly HorseProblem[]>> = {
  name: ['name', 'duplicate', 'wins'],
  foaled: ['foaled'],
  colour: ['colour'],
  sire: ['sire'],
  dam: ['dam'],
};

/** The boxes, their problems and Cancel; a late answer never writes on a sheet closed and opened again. */
function useHorseFields(start: HorseInput, onDone: () => void) {
  const [form, setForm] = useState<HorseInput>(start);
  const [problems, setProblems] = useState<readonly HorseProblem[]>([]);
  const [saveProblem, setSaveProblem] = useState<SaveProblem>();
  // Counts the times the sheet was closed.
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
    setForm(start);
    setProblems([]);
    setSaveProblem(undefined);
    onDone();
  };

  return { form, problems, setProblems, saveProblem, setSaveProblem, closes, set, cancel };
}

/** Sends the checked horse: a new one to Add, or the edited one to Edit. */
function useSendHorse(editing: HorseEditing | undefined) {
  const add = useAddHorse();
  const edit = useEditHorse();
  return (horse: CheckedHorse) => (editing ? edit(editing.id, horse) : add(horse));
}

/**
 * A horse's boxes, its problems, and Add (or Save, when `editing` is given and the boxes start
 * filled in). The phone checks the boxes, then our server checks again; Add keeps the horse for the
 * signed-in trainer, and Save only for the trainer who added it (rule R9).
 */
export function useHorseForm(
  existing: readonly { key: string }[],
  onDone: () => void,
  editing?: HorseEditing,
) {
  const { t } = useTranslation();
  const send = useSendHorse(editing);
  const start = editing?.start ?? EMPTY;
  const fields = useHorseFields(start, onDone);
  const { form, setProblems, setSaveProblem, closes, cancel } = fields;

  const save = async () => {
    // The UAE's year, the one our server checks the year foaled against.
    const result = checkHorseForm(form, existing, Number(todayIso().slice(0, 4)), editing);
    if (!result.ok) {
      setProblems(result.problems);
      return;
    }
    setSaveProblem(undefined);
    const opened = closes.current;
    const outcome = outcomeOfAdd(await send(result.horse));
    if (opened !== closes.current) return;
    if (outcome.done) {
      cancel();
      showToast(t(editing ? 'horseActions.updated' : 'addHorse.added'));
      editing?.onSaved(result.horse.name);
      return;
    }
    setProblems(outcome.problems);
    setSaveProblem(outcome.saveProblem);
  };

  return {
    form,
    set: fields.set,
    problems: fields.problems,
    saveProblem: fields.saveProblem,
    save,
    cancel,
    changed: editing ? horseChanged(form, start) : true,
    editing: editing !== undefined,
  };
}
