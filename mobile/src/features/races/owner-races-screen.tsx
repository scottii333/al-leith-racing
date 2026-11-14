import { useMemo, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { size, spacing } from '@/constants/theme';
import { PhotoNote } from '@/features/members/photo-note';
import { FilterBar } from '@/features/trainer-filter/filter-bar';
import { TrainerSection } from '@/features/trainer-filter/filter-rows';
import { FilterSheet } from '@/features/trainer-filter/filter-sheet';
import { summaryLine } from '@/features/trainer-filter/filter-summary';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';
import { todayIso } from '@/lib/data/race-days';
import { getTeam, type TeamKey } from '@/lib/data/team';
import { type TrainerRace, upcomingRacesOf, useTrainerRaces } from '@/lib/data/trainer-races';

import { pluralForm } from './race-text';
import { TrainerRaceCard } from './trainer-race-card';

// One trainer always stays chosen; the list opens on the first in team order (Karl Burke).
const FIRST_TRAINER: TeamKey = getTeam()[0]?.key ?? 'burke';

/**
 * Races for owners and the admin: one trainer at a time, chosen in the Filter sheet, then every
 * upcoming race they added, read only. No calendar (decision 0037).
 */
export function OwnerRacesScreen() {
  const insets = useSafeAreaInsets();
  const { isTablet } = useScreenSize();
  const edges = useSafePadding({ side: isTablet ? spacing.xl : spacing.md });
  const [chosen, setChosen] = useState<TeamKey>(FIRST_TRAINER);
  const [picking, setPicking] = useState(false);
  const all = useTrainerRaces();
  const today = todayIso();
  const races = useMemo(() => upcomingRacesOf(all, chosen, today), [all, chosen, today]);
  const { t } = useTranslation();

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
          <OwnerRacesHeader chosen={chosen} races={races} onOpen={() => setPicking(true)} />
        }
        ListEmptyComponent={
          <PhotoNote text={t('ownerRaces.empty', { name: t(`team.members.${chosen}.name`) })} />
        }
      />
      <RacesFilterSheet
        visible={picking}
        chosen={chosen}
        countFor={(key) => upcomingRacesOf(all, key, today).length}
        onApply={(key) => {
          setChosen(key);
          setPicking(false);
        }}
        onClose={() => setPicking(false)}
      />
    </>
  );
}

type HeaderProps = { chosen: TeamKey; races: readonly TrainerRace[]; onOpen: () => void };

/** The title, the trainer bar that opens the sheet, and "5 races · Antonio Cintra". */
function OwnerRacesHeader({ chosen, races, onOpen }: HeaderProps) {
  const { t, language } = useTranslation();
  const count = races.length;
  const summary = summaryLine([
    t(`trainerFilter.races.${pluralForm(count, language)}`, { count: String(count) }),
    t(`team.members.${chosen}.name`),
  ]);
  return (
    <View className="gap-sm pb-sm">
      <View className="gap-xs">
        <Text accessibilityRole="header" className="font-display text-hero text-foreground">
          {t('ownerRaces.title')}
        </Text>
        <Text className="text-caption text-muted">{t('ownerRaces.intro')}</Text>
      </View>
      <FilterBar
        placeholder={t('ownerRaces.search')}
        onPress={onOpen}
        filterTitle={t('trainerFilter.title')}
        count={1}
        onFilter={onOpen}
        summary={summary}
      />
    </View>
  );
}

type RacesFilterSheetProps = {
  visible: boolean;
  chosen: TeamKey;
  countFor: (key: TeamKey) => number;
  onApply: (key: TeamKey) => void;
  onClose: () => void;
};

/** The Filter sheet on Races: pick one trainer. One must stay chosen, so there is no Clear all. */
function RacesFilterSheet({ visible, chosen, countFor, onApply, onClose }: RacesFilterSheetProps) {
  const { t, language } = useTranslation();
  return (
    <FilterSheet
      visible={visible}
      title={t('trainerFilter.title')}
      applied={chosen}
      showLabel={(key) => {
        const count = countFor(key);
        return t(`trainerFilter.showRaces.${pluralForm(count, language)}`, {
          count: String(count),
        });
      }}
      onApply={onApply}
      onClose={onClose}
    >
      {(key, setKey) => <TrainerSection mode="one" chosen={[key]} onPick={setKey} />}
    </FilterSheet>
  );
}
