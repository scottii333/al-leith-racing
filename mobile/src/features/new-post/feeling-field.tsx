import { SelectField } from '@/components/ui/select-field';
import { useTranslation } from '@/i18n';
import { FEELINGS, isFeeling, type Feeling } from '@/lib/data/update-feelings';

import { FEELING_LOOK } from './feeling-look';

type FeelingFieldProps = {
  value: Feeling | undefined;
  onChange: (feeling: Feeling | undefined) => void;
};

/** Optional: how the trainer feels about the update, one of eight, with an x to take it back. */
export function FeelingField({ value, onChange }: FeelingFieldProps) {
  const { t } = useTranslation();
  return (
    <SelectField
      testID="new-post-feeling"
      label={t('newPost.feeling')}
      note={t('newPost.optional')}
      placeholder={t('newPost.chooseFeeling')}
      clearLabel={t('newPost.clearFeeling')}
      options={FEELINGS.map((id) => ({
        id,
        label: t(`newPost.feelings.${id}`),
        symbol: FEELING_LOOK[id].symbol,
      }))}
      value={value}
      icon={value ? FEELING_LOOK[value].icon : undefined}
      onChange={(id) => onChange(id && isFeeling(id) ? id : undefined)}
    />
  );
}
