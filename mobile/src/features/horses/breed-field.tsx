import { SelectField } from '@/components/ui/select-field';
import { useTranslation } from '@/i18n';
import { BREED_CHOICES, type HorseBreed, isHorseBreed } from '@/lib/data/horse-input';

type BreedFieldProps = {
  value: HorseBreed | undefined;
  onChange: (breed: HorseBreed | undefined) => void;
};

/** Optional: the horse's breed, one of four, in the phone's own menu with a row and an x to take it back. */
export function BreedField({ value, onChange }: BreedFieldProps) {
  const { t } = useTranslation();
  return (
    <SelectField
      testID="add-horse-breed"
      tone="form"
      label={t('addHorse.breed')}
      note={t('addHorse.optional')}
      placeholder={t('addHorse.chooseBreed')}
      noneLabel={t('addHorse.noBreed')}
      clearLabel={t('addHorse.clearBreed')}
      options={BREED_CHOICES.map((id) => ({ id, label: t(`horses.breeds.${id}`) }))}
      value={value}
      onChange={(id) => onChange(id && isHorseBreed(id) ? id : undefined)}
    />
  );
}
