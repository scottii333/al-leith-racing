import { useRef, useState } from 'react';

import { toIsoDate, toTime } from '@/components/ui/date-field';
import { useTranslation } from '@/i18n';
import type { ServerHorse } from '@/lib/api/horses';
import { toRaceEntry, useAddRace } from '@/lib/api/trainer-races';
import { todayIso } from '@/lib/data/race-days';
import { checkRace, type RaceProblem } from '@/lib/data/trainer-races';
import { showToast } from '@/lib/toast';

import { outcomeOfRaceAdd, type RaceSaveLine } from './race-form-outcome';

const EMPTY = {
  horseKey: undefined as string | undefined,
  race: '',
  racecourse: '',
  date: undefined as Date | undefined,
  time: undefined as Date | undefined,
  metres: '',
  raceClass: '',
};

export type RaceForm = typeof EMPTY;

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

/** The picked day and time as the checks read them: "2026-11-22" and "14:30". */
const asInput = (form: RaceForm) => ({
  ...form,
  date: form.date ? toIsoDate(form.date) : undefined,
  time: form.time ? toTime(form.time) : undefined,
});

/**
 * The Add a race form's boxes, its problems, and Add. Add checks the boxes on the phone, then our
 * server checks again and keeps the race for the signed-in trainer (rule R7).
 */
export function useRaceForm(horses: readonly ServerHorse[], onDone: () => void) {
  const add = useAddRace();
  const { t } = useTranslation();
  const [form, setForm] = useState<RaceForm>(EMPTY);
  const [problems, setProblems] = useState<readonly RaceProblem[]>([]);
  const [line, setLine] = useState<RaceSaveLine>();
  // Counts the times the sheet was closed, so a late answer never writes on a sheet opened again.
  const closes = useRef(0);

  // Changing a box clears its own problem, so the red goes away as soon as it is fixed.
  const set = <K extends keyof RaceForm>(key: K, value: RaceForm[K]) => {
    setForm((before) => ({ ...before, [key]: value }));
    setProblems((before) => before.filter((problem) => !PROBLEMS_OF[key].includes(problem)));
    setLine(undefined);
  };

  const cancel = () => {
    closes.current += 1;
    setForm(EMPTY);
    setProblems([]);
    setLine(undefined);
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
    const outcome = outcomeOfRaceAdd(await add(toRaceEntry(result.race)));
    if (opened !== closes.current) return;
    if (outcome.done) {
      cancel();
      showToast(t('trainerRaces.form.added'));
      return;
    }
    setProblems(outcome.problems);
    setLine(outcome.line);
  };

  return { form, set, problems, line, save, cancel };
}
