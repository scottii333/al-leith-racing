import { useMemo, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChoiceChips } from '@/components/ui/choice-chips';
import { SearchBar } from '@/components/ui/search-bar';
import { size, spacing } from '@/constants/theme';
import { PhotoNote } from '@/features/members/photo-note';
import { TrainerPicker } from '@/features/trainer-filter/trainer-picker';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';
import { todayIso } from '@/lib/data/race-days';
import type { TeamKey } from '@/lib/data/team';
import { upcomingRacesOf, useTrainerRaces } from '@/lib/data/trainer-races';
import { useRecentTrainers } from '@/lib/trainer-choice';

import { TrainerRaceCard } from './trainer-race-card';

/**
 * Races for owners and the admin: choose one trainer (search, a recent chip, or the full list
 * with round buttons), then every upcoming race they added, read only. No calendar (decision 0037).
 */
export function OwnerRacesScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { isTablet } = useScreenSize();
  const edges = useSafePadding({ side: isTablet ? spacing.xl : spacing.md });
  const recent = useRecentTrainers();
  const [picked, setChosen] = useState<TeamKey | undefined>();
  // Until the owner picks here, the trainer they chose most recently anywhere is shown.
  const chosen = picked ?? recent[0];
  const [picking, setPicking] = useState(false);
  const all = useTrainerRaces();
  const races = useMemo(
    () => (chosen ? upcomingRacesOf(all, chosen, todayIso()) : []),
    [all, chosen],
  );
  const name = chosen ? t(`team.members.${chosen}.name`) : undefined;

  return (
    <>
      <FlatList
        className="bg-background"
        data={races}
        keyExtractor={(race) => race.key}
        renderItem={({ item }) => <TrainerRaceCard race={item} />}
        contentContainerClassName="gap-sm self-center tablet:max-w-form"
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{
          width: '100%',
          paddingTop: insets.top + spacing.sm,
          // The tab bar floats over the page on newer iPhones, so leave room for it at the very end.
          paddingBottom: insets.bottom + size.tabBar + spacing.xl,
          paddingLeft: edges.paddingLeft,
          paddingRight: edges.paddingRight,
        }}
        ListHeaderComponent={
          <OwnerRacesHeader
            chosen={chosen}
            recent={recent}
            onChoose={setChosen}
            onOpen={() => setPicking(true)}
          />
        }
        ListEmptyComponent={
          <PhotoNote text={name ? t('ownerRaces.empty', { name }) : t('ownerRaces.choose')} />
        }
      />
      <TrainerPicker
        visible={picking}
        mode="one"
        chosen={chosen ? [chosen] : []}
        onClose={() => setPicking(false)}
        onApply={({ trainers }) => {
          setChosen(trainers[0]);
          setPicking(false);
        }}
      />
    </>
  );
}

type HeaderProps = {
  chosen: TeamKey | undefined;
  recent: readonly TeamKey[];
  onChoose: (key: TeamKey) => void;
  onOpen: () => void;
};

/** The title, the trainer search bar that opens the list, the recent trainers and whose races these are. */
function OwnerRacesHeader({ chosen, recent, onChoose, onOpen }: HeaderProps) {
  const { t } = useTranslation();
  // The chosen trainer always has a chip, even before the recent list has caught up.
  const keys = chosen && !recent.includes(chosen) ? [chosen, ...recent] : recent;
  const chips = keys.map((key) => ({
    key,
    label: t(`team.members.${key}.name`),
    selected: key === chosen,
  }));
  return (
    <View className="gap-sm pb-sm">
      <View className="gap-xs">
        <Text accessibilityRole="header" className="font-display text-hero text-foreground">
          {t('ownerRaces.title')}
        </Text>
        <Text className="text-caption text-muted">{t('ownerRaces.intro')}</Text>
      </View>
      <SearchBar
        placeholder={t('ownerRaces.search')}
        onPress={onOpen}
        filter={{ label: t('ownerRaces.openList'), count: 0, onPress: onOpen }}
      />
      {chips.length > 0 ? (
        <ChoiceChips
          chips={chips}
          onPress={(key) => onChoose(key as TeamKey)}
          label={t('ownerRaces.recent')}
          edge={0}
        />
      ) : null}
      {chosen ? (
        <Text className="pt-xs text-eyebrow uppercase tracking-widest text-muted">
          {t('ownerRaces.racesOf', { name: t(`team.members.${chosen}.name`) })}
        </Text>
      ) : null}
    </View>
  );
}
