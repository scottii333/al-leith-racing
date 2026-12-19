import { SelectField } from '@/components/ui/select-field';
import { YearField } from '@/components/ui/year-field';
import { useTranslation } from '@/i18n';
import {
  BRED_IN_CHOICES,
  foaledRange,
  type HorseSex,
  isBredIn,
  isHorseSex,
  SEX_CHOICES,
} from '@/lib/data/horse-input';
import type { BredIn } from '@/lib/data/stable-horses';

type Choice<T> = { value: T | undefined; onChange: (value: T | undefined) => void };

/** Optional: the horse's sex, in the phone's own menu with a "No sex" row. */
export function SexField({ value, onChange }: Choice<HorseSex>) {
  const { t } = useTranslation();
  return (
    <SelectField
      testID="add-horse-sex"
      tone="form"
      label={t('addHorse.sex')}
      note={t('addHorse.optional')}
      placeholder={t('addHorse.chooseSex')}
      noneLabel={t('addHorse.noSex')}
      options={SEX_CHOICES.map((id) => ({ id, label: t(`horses.sexes.${id}`) }))}
      value={value}
      onChange={(id) => onChange(id && isHorseSex(id) ? id : undefined)}
    />
  );
}

/** Optional: the country the horse was bred in, in the phone's own menu with a "No country" row. */
export function BredInField({ value, onChange }: Choice<BredIn>) {
  const { t } = useTranslation();
  return (
    <SelectField
      testID="add-horse-bred-in"
      tone="form"
      label={t('addHorse.bredIn')}
      note={t('addHorse.optional')}
      placeholder={t('addHorse.chooseCountry')}
      noneLabel={t('addHorse.noCountry')}
      options={BRED_IN_CHOICES.map((id) => ({ id, label: t(`horses.countries.${id}`) }))}
      value={value}
      onChange={(id) => onChange(id && isBredIn(id) ? id : undefined)}
    />
  );
}

type FoaledProps = {
  value: string | undefined;
  onChange: (foaled: string) => void;
  thisYear: number;
  error?: string;
};

/** Optional: the year the horse was born, on the phone's wheel; the form keeps it as text. */
export function FoaledField({ value, onChange, thisYear, error }: FoaledProps) {
  const { t } = useTranslation();
  return (
    <YearField
      testID="add-horse-foaled"
      label={t('addHorse.foaled')}
      note={t('addHorse.optional')}
      placeholder={t('addHorse.chooseYear')}
      removeLabel={t('addHorse.removeYear')}
      {...foaledRange(thisYear)}
      value={value ? Number(value) : undefined}
      onChange={(year) => onChange(year === undefined ? '' : String(year))}
      error={error}
    />
  );
}
