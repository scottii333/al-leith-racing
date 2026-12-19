import { SelectField } from '@/components/ui/select-field';
import { useTranslation } from '@/i18n';
import { useOwnHorses } from '@/lib/api/horses';

type HorseFieldProps = { value: string | undefined; onChange: (id: string | undefined) => void };

/** Optional: which of your horses the update is about, from our server. */
export function HorseField({ value, onChange }: HorseFieldProps) {
  const { t } = useTranslation();
  // Only trainers post, and our server answers a trainer with their own horses.
  const horses = useOwnHorses().horses ?? [];
  if (horses.length === 0) return null;
  return (
    <SelectField
      testID="new-post-horse"
      label={t('newPost.horse')}
      note={t('newPost.optional')}
      placeholder={t('newPost.chooseHorse')}
      noneLabel={t('newPost.noHorse')}
      options={horses.map((horse) => ({ id: horse.id, label: horse.name }))}
      value={value}
      onChange={onChange}
    />
  );
}
