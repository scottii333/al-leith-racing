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
import { TrainerPicker } from '@/features/trainer-filter/trainer-picker';
import { useTranslation } from '@/i18n';
import { stableHorsesOf, useStableHorses } from '@/lib/data/stable-horses';
import type { TeamKey } from '@/lib/data/team';
import { ownTrainerKey, useSession } from '@/lib/session';

import { AddHorseSheet } from './add-horse-sheet';
import { HorseCard } from './horse-card';
import { OwnerHorsesControls } from './owner-horses-controls';
import { useOwnerHorses } from './use-owner-horses';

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
  const owner = useOwnerHorses(horses);
  // Owners and the admin search, filter and sort; a trainer sees their own list as it is.
  const shown = trainer ? horses : owner.shown;
  const [adding, setAdding] = useState(false);
  const columns = isTablet ? 2 : 1;
  const cardHeight = isTablet ? size.featureCard + size.thumbLarge : Math.round(width * PHONE_CARD);

  return (
    <>
      <FlatList
        key={columns}
        className="bg-background"
        data={shown}
        numColumns={columns}
        keyExtractor={(horse) => horse.key}
        columnWrapperClassName={columns > 1 ? 'gap-compact' : undefined}
        contentContainerClassName="gap-compact"
        renderItem={({ item }) => (
          // Equal widths side by side on a tablet. On a phone (one column) `flex-1` would squash the
          // card's height to nothing and the cards would pile on top of each other.
          <View className={columns > 1 ? 'flex-1' : undefined}>
            <HorseCard horse={item} height={cardHeight} />
          </View>
        )}
        ListHeaderComponent={
          <HorsesTop
            count={horses.length}
            onAdd={trainer ? () => setAdding(true) : undefined}
            owner={trainer ? undefined : owner}
            edge={edges.paddingRight}
          />
        }
        ListEmptyComponent={<EmptyHorses filtered={horses.length > 0} />}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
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
      <HorsesSheets
        trainer={trainer}
        adding={adding}
        onCloseAdd={() => setAdding(false)}
        owner={owner}
      />
    </>
  );
}

type HorsesSheetsProps = {
  trainer: TeamKey | undefined;
  adding: boolean;
  onCloseAdd: () => void;
  owner: ReturnType<typeof useOwnerHorses>;
};

/** Add a horse for a trainer; the trainer filter page for owners and the admin. */
function HorsesSheets({ trainer, adding, onCloseAdd, owner }: HorsesSheetsProps) {
  if (trainer) return <AddHorseSheet visible={adding} trainer={trainer} onClose={onCloseAdd} />;
  return (
    <TrainerPicker
      visible={owner.picking}
      mode="many"
      chosen={owner.trainers}
      onClose={() => owner.setPicking(false)}
      onApply={owner.apply}
    />
  );
}

type HorsesTopProps = {
  count: number;
  onAdd?: () => void;
  /** Owners and the admin get the search, chips, filter and sort. */
  owner?: ReturnType<typeof useOwnerHorses>;
  edge: number;
};

function HorsesTop({ count, onAdd, owner, edge }: HorsesTopProps) {
  return (
    <View className="gap-sm pb-sm">
      <HorsesHeader count={count} onAdd={onAdd} />
      {owner ? <OwnerHorsesControls horses={owner} edge={edge} /> : null}
    </View>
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
      <View className="flex-row items-center gap-sm">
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
    <View className="gap-xs">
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

/** Nothing to show: no horses at all, or none that match the owner's search and filter. */
function EmptyHorses({ filtered }: { filtered: boolean }) {
  const { t } = useTranslation();
  return (
    <Text className="text-body text-muted">
      {t(filtered ? 'ownerHorses.empty' : 'horses.empty')}
    </Text>
  );
}
