import { Pair } from '@/components/ui/pair';
import { SelectField } from '@/components/ui/select-field';
import { TextField } from '@/components/ui/text-field';
import { useNextField } from '@/hooks/use-next-field';
import { type MessageKey, useTranslation } from '@/i18n';
import { WIN_LIMITS, WIN_SURFACES } from '@/lib/data/horse-win-input';

import { useWinChoices, type WinFieldsProps } from './win-field-parts';
import { WIN_PROBLEM_WORDS } from './win-problem-words';

type TextKey = 'jockey' | 'metres' | 'time' | 'margin' | 'odds' | 'field' | 'prize';

const DIGITS = { keyboardType: 'number-pad' } as const;
// Time and odds are written with a colon, a full stop or a slash, which the number keys lack.
const MARKS = { keyboardType: 'numbers-and-punctuation', maxLength: 8 } as const;

const LABELS: Record<TextKey, MessageKey> = {
  jockey: 'report.labels.jockey',
  metres: 'report.labels.distance',
  time: 'report.labels.time',
  margin: 'report.labels.margin',
  odds: 'report.labels.odds',
  field: 'report.labels.field',
  prize: 'report.labels.prize',
};

/** The optional boxes in the order of the design, then the surface, the prize and the report. */
export function WinExtraFields({ form, set, problems }: WinFieldsProps) {
  const { t } = useTranslation();
  const choices = useWinChoices();
  const next = useNextField(7);
  const box = (key: TextKey, index: number, more: object = {}) => (
    <TextField
      testID={`win-${key}`}
      label={t(LABELS[key])}
      note={choices.optional}
      value={form[key]}
      onChangeText={(text) => set(key, text)}
      {...more}
      {...next(index)}
      error={problems.includes(key) ? t(WIN_PROBLEM_WORDS[key]) : undefined}
    />
  );

  return (
    <>
      <Pair>
        {box('jockey', 0, { maxLength: WIN_LIMITS.jockey, autoCapitalize: 'words' })}
        {box('metres', 1, { ...DIGITS, maxLength: 4 })}
      </Pair>
      <Pair>
        {box('time', 2, MARKS)}
        {box('margin', 3, { maxLength: WIN_LIMITS.margin })}
      </Pair>
      <Pair>
        {box('odds', 4, MARKS)}
        {box('field', 5, { ...DIGITS, maxLength: 2 })}
      </Pair>
      <SelectField
        testID="win-surface"
        tone="form"
        label={t('report.labels.surface')}
        note={choices.optional}
        placeholder={t('horseWins.form.chooseSurface')}
        noneLabel={t('horseWins.form.noSurface')}
        clearLabel={t('horseWins.form.clearSurface')}
        options={choices.surfaces}
        value={form.surface}
        onChange={(id) =>
          set(
            'surface',
            WIN_SURFACES.find((surface) => surface === id),
          )
        }
      />
      {box('prize', 6, { maxLength: WIN_LIMITS.prize })}
      <TextField
        testID="win-report"
        label={t('horseWins.form.report')}
        note={choices.optional}
        value={form.report}
        onChangeText={(text) => set('report', text)}
        maxLength={WIN_LIMITS.report}
        multiline
        error={problems.includes('report') ? t(WIN_PROBLEM_WORDS.report) : undefined}
      />
    </>
  );
}
