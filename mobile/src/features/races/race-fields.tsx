import { DateField } from '@/components/ui/date-field';
import { Pair } from '@/components/ui/pair';
import { TextField } from '@/components/ui/text-field';
import { useNextField } from '@/hooks/use-next-field';
import { useTranslation } from '@/i18n';
import { onlyDigits } from '@/lib/ascii-digits';
import { RACE_LIMITS, type RaceProblem } from '@/lib/data/trainer-races';

import type { RaceForm } from './race-form-values';

export type RaceFieldsProps = {
  form: RaceForm;
  set: <K extends keyof RaceForm>(key: K, value: RaceForm[K]) => void;
  problems: readonly RaceProblem[];
};

/** The race's own boxes: name, racecourse, date, with the optional time beside it, then the optional distance and class. */
export function RaceFields({ form, set, problems }: RaceFieldsProps) {
  const { t } = useTranslation();
  // The date and time pickers sit between the two pairs of boxes, so each pair has its own Next.
  const named = useNextField(2);
  const extra = useNextField(2);
  const error = (problem: RaceProblem) =>
    problems.includes(problem) ? t(`trainerRaces.errors.${problem}`) : undefined;
  const optional = (key: 'time' | 'distance' | 'raceClass') =>
    `${t(`trainerRaces.form.${key}`)} ${t('trainerRaces.form.optional')}`;

  return (
    <>
      <TextField
        label={t('trainerRaces.form.race')}
        value={form.race}
        onChangeText={(text) => set('race', text)}
        maxLength={RACE_LIMITS.race}
        {...named(0)}
        error={error('race')}
      />
      <TextField
        label={t('trainerRaces.form.racecourse')}
        value={form.racecourse}
        onChangeText={(text) => set('racecourse', text)}
        maxLength={RACE_LIMITS.racecourse}
        {...named(1)}
        error={error('racecourse')}
      />
      <Pair>
        <DateField
          label={t('trainerRaces.form.date')}
          mode="date"
          value={form.date}
          onChange={(date) => set('date', date)}
          placeholder={t('trainerRaces.form.chooseDate')}
          minimumDate={new Date()}
          error={error('date') ?? error('past')}
        />
        <DateField
          label={optional('time')}
          mode="time"
          value={form.time}
          onChange={(time) => set('time', time)}
          placeholder={t('trainerRaces.form.chooseTime')}
          onClear={{ label: t('trainerRaces.form.remove'), onPress: () => set('time', undefined) }}
        />
      </Pair>
      <TextField
        label={optional('distance')}
        value={form.metres}
        onChangeText={(text) => set('metres', onlyDigits(text))}
        keyboardType="number-pad"
        maxLength={4}
        {...extra(0)}
        error={error('metres')}
      />
      <TextField
        label={optional('raceClass')}
        value={form.raceClass}
        onChangeText={(text) => set('raceClass', text)}
        maxLength={RACE_LIMITS.raceClass}
        {...extra(1)}
        error={error('raceClass')}
      />
    </>
  );
}
