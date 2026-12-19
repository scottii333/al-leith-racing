import { EmptyBlock } from '@/components/ui/empty-block';
import { useTranslation } from '@/i18n';

/** "No horses yet.", with Add horse under it when the page is a trainer's own (the button is left out for anyone else). */
export function NoHorses({ onAdd }: { onAdd: (() => void) | undefined }) {
  const { t } = useTranslation();
  const action = onAdd
    ? { label: t('addHorse.short'), onPress: onAdd, testID: 'profile-horses-add-empty' }
    : undefined;
  return <EmptyBlock icon="horse" text={t('horses.empty')} action={action} />;
}
