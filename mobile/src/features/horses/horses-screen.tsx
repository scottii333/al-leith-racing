import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassPill } from '@/components/ui/glass-pill';
import { size, spacing } from '@/constants/theme';
import { pluralForm } from '@/features/races/race-text';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { stableHorsesOf, useStableHorses } from '@/lib/data/stable-horses';
import { ownTrainerKey, useSession } from '@/lib/session';

import { AddHorseSheet } from './add-horse-sheet';
import { HorseCard } from './horse-card';

const PHONE_CARD = 0.52;

/**
 * Members' Horses tab, as big photo cards. A trainer sees their own horses and adds more with +
 * (decision 0033); an owner or the admin sees every horse, read only, and the lock line says so.
 */
export function HorsesScreen() {
  const insets = useSafeAreaInsets();
  const { width, isTablet } = useScreenSize();
  const edges = useSafePadding({ side: isTablet ? spacing.xl : spacing.md });
  const session = useSession();
  const trainer = session ? ownTrainerKey(session) : undefined;
  const all = useStableHorses();
  // A trainer sees their own horses; an owner or the admin sees every horse (decision 0027).
  const horses = useMemo(() => (trainer ? stableHorsesOf(trainer, all) : [...all]), [all, trainer]);
  const [adding, setAdding] = useState(false);
  const columns = isTablet ? 2 : 1;
  const cardHeight = isTablet ? size.featureCard + size.thumbLarge : Math.round(width * PHONE_CARD);

  return (
    <>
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
        ListHeaderComponent={
          <HorsesHeader count={horses.length} onAdd={trainer ? () => setAdding(true) : undefined} />
        }
        ListEmptyComponent={<EmptyHorses />}
        ListFooterComponent={
          trainer ? <AddHorseButton onPress={() => setAdding(true)} /> : undefined
        }
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{
          paddingTop: insets.top + spacing.sm,
          paddingBottom: insets.bottom + size.tabBar + spacing.xl,
          paddingLeft: edges.paddingLeft,
          paddingRight: edges.paddingRight,
        }}
      />
      {trainer ? (
        <AddHorseSheet visible={adding} trainer={trainer} onClose={() => setAdding(false)} />
      ) : null}
    </>
  );
}

/** The dashed "+ Add a horse" under a trainer's horses. */
function AddHorseButton({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <Pressable
      testID="horses-add"
      accessibilityRole="button"
      onPress={onPress}
      className="mt-sm min-h-control items-center justify-center rounded-card border border-dashed border-muted active:opacity-70"
    >
      <Text className="text-label font-semibold text-primary">+ {t('addHorse.title')}</Text>
    </Pressable>
  );
}

type HorsesHeaderProps = { count: number; onAdd?: () => void };

/**
 * "Your horses" and how many. A trainer gets + to add one; others get the lock line: who added
 * them and that only the stable can change them.
 */
function HorsesHeader({ count, onAdd }: HorsesHeaderProps) {
  const { t, language } = useTranslation();
  const theme = useTheme();
  const counted = t(`horses.count.${pluralForm(count, language)}`, { count: String(count) });
  if (onAdd) {
    return (
      <View className="flex-row items-center gap-sm pb-sm">
        <View className="flex-1 gap-xs">
          <Text accessibilityRole="header" className="font-display text-hero text-foreground">
            {t('horses.title')}
          </Text>
          <Text className="text-caption text-muted">{t('addHorse.intro', { count: counted })}</Text>
        </View>
        <GlassPill
          label={t('addHorse.title')}
          icon={{ ios: 'plus', android: 'add' }}
          onPress={onAdd}
        />
      </View>
    );
  }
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
          {t('horses.addedBy', { count: counted })}
        </Text>
      </View>
    </View>
  );
}

function EmptyHorses() {
  const { t } = useTranslation();
  return <Text className="text-body text-muted">{t('horses.empty')}</Text>;
}
