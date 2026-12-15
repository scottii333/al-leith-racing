import { Text, View } from 'react-native';

import { useTranslation } from '@/i18n';
import { getStableHorses } from '@/lib/data/stable-horses';

import { HorsesFilterBar, HorsesFilterSheet } from './horses-filter';
import { HorsesList } from './horses-list';
import { useOwnerHorses } from './use-owner-horses';

/**
 * Horses for owners and the admin: every horse of the stable, read only, with the search and the
 * Filter and sort sheet (decision 0039). They never add a horse.
 */
export function OwnerHorsesScreen() {
  const { t } = useTranslation();
  const all = getStableHorses();
  const owner = useOwnerHorses(all);

  return (
    <>
      <HorsesList
        horses={owner.shown}
        header={
          <View className="gap-sm pb-sm">
            <Text accessibilityRole="header" className="font-display text-hero text-foreground">
              {t('ownerHorses.title')}
            </Text>
            <HorsesFilterBar horses={owner} />
          </View>
        }
        empty={
          <Text className="text-body text-muted">
            {t(all.length > 0 ? 'ownerHorses.empty' : 'horses.empty')}
          </Text>
        }
      />
      <HorsesFilterSheet horses={owner} />
    </>
  );
}
