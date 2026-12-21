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

import { ContentField } from '../shared/content-field';
import {
  dateOfDay,
  dayOfDate,
  digitsOf,
  SINGLE_LIMITS,
  WIN_LIMITS,
  type WinErrors,
  type WinForm,
  type WinText,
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

/** One English box of the form, with its own problem under it. */
export function TextBox(
  props: WinSectionProps & { text: WinText; label: string; multiline?: boolean },
) {
  const { t } = useTranslation();
  const { form, errors, set, text, label, multiline } = props;
  const field: WinTextField = `${text}En`;
  const problem = errors[field];
  return (
    <ContentField
      label={label}
      language="en"
      showLanguage={false}
      limit={WIN_LIMITS[text]}
      multiline={multiline}
      value={form[field]}
      onChangeText={(value) => set(field, value)}
      autoCapitalize="sentences"
      error={problem ? t(`adminContent.wins.errors.${problem}`) : undefined}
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
      <TextBox {...props} text="raceName" label={t('adminContent.wins.race')} />
      <TextBox {...props} text="racecourse" label={t('adminContent.wins.racecourse')} />
      <TextBox {...props} text="category" label={t('adminContent.wins.category')} />
    </>
  );
}

/** What a short box needs: its words, the typing rules and its problem. */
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
      <TextBox {...props} text="distance" label={t('adminContent.wins.distance')} />
      <SelectField
        tone="form"
        label={t('adminContent.wins.surface')}
        placeholder={t('adminContent.wins.none')}
        noneLabel={t('adminContent.wins.none')}
        options={SURFACES.map((id) => ({ id, label: t(`adminContent.wins.surfaces.${id}`) }))}
        value={form.surface || undefined}
        onChange={(id) => set('surface', id ?? '')}
      />
      <TextBox {...props} text="going" label={t('adminContent.wins.going')} />
      <TextBox {...props} text="margin" label={t('adminContent.wins.margin')} />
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
      <TextBox {...props} text="jockey" label={t('adminContent.wins.jockey')} />
      <WinTrainersField trainers={trainers} chosen={form.trainerIds} onChange={setTrainers} />
      <TextBox {...props} text="otherTrainer" label={t('adminContent.wins.otherTrainer')} />
    </>
  );
}

/** The race report. */
export function ReportSection(props: WinSectionProps) {
  const { t } = useTranslation();
  return (
    <>
      <SectionTitle>{t('adminContent.wins.report')}</SectionTitle>
      <TextBox {...props} text="report" label={t('adminContent.wins.report')} multiline />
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
