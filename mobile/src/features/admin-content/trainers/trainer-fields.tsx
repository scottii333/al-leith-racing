import { ErrorText } from '@/components/ui/error-text';
import { SelectField, type SelectOption } from '@/components/ui/select-field';
import { TextField } from '@/components/ui/text-field';
import { useTranslation } from '@/i18n';
import { TRAINER_COUNTRIES } from '@/lib/api/admin-content-trainers';

import { BilingualField } from '../shared/bilingual-field';
import { ContentField } from '../shared/content-field';
import { oneLine, type TrainerForm } from './trainer-form';
import { BIO_MAX, KNOWN_FOR_MAX, type TrainerBox, type TrainerProblems } from './trainer-input';

type FieldsProps = {
  form: TrainerForm;
  problems: TrainerProblems;
  onChange: (patch: Partial<TrainerForm>) => void;
};

/** The typing boxes of the trainer editor, in the canvas's order; the photo and horses rows come after them. */
export function TrainerFields({ form, problems, onChange }: FieldsProps) {
  const { t } = useTranslation();
  const words = (box: TrainerBox) => (problems[box] ? t(problems[box]) : undefined);
  const countries: SelectOption[] = TRAINER_COUNTRIES.map((id) => ({
    id,
    label: t(`team.countries.${id}`),
  }));
  return (
    <>
      <ContentField
        label={t('adminContent.trainers.name')}
        language="en"
        value={form.fullName}
        onChangeText={(fullName) => onChange({ fullName })}
        placeholder={t('adminContent.trainers.placeholders.name')}
        autoCapitalize="words"
        autoCorrect={false}
        error={words('fullName')}
      />
      <ContentField
        label={t('adminContent.trainers.name')}
        language="ar"
        value={form.fullNameAr}
        onChangeText={(fullNameAr) => onChange({ fullNameAr })}
        placeholder={t('adminContent.trainers.placeholders.nameAr')}
        autoCapitalize="none"
        autoCorrect={false}
        error={words('fullNameAr')}
      />
      <SelectField
        tone="form"
        label={t('adminContent.trainers.country')}
        placeholder={t('adminContent.trainers.choose')}
        options={countries}
        value={form.country}
        onChange={(id) => onChange({ country: TRAINER_COUNTRIES.find((known) => known === id) })}
      />
      <ErrorText text={words('country')} />
      <TextField
        label={t('adminContent.trainers.knownFor')}
        value={form.knownFor}
        onChangeText={(knownFor) => onChange({ knownFor })}
        placeholder={t('adminContent.trainers.placeholders.knownFor')}
        maxLength={KNOWN_FOR_MAX}
        autoCapitalize="words"
        autoCorrect={false}
        error={words('knownFor')}
      />
      <BilingualField
        label={t('adminContent.trainers.bio')}
        limit={BIO_MAX}
        multiline
        english={{
          value: form.bioEn,
          onChangeText: (bioEn) => onChange({ bioEn: oneLine(bioEn) }),
          placeholder: t('adminContent.trainers.placeholders.bioEn'),
          error: words('bioEn'),
        }}
        arabic={{
          value: form.bioAr,
          onChangeText: (bioAr) => onChange({ bioAr: oneLine(bioAr) }),
          placeholder: t('adminContent.trainers.placeholders.bioAr'),
          error: words('bioAr'),
        }}
      />
    </>
  );
}
