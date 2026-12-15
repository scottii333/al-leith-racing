import { Text, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { pluralForm } from '@/features/races/race-text';
import { useTheme } from '@/hooks/use-theme';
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
            <OwnerHorsesHeader count={all.length} />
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

/** "Horses" and the lock line: who added them, and that only the stable can change them. */
function OwnerHorsesHeader({ count }: { count: number }) {
  const { t, language } = useTranslation();
  const theme = useTheme();
  const counted = t(`horses.count.${pluralForm(count, language)}`, { count: String(count) });
  return (
    <View className="gap-xs">
      <Text accessibilityRole="header" className="font-display text-hero text-foreground">
        {t('ownerHorses.title')}
      </Text>
      <View className="flex-row items-center gap-xs">
        <Icon name="lock" size={13} color={theme.muted} />
        <Text className="flex-1 text-caption text-muted">
          {t('horses.addedBy', { count: counted })}
        </Text>
      </View>
    </View>
  );
}
