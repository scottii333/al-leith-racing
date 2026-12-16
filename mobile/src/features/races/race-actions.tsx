import { type ComponentRef, useRef } from 'react';
import { Alert, findNodeHandle, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { showActionMenu } from '@/components/ui/action-menu';
import { GlassPill } from '@/components/ui/glass-pill';
import { SAVE_PROBLEM_WORDS } from '@/components/ui/save-problem-text';
import { spacing } from '@/constants/theme';
import { useBack } from '@/hooks/use-back';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTranslation } from '@/i18n';
import type { UpcomingRace } from '@/lib/api/races';
import { useRemoveRace } from '@/lib/api/remove-race';
import { showToast } from '@/lib/toast';

import { RACES_TAB } from './race-back';

/** The trainer's "…" on their own race, floating opposite Back (decision 0074). */
export function RaceActions({ race }: { race: UpcomingRace }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { paddingRight } = useSafePadding({ side: spacing.md });
  const anchor = useRef<ComponentRef<typeof View>>(null);
  const removeRace = useRemoveRace();
  const back = useBack(RACES_TAB);
  const removing = useRef(false);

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

  const open = () =>
    showActionMenu({
      title: race.race,
      actions: [{ label: t('race.remove'), destructive: true, onPress: confirm }],
      cancel: t('trainerRaces.form.cancel'),
      anchor: findNodeHandle(anchor.current),
    });

  return (
    <View
      ref={anchor}
      className="absolute end-0"
      style={{ top: insets.top + spacing.sm, paddingEnd: paddingRight }}
    >
      <GlassPill label={t('profile.more')} icon="more" onPress={open} />
    </View>
  );
}
