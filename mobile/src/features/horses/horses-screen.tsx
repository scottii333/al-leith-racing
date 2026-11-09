import { SymbolView } from 'expo-symbols';
import { useMemo } from 'react';
import { FlatList, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { size, spacing } from '@/constants/theme';
import { pluralForm } from '@/features/races/race-text';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { getStableHorses, stableHorsesOf } from '@/lib/data/stable-horses';
import { ownTrainerKey, useSession } from '@/lib/session';

import { HorseCard } from './horse-card';

const PHONE_CARD = 0.52;

/**
 * Members' Horses tab: the horses the system admin gave this member, as big photo cards.
 * Members cannot add or change horses, and the lock line under the title says so.
 */
export function HorsesScreen() {
  const insets = useSafeAreaInsets();
  const { width, isTablet } = useScreenSize();
  const edges = useSafePadding({ side: isTablet ? spacing.xl : spacing.md });
  const session = useSession();
  const trainer = session ? ownTrainerKey(session) : undefined;
  // A trainer sees their own horses; an owner or the admin sees every horse (decision 0027).
  const horses = useMemo(
    () => (trainer ? stableHorsesOf(trainer) : [...getStableHorses()]),
    [trainer],
  );
  const columns = isTablet ? 2 : 1;
  const cardHeight = isTablet ? size.featureCard + size.thumbLarge : Math.round(width * PHONE_CARD);

  return (
    <FlatList
      key={columns}
      className="bg-background"
      data={horses}
      numColumns={columns}
      keyExtractor={(horse) => horse.key}
      columnWrapperClassName={columns > 1 ? 'gap-compact' : undefined}
      contentContainerClassName="gap-compact"
      renderItem={({ item }) => (
        <View className="flex-1">
          <HorseCard horse={item} height={cardHeight} />
        </View>
      )}
      ListHeaderComponent={<HorsesHeader count={horses.length} />}
      ListEmptyComponent={<EmptyHorses />}
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{
        paddingTop: insets.top + spacing.sm,
        paddingBottom: insets.bottom + size.tabBar + spacing.xl,
        paddingLeft: edges.paddingLeft,
        paddingRight: edges.paddingRight,
      }}
    />
  );
}

/** "Your horses", and the lock line: who added them and that only the stable can change them. */
function HorsesHeader({ count }: { count: number }) {
  const { t, language } = useTranslation();
  const theme = useTheme();
  return (
    <View className="gap-xs pb-sm">
      <Text accessibilityRole="header" className="font-display text-hero text-foreground">
        {t('horses.title')}
      </Text>
      <View className="flex-row items-center gap-xs">
        <SymbolView
          name={{ ios: 'lock.fill', android: 'lock' }}
          size={13}
          tintColor={theme.muted}
        />
        <Text className="flex-1 text-caption text-muted">
          {t('horses.addedBy', {
            count: t(`horses.count.${pluralForm(count, language)}`, { count: String(count) }),
          })}
        </Text>
      </View>
    </View>
  );
}

function EmptyHorses() {
  const { t } = useTranslation();
  return <Text className="text-body text-muted">{t('horses.empty')}</Text>;
}
