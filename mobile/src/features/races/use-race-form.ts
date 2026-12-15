import { useState } from 'react';

import { toIsoDate, toTime } from '@/components/ui/date-field';
import { sayNeedsServer } from '@/features/admin/needs-server';
import { useTranslation } from '@/i18n';
import { todayIso } from '@/lib/data/race-days';
import type { StableHorse } from '@/lib/data/stable-horses';
import { checkRace, type RaceProblem } from '@/lib/data/trainer-races';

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

/**
 * The Add a race form's boxes, its problems, and Add. Add checks the boxes, then says our server is
 * needed to keep the race (issue #156).
 */
export function useRaceForm(horses: readonly StableHorse[], onDone: () => void) {
  const { t } = useTranslation();
  const [form, setForm] = useState<RaceForm>(EMPTY);
  const [problems, setProblems] = useState<readonly RaceProblem[]>([]);

  // Changing a box clears its own problem, so the red goes away as soon as it is fixed.
  const set = <K extends keyof RaceForm>(key: K, value: RaceForm[K]) => {
    setForm((before) => ({ ...before, [key]: value }));
    setProblems((before) => before.filter((problem) => !PROBLEMS_OF[key].includes(problem)));
  };

  const reset = () => {
    setForm(EMPTY);
    setProblems([]);
  };

  const cancel = () => {
    reset();
    onDone();
  };

  const save = () => {
    const result = checkRace(
      {
        ...form,
        date: form.date ? toIsoDate(form.date) : undefined,
        time: form.time ? toTime(form.time) : undefined,
      },
      horses,
      todayIso(),
    );
    if (!result.ok) {
      setProblems(result.problems);
      return;
    }
    sayNeedsServer(t, cancel);
  };

  return { form, set, problems, save, cancel };
}
