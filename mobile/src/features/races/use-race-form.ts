import { useRef, useState } from 'react';

import { useTranslation } from '@/i18n';
import type { ServerHorse } from '@/lib/api/horses';
import { type RaceEntry, toRaceEntry, useAddRace, useEditRace } from '@/lib/api/trainer-races';
import { todayIso } from '@/lib/data/race-days';
import { checkRace, type RaceProblem } from '@/lib/data/trainer-races';
import { showToast } from '@/lib/toast';

import { outcomeOfRaceAdd, type RaceSaveLine } from './race-form-outcome';
import { asInput, EMPTY_RACE_FORM, type RaceForm, sameRaceForm } from './race-form-values';

/** The race being edited and how it stood, or nothing for Add a race. */
export type RaceEditing = { id: string; start: RaceForm };

/** Which problems belong to which box. */
const PROBLEMS_OF: Record<keyof RaceForm, readonly RaceProblem[]> = {
  horseKey: ['horse'],
  race: ['race'],
  racecourse: ['racecourse'],
  date: ['date', 'past'],
  time: ['time'],
  metres: ['metres'],
  raceClass: ['raceClass'],
};

/** The boxes, their problems and the line over them; changing a box clears its own problem. */
function useRaceBoxes(start: RaceForm) {
  const [form, setForm] = useState<RaceForm>(start);
  const [problems, setProblems] = useState<readonly RaceProblem[]>([]);
  const [line, setLine] = useState<RaceSaveLine>();
  const set = <K extends keyof RaceForm>(key: K, value: RaceForm[K]) => {
    setForm((before) => ({ ...before, [key]: value }));
    setProblems((before) => before.filter((problem) => !PROBLEMS_OF[key].includes(problem)));
    setLine(undefined);
  };
  const reset = () => {
    setForm(start);
    setProblems([]);
    setLine(undefined);
  };
  return { form, set, problems, setProblems, line, setLine, reset };
}

/** Add or Edit, and the words of its toast once our server kept the race. */
function useSendRace(editing: RaceEditing | undefined) {
  const add = useAddRace();
  const edit = useEditRace();
  if (!editing) return { send: add, kept: 'trainerRaces.form.added' } as const;
  return { send: (entry: RaceEntry) => edit(editing.id, entry), kept: 'race.updated' } as const;
}

/**
 * The race form's boxes, its problems, and its save (Add or Edit). The boxes are checked on the
 * phone, then our server checks again and keeps the race for the signed-in trainer (rule R7).
 */
export function useRaceForm(
  horses: readonly ServerHorse[],
  onDone: () => void,
  editing?: RaceEditing,
) {
  const { send, kept } = useSendRace(editing);
  const { t } = useTranslation();
  const start = editing?.start ?? EMPTY_RACE_FORM;
  const { form, set, problems, setProblems, line, setLine, reset } = useRaceBoxes(start);
  // Counts the times the sheet was closed, so a late answer never writes on a sheet opened again.
  const closes = useRef(0);

  const cancel = () => {
    closes.current += 1;
    reset();
    onDone();
  };

  const save = async () => {
    const result = checkRace(asInput(form), horses, todayIso());
    if (!result.ok) {
      setProblems(result.problems);
      return;
    }
    setLine(undefined);
    const opened = closes.current;
    const outcome = outcomeOfRaceAdd(await send(toRaceEntry(result.race)));
    if (opened !== closes.current) return;
    if (outcome.done) {
      cancel();
      showToast(t(kept));
      return;
    }
    setProblems(outcome.problems);
    setLine(outcome.line);
  };

  return { form, set, problems, line, save, cancel, changed: !sameRaceForm(form, start) };
}
