import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MoreMenu, type MoreAction } from '@/components/ui/more-menu';
import { spacing } from '@/constants/theme';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTranslation } from '@/i18n';
import { useHorseWins } from '@/lib/api/horse-wins';
import { useOwnHorses } from '@/lib/api/horses';
import { horseKey, type StableHorse } from '@/lib/data/stable-horses';

import { AddHorseSheet } from './add-horse-sheet';
import { type HorseEditing, startOfHorse } from './horse-editing';
import { useConfirmRemoveHorse } from './use-remove-horse';

type HorseActionsProps = {
  horse: StableHorse;
  /** Our server's id of the horse. */
  id: string;
  /** True while the "…" sits over the horse's cover (photo or swirl), so it is a white circle. */
  onCover: boolean;
};

/** The "…" on a horse's page for the trainer who added it: Edit horse, then Remove horse in red. */
export function HorseActions({ horse, id, onCover }: HorseActionsProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { paddingRight } = useSafePadding({ side: spacing.md });
  const confirmRemove = useConfirmRemoveHorse(id);
  const own = useOwnHorses();
  const record = useHorseWins(horse.key);
  const [editing, setEditing] = useState<HorseEditing>();
  const actions: MoreAction[] = [
    { id: 'edit', label: t('horseActions.edit'), icon: 'pencil' },
    { id: 'remove', label: t('horseActions.remove'), icon: 'trash', destructive: true },
  ];

  const edit = (): HorseEditing => ({
    id,
    start: startOfHorse(horse),
    photoUrl: horse.photoUrl,
    // A win in the Record keeps the name too, as our server checks (rule R28).
    hasWins: horse.wins.length > 0 || (record.wins?.length ?? 0) > 0,
    // A new name is a new link, so the page moves to it.
    onSaved: (name) => {
      if (horseKey(name) !== horse.key) router.replace(`/members/horse/${horseKey(name)}`);
    },
  });
  const choose = (action: string) => {
    if (action === 'edit') setEditing(edit());
    if (action === 'remove') confirmRemove();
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
        onPhoto={onCover}
        chip
        testID="horse-more"
      />
      {editing ? (
        <AddHorseSheet
          visible
          horses={own.horses ?? []}
          editing={editing}
          onClose={() => setEditing(undefined)}
        />
      ) : null}
    </View>
  );
}
