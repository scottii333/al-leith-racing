import { FlatList, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { size, spacing } from '@/constants/theme';
import { PhotoNote } from '@/features/members/photo-note';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';
import { useTrainerRaces } from '@/lib/data/trainer-races';

import { RacesFilterBar, RacesFilterSheet } from './races-filter';
import { TrainerRaceCard } from './trainer-race-card';
import { useOwnerRaces } from './use-owner-races';

/**
 * Races for owners and the admin: every trainer's upcoming races in one list, soonest first, read
 * only. The search and the Filter and sort sheet narrow it down (decision 0043).
 */
export function OwnerRacesScreen() {
  const insets = useSafeAreaInsets();
  const { isTablet } = useScreenSize();
  const edges = useSafePadding({ side: isTablet ? spacing.xl : spacing.md });
  const races = useOwnerRaces(useTrainerRaces());
  const { t } = useTranslation();

  return (
    <>
      <FlatList
        className="bg-background"
        data={races.shown}
        keyExtractor={(race) => race.key}
        renderItem={({ item }) => (
          <TrainerRaceCard race={item} trainer={t(`team.members.${item.trainer}.name`)} />
        )}
        contentContainerClassName="gap-sm self-center tablet:max-w-form"
        contentInsetAdjustmentBehavior="never"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{
          width: '100%',
          paddingTop: insets.top + spacing.sm,
          // The tab bar floats over the page on newer iPhones, so leave room for it at the very end.
          paddingBottom: insets.bottom + size.tabBar + spacing.xl,
          paddingLeft: edges.paddingLeft,
          paddingRight: edges.paddingRight,
        }}
        ListHeaderComponent={
          <View className="gap-sm pb-sm">
            <View className="gap-xs">
              <Text accessibilityRole="header" className="font-display text-hero text-foreground">
                {t('ownerRaces.title')}
              </Text>
              <Text className="text-caption text-muted">{t('ownerRaces.intro')}</Text>
            </View>
            <RacesFilterBar races={races} />
          </View>
        }
        ListEmptyComponent={
          <PhotoNote text={t(races.filtered ? 'ownerRaces.noMatch' : 'ownerRaces.empty')} />
        }
      />
      <RacesFilterSheet races={races} />
    </>
  );
}
