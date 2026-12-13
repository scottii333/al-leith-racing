import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddPill } from '@/components/ui/add-pill';
import { size, spacing } from '@/constants/theme';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useToday } from '@/hooks/use-today';
import { useTranslation } from '@/i18n';
import { stableHorsesOf, useStableHorses } from '@/lib/data/stable-horses';
import type { TeamKey } from '@/lib/data/team';
import { upcomingRacesOf, useTrainerRaces } from '@/lib/data/trainer-races';

import { AddRaceSheet } from './add-race-sheet';
import { TrainerRaceCard } from './trainer-race-card';

/**
 * A trainer's Races tab: only the races they add for their own horses, soonest first, and a race
 * leaves after its day. No calendar and no website race days (decision 0032).
 */
export function TrainerRacesScreen({ trainer }: { trainer: TeamKey }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { isTablet } = useScreenSize();
  const edges = useSafePadding({ side: isTablet ? spacing.xl : spacing.md });
  const all = useTrainerRaces();
  const today = useToday();
  const races = useMemo(() => upcomingRacesOf(all, trainer, today), [all, trainer, today]);
  const everyHorse = useStableHorses();
  // Includes horses the trainer added, so a new horse can be entered in a race straight away.
  const horses = useMemo(() => stableHorsesOf(trainer, everyHorse), [everyHorse, trainer]);
  const [adding, setAdding] = useState(false);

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
          <View className="flex-row items-center gap-sm pb-sm">
            <View className="flex-1 gap-xs">
              <Text accessibilityRole="header" className="font-display text-hero text-foreground">
                {t('trainerRaces.title')}
              </Text>
              <Text className="text-caption text-muted">{t('trainerRaces.intro')}</Text>
            </View>
            <AddPill
              title={t('trainerRaces.addShort')}
              onPress={() => setAdding(true)}
              testID="trainer-races-add-top"
            />
          </View>
        }
        ListEmptyComponent={<Text className="text-body text-muted">{t('trainerRaces.empty')}</Text>}
        ListFooterComponent={
          <Pressable
            testID="trainer-races-add"
            accessibilityRole="button"
            onPress={() => setAdding(true)}
            className="mt-sm min-h-control items-center justify-center rounded-card border border-dashed border-muted active:opacity-70"
          >
            <Text className="text-label font-semibold text-primary">+ {t('trainerRaces.add')}</Text>
          </Pressable>
        }
      />
      <AddRaceSheet
        visible={adding}
        trainer={trainer}
        horses={horses}
        onClose={() => setAdding(false)}
      />
    </>
  );
}
