import { useRef, useState } from 'react';

import { useTranslation } from '@/i18n';
import { useAddWin, useEditWin } from '@/lib/api/horse-win-save';
import { type CheckedWin, checkWin, type WinProblem } from '@/lib/data/horse-win-input';
import { todayIso } from '@/lib/data/race-days';
import { showToast } from '@/lib/toast';

import { outcomeOfWinSave, type WinSaveLine } from './win-form-outcome';
import { asWinInput, EMPTY_WIN_FORM, sameWinForm, type WinForm } from './win-form-values';

/** The win being edited and how it stood, or nothing for Add a win. */
export type WinEditing = { id: string; start: WinForm };

/** Which problems belong to which box; a choice that has no problem of its own is left out. */
const PROBLEMS_OF: Partial<Record<keyof WinForm, readonly WinProblem[]>> = {
  raceName: ['raceName'],
  racecourse: ['racecourse'],
  country: ['country'],
  date: ['date', 'future'],
  jockey: ['jockey'],
  metres: ['metres'],
  time: ['time'],
  margin: ['margin'],
  odds: ['odds'],
  field: ['field'],
  prize: ['prize'],
  report: ['report'],
};

/** The boxes, their problems and the line over them; changing a box clears its own problem. */
function useWinBoxes(start: WinForm) {
  const [form, setForm] = useState<WinForm>(start);
  const [problems, setProblems] = useState<readonly WinProblem[]>([]);
  const [line, setLine] = useState<WinSaveLine>();
  const set = <K extends keyof WinForm>(key: K, value: WinForm[K]) => {
    setForm((before) => ({ ...before, [key]: value }));
    const own: readonly WinProblem[] = PROBLEMS_OF[key] ?? [];
    setProblems((before) => before.filter((problem) => !own.includes(problem)));
    setLine(undefined);
  };
  const reset = () => {
    setForm(start);
    setProblems([]);
    setLine(undefined);
  };
  return { form, set, problems, setProblems, line, setLine, reset };
}

/** Add or Edit, and the words of its toast once our server kept the win. */
function useSendWin(horseId: string, editing: WinEditing | undefined) {
  const add = useAddWin();
  const edit = useEditWin();
  if (!editing)
    return { send: (win: CheckedWin) => add(horseId, win), kept: 'horseWins.added' } as const;
  return { send: (win: CheckedWin) => edit(editing.id, win), kept: 'horseWins.updated' } as const;
}

/**
 * The win form's boxes, its problems, and its save (Add or Edit). The phone checks the boxes, then
 * our server checks again and keeps the win for the trainer who added the horse (rule R28).
 */
export function useWinForm(horseId: string, onDone: () => void, editing?: WinEditing) {
  const { send, kept } = useSendWin(horseId, editing);
  const { t } = useTranslation();
  const start = editing?.start ?? EMPTY_WIN_FORM;
  const { form, set, problems, setProblems, line, setLine, reset } = useWinBoxes(start);
  // Counts the times the sheet was closed, so a late answer never writes on a sheet opened again.
  const closes = useRef(0);

  const cancel = () => {
    closes.current += 1;
    reset();
    onDone();
  };

  const save = async () => {
    const result = checkWin(asWinInput(form), todayIso());
    if (!result.ok) {
      setProblems(result.problems);
      return;
    }
    setLine(undefined);
    const opened = closes.current;
    const outcome = outcomeOfWinSave(await send(result.win));
    if (opened !== closes.current) return;
    if (outcome.done) {
      cancel();
      showToast(t(kept));
      return;
    }
    setLine(outcome.line);
  };

  return { form, set, problems, line, save, cancel, changed: !sameWinForm(form, start) };
}
