import { View } from 'react-native';

import { DateField } from '@/components/ui/date-field';
import { ErrorText } from '@/components/ui/error-text';
import { Pair } from '@/components/ui/pair';
import { SelectField } from '@/components/ui/select-field';
import { TextField } from '@/components/ui/text-field';
import { useNextField } from '@/hooks/use-next-field';
import { useTranslation } from '@/i18n';
import { WIN_COUNTRIES, WIN_LEVELS, WIN_LIMITS, type WinProblem } from '@/lib/data/horse-win-input';

import { WinExtraFields } from './win-extra-fields';
import { useWinChoices, type WinFieldsProps } from './win-field-parts';
import { WIN_PROBLEM_WORDS } from './win-problem-words';

/** The first boxes of the form: race name, racecourse, country, date and level. */
function MainFields({ form, set, problems }: WinFieldsProps) {
  const { t } = useTranslation();
  const choices = useWinChoices();
  const named = useNextField(2);
  const error = (problem: WinProblem) =>
    problems.includes(problem) ? t(WIN_PROBLEM_WORDS[problem]) : undefined;

  return (
    <>
      <TextField
        testID="win-race-name"
        label={t('trainerRaces.form.race')}
        value={form.raceName}
        onChangeText={(text) => set('raceName', text)}
        maxLength={WIN_LIMITS.raceName}
        autoCapitalize="words"
        {...named(0)}
        error={error('raceName')}
      />
      <TextField
        testID="win-racecourse"
        label={t('trainerRaces.form.racecourse')}
        value={form.racecourse}
        onChangeText={(text) => set('racecourse', text)}
        maxLength={WIN_LIMITS.racecourse}
        autoCapitalize="words"
        {...named(1)}
        error={error('racecourse')}
      />
      <View className="gap-xs">
        <SelectField
          testID="win-country"
          tone="form"
          label={t('report.labels.country')}
          placeholder={t('horseWins.form.chooseCountry')}
          options={choices.countries}
          value={form.country}
          onChange={(id) =>
            set(
              'country',
              WIN_COUNTRIES.find((code) => code === id),
            )
          }
        />
        <ErrorText text={error('country')} />
      </View>
      <Pair>
        <DateField
          label={t('report.labels.date')}
          mode="date"
          value={form.date}
          onChange={(date) => set('date', date)}
          placeholder={t('horseWins.form.chooseDate')}
          maximumDate={new Date()}
          error={error('date') ?? error('future')}
        />
        <SelectField
          testID="win-level"
          tone="form"
          label={t('report.labels.level')}
          note={choices.optional}
          placeholder={t('horseWins.form.chooseLevel')}
          noneLabel={t('horseWins.form.noLevel')}
          clearLabel={t('horseWins.form.clearLevel')}
          options={choices.levels}
          value={form.level}
          onChange={(id) =>
            set(
              'level',
              WIN_LEVELS.find((level) => level === id),
            )
          }
        />
      </Pair>
    </>
  );
}

/** Every box of the win form, in the order of the design (rule R28). */
export function WinFields(props: WinFieldsProps) {
  return (
    <>
      <MainFields {...props} />
      <WinExtraFields {...props} />
    </>
  );
}
