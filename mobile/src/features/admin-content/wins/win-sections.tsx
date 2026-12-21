import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { Eyebrow } from '@/components/ui/eyebrow';
import { DateField } from '@/components/ui/date-field';
import { Pair as ShortPair } from '@/components/ui/pair';
import { SelectField } from '@/components/ui/select-field';
import { TextField } from '@/components/ui/text-field';
import { useTranslation } from '@/i18n';
import type { AdminChoice } from '@/lib/api/admin-content-wins';
import { SURFACES, WIN_COUNTRIES, GRADES } from '@/lib/content/types';

import { BilingualField } from '../shared/bilingual-field';
import {
  dateOfDay,
  dayOfDate,
  digitsOf,
  SINGLE_LIMITS,
  WIN_LIMITS,
  type WinErrors,
  type WinForm,
  type WinPair,
  type WinTextField,
} from './win-form';
import { WinTrainersField } from './win-trainers-field';

export type WinSectionProps = {
  form: WinForm;
  errors: WinErrors;
  set: (field: WinTextField, value: string) => void;
  horses: readonly AdminChoice[];
  trainers: readonly AdminChoice[];
  setTrainers: (ids: string[]) => void;
};

/** A small title over a group of boxes: Details, Result, People, Report. */
export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <Eyebrow accessibilityRole="header" className="px-xs pt-sm text-eyebrow text-muted">
      {children}
    </Eyebrow>
  );
}

/** The English box, then the Arabic one, of a pair the form holds, with their own problems under them. */
export function Pair(
  props: WinSectionProps & { pair: WinPair; label: string; multiline?: boolean },
) {
  const { t } = useTranslation();
  const { form, errors, set, pair, label, multiline } = props;
  const en: WinTextField = `${pair}En`;
  const ar: WinTextField = `${pair}Ar`;
  const words = (field: WinTextField) => {
    const problem = errors[field];
    return problem ? t(`adminContent.wins.errors.${problem}`) : undefined;
  };
  return (
    <BilingualField
      label={label}
      limit={WIN_LIMITS[pair]}
      multiline={multiline}
      english={{ value: form[en], onChangeText: (text) => set(en, text), error: words(en) }}
      arabic={{ value: form[ar], onChangeText: (text) => set(ar, text), error: words(ar) }}
    />
  );
}

/** Horse, day and level, country, race, racecourse and category. */
export function DetailsSection(props: WinSectionProps) {
  const { t } = useTranslation();
  const { form, errors, set, horses } = props;
  const problem = (field: WinTextField) => {
    const error = errors[field];
    return error ? t(`adminContent.wins.errors.${error}`) : undefined;
  };
  // A hidden horse stays in the list while the win has it, so the box never shows a blank.
  const options = horses
    .filter((horse) => !horse.hidden || horse.id === form.horseId)
    .map((horse) => ({ id: horse.id, label: horse.name }));
  const day = dateOfDay(form.raceDate);
  return (
    <>
      <SectionTitle>{t('adminContent.wins.details')}</SectionTitle>
      <SelectField
        tone="form"
        label={t('adminContent.wins.horse')}
        placeholder={t('adminContent.wins.chooseHorse')}
        options={options}
        value={form.horseId || undefined}
        onChange={(id) => set('horseId', id ?? '')}
      />
      <ErrorLine text={problem('horseId')} />
      <ShortPair>
        <DateField
          label={t('adminContent.wins.date')}
          mode="date"
          value={day}
          placeholder={t('adminContent.wins.chooseDate')}
          maximumDate={new Date()}
          onChange={(date) => set('raceDate', dayOfDate(date))}
          error={problem('raceDate')}
        />
        <SelectField
          tone="form"
          label={t('adminContent.wins.level')}
          placeholder={t('adminContent.wins.none')}
          noneLabel={t('adminContent.wins.none')}
          options={GRADES.map((id) => ({ id, label: id }))}
          value={form.grade || undefined}
          onChange={(id) => set('grade', id ?? '')}
        />
      </ShortPair>
      <SelectField
        tone="form"
        label={t('adminContent.wins.country')}
        placeholder={t('adminContent.wins.chooseCountry')}
        options={WIN_COUNTRIES.map((id) => ({ id, label: t(`countries.${id}`) }))}
        value={form.country || undefined}
        onChange={(id) => set('country', id ?? '')}
      />
      <ErrorLine text={problem('country')} />
      <Pair {...props} pair="raceName" label={t('adminContent.wins.race')} />
      <Pair {...props} pair="racecourse" label={t('adminContent.wins.racecourse')} />
      <Pair {...props} pair="category" label={t('adminContent.wins.category')} />
    </>
  );
}

