import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MoreMenu, type MoreAction } from '@/components/ui/more-menu';
import { spacing } from '@/constants/theme';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTranslation } from '@/i18n';
import type { StableHorse } from '@/lib/data/stable-horses';

import { useConfirmRemoveHorse } from './use-remove-horse';

type HorseActionsProps = {
  horse: StableHorse;
  /** Our server's id of the horse. */
  id: string;
  /** True when the "…" sits over the horse's photo, so it is drawn light. */
  onPhoto: boolean;
};

/** The "…" on a horse's page for the trainer who added it: Edit horse, then Remove horse in red. */
export function HorseActions({ horse, id, onPhoto }: HorseActionsProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { paddingRight } = useSafePadding({ side: spacing.md });
  const confirmRemove = useConfirmRemoveHorse(id);
  const actions: MoreAction[] = [
    { id: 'remove', label: t('horseActions.remove'), icon: 'trash', destructive: true },
  ];
  const choose = (id: string) => {
    if (id === 'remove') confirmRemove();
  };

  return (
    <View
      className="absolute end-0"
      style={{ top: insets.top + spacing.sm, paddingEnd: paddingRight }}
    >
      <MoreMenu
        label={t('profile.more')}
        title={horse.name}
        actions={actions}
        onSelect={choose}
        onPhoto={onPhoto}
        testID="horse-more"
      />
    </View>
  );
}
