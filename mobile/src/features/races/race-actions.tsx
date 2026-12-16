import { useRef, useState } from 'react';
import { Alert, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MoreMenu, type MoreAction } from '@/components/ui/more-menu';
import { SAVE_PROBLEM_WORDS } from '@/components/ui/save-problem-text';
import { spacing } from '@/constants/theme';
import { useBack } from '@/hooks/use-back';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useToday } from '@/hooks/use-today';
import { useTranslation } from '@/i18n';
import type { UpcomingRace } from '@/lib/api/races';
import { useRemoveRace } from '@/lib/api/remove-race';
import { showToast } from '@/lib/toast';

import { AddRaceSheet } from './add-race-sheet';
import { RACES_TAB } from './race-back';
import { formOfRace } from './race-form-values';
import { useHorsesToPick } from './use-horses-to-pick';
import type { RaceEditing } from './use-race-form';

/** The trainer's "…" on their own race, floating opposite Back (decision 0074). */
export function RaceActions({ race }: { race: UpcomingRace }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { paddingRight } = useSafePadding({ side: spacing.md });
  const removeRace = useRemoveRace();
  const back = useBack(RACES_TAB);
  const removing = useRef(false);
  const today = useToday();
  const pick = useHorsesToPick();
  const [editing, setEditing] = useState<RaceEditing>();

  const remove = async () => {
    // A second tap while the first is on its way would ask our server twice.
    if (removing.current) return;
    removing.current = true;
    const result = await removeRace(race.key);
    removing.current = false;
    if (result === 'removed') {
      back();
      showToast(t('race.removed'));
      return;
    }
    Alert.alert(t('race.cantRemove'), t(SAVE_PROBLEM_WORDS[result]));
  };

  const confirm = () =>
    Alert.alert(t('race.removeTitle'), t('race.removeText'), [
      { text: t('trainerRaces.form.cancel'), style: 'cancel' },
      { text: t('trainerRaces.form.remove'), style: 'destructive', onPress: () => void remove() },
    ]);

  // A race whose day has passed cannot be saved again (our server refuses a past date), so only Remove.
  const editable = race.date >= today;
  const editAction: MoreAction = { id: 'edit', label: t('race.edit'), icon: 'pencil' };
  const removeAction: MoreAction = {
    id: 'remove',
    label: t('race.remove'),
    icon: 'trash',
    destructive: true,
  };

  const choose = (id: string) => {
    if (id === 'edit') setEditing({ id: race.key, start: formOfRace(race) });
    if (id === 'remove') confirm();
  };

  return (
    <View
      className="absolute end-0"
      style={{ top: insets.top + spacing.sm, paddingEnd: paddingRight }}
    >
      <MoreMenu
        label={t('profile.more')}
        title={race.race}
        actions={editable ? [editAction, removeAction] : [removeAction]}
        onSelect={choose}
        testID="race-more"
      />
      {editing ? (
        <AddRaceSheet
          visible
          horses={pick.horses}
          horseLoad={pick.load}
          editing={editing}
          onClose={() => setEditing(undefined)}
        />
      ) : null}
    </View>
  );
}