/** What a box with no pair needs: its words, the typing rules and its problem. */
function Single(
  props: WinSectionProps & { field: keyof typeof SINGLE_LIMITS; label: string; hint?: string },
) {
  const { t } = useTranslation();
  const { form, errors, set, field, label } = props;
  const numeric = field === 'fieldSize' || field === 'prizeAed';
  const error = errors[field];
  return (
    <TextField
      label={label}
      value={form[field]}
      onChangeText={(text) => set(field, numeric ? digitsOf(text) : text)}
      placeholder={props.hint}
      keyboardType={numeric ? 'number-pad' : 'default'}
      direction="ltr"
      maxLength={SINGLE_LIMITS[field]}
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete="off"
      error={error ? t(`adminContent.wins.errors.${error}`) : undefined}
    />
  );
}

/** Distance, surface, going, margin, then time and odds, runners and prize in pairs. */
export function ResultSection(props: WinSectionProps) {
  const { t } = useTranslation();
  const { form, set } = props;
  return (
    <>
      <SectionTitle>{t('adminContent.wins.result')}</SectionTitle>
      <Pair {...props} pair="distance" label={t('adminContent.wins.distance')} />
      <SelectField
        tone="form"
        label={t('adminContent.wins.surface')}
        placeholder={t('adminContent.wins.none')}
        noneLabel={t('adminContent.wins.none')}
        options={SURFACES.map((id) => ({ id, label: t(`adminContent.wins.surfaces.${id}`) }))}
        value={form.surface || undefined}
        onChange={(id) => set('surface', id ?? '')}
      />
      <Pair {...props} pair="going" label={t('adminContent.wins.going')} />
      <Pair {...props} pair="margin" label={t('adminContent.wins.margin')} />
      <ShortPair>
        <Single {...props} field="winningTime" label={t('adminContent.wins.time')} hint="1:43.27" />
        <Single {...props} field="odds" label={t('adminContent.wins.odds')} hint="9/1" />
      </ShortPair>
      <ShortPair>
        <Single {...props} field="fieldSize" label={t('adminContent.wins.runners')} hint="8" />
        <Single {...props} field="prizeAed" label={t('adminContent.wins.prize')} hint="99000" />
      </ShortPair>
    </>
  );
}

/** The jockey, the Team trainers and a trainer who is not on the team. */
export function PeopleSection(props: WinSectionProps) {
  const { t } = useTranslation();
  const { form, trainers, setTrainers } = props;
  return (
    <>
      <SectionTitle>{t('adminContent.wins.people')}</SectionTitle>
      <Pair {...props} pair="jockey" label={t('adminContent.wins.jockey')} />
      <WinTrainersField trainers={trainers} chosen={form.trainerIds} onChange={setTrainers} />
      <Pair {...props} pair="otherTrainer" label={t('adminContent.wins.otherTrainer')} />
    </>
  );
}

/** The race report in both languages. */
export function ReportSection(props: WinSectionProps) {
  const { t } = useTranslation();
  return (
    <>
      <SectionTitle>{t('adminContent.wins.report')}</SectionTitle>
      <Pair {...props} pair="report" label={t('adminContent.wins.report')} multiline />
    </>
  );
}

function ErrorLine({ text }: { text: string | undefined }) {
  if (!text) return null;
  return (
    <View className="-mt-sm">
      <Text accessibilityRole="alert" className="text-caption text-error">
        {text}
      </Text>
    </View>
  );
}
