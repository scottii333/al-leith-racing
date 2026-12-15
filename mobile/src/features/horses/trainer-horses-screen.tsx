import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { AddPill } from '@/components/ui/add-pill';
import { LoadProblem } from '@/components/ui/load-problem';
import { pluralForm } from '@/features/races/race-text';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTranslation } from '@/i18n';
import { toStableHorses, useOwnHorses } from '@/lib/api/horses';
import { loadState, type LoadState } from '@/lib/api/load-state';
import type { StableHorse } from '@/lib/data/stable-horses';

import { AddHorseSheet } from './add-horse-sheet';
import { HorseCardPlaceholders } from './horse-card-placeholder';
import { HorsesList } from './horses-list';

const NONE: readonly StableHorse[] = [];

/** What stands in for the cards before they load: nothing for 0.3 seconds, then shapes, or the problem. */
function NotLoaded({ state, onRetry }: { state: LoadState; onRetry: () => unknown }) {
  const { t } = useTranslation();
  if (state === 'shimmer') return <HorseCardPlaceholders />;
  if (state === 'problem') return <LoadProblem title={t('horses.cantLoad')} onRetry={onRetry} />;
  return null;
}

/**
 * A trainer's Horses: "Your horses", kept by our server, and "+ Add horse" (decision 0033). Our
 * server shows a trainer only their own horses (rule R3).
 */
export function TrainerHorsesScreen() {
  const { t } = useTranslation();
  const server = useOwnHorses();
  const slow = useSlowWait(server.waiting);
  const state = loadState({ loaded: server.horses !== undefined, slow, failed: server.failed });
  const loaded = state === 'ready';
  const horses = useMemo(() => toStableHorses(server.horses), [server.horses]);
  const [adding, setAdding] = useState(false);
  const [pulled, setPulled] = useState(false);

  const refresh = () => {
    setPulled(true);
    void server.reload().finally(() => setPulled(false));
  };

  return (
    <>
      <HorsesList
        horses={loaded ? horses : NONE}
        fadeIn
        header={
          <TrainerHorsesHeader
            count={loaded ? horses.length : undefined}
            onAdd={() => setAdding(true)}
            stale={loaded && server.failed}
          />
        }
        empty={
          loaded ? (
            <Text className="text-body text-muted">{t('horses.empty')}</Text>
          ) : (
            <NotLoaded state={state} onRetry={server.reload} />
          )
        }
        footer={loaded ? <AddHorseButton onPress={() => setAdding(true)} /> : undefined}
        refreshing={pulled}
        onRefresh={loaded ? refresh : undefined}
      />
      <AddHorseSheet visible={adding} horses={horses} onClose={() => setAdding(false)} />
    </>
  );
}

type TrainerHorsesHeaderProps = {
  /** How many horses, or nothing while they load: then there is no count and no Add yet. */
  count: number | undefined;
  onAdd: () => void;
  /** True when the list shown is a saved copy that could not be refreshed. */
  stale: boolean;
};

/** "Your horses", how many, and the outlined "+ Add horse". */
function TrainerHorsesHeader({ count, onAdd, stale }: TrainerHorsesHeaderProps) {
  const { t, language } = useTranslation();
  const counted =
    count === undefined
      ? undefined
      : t(`horses.count.${pluralForm(count, language)}`, { count: String(count) });
  return (
    <View className="gap-sm pb-sm">
      <View className="flex-row items-center gap-sm">
        <View className="flex-1 gap-xs">
          <Text accessibilityRole="header" className="font-display text-hero text-foreground">
            {t('horses.title')}
          </Text>
          {counted ? (
            <Text className="text-caption text-muted">
              {t('addHorse.intro', { count: counted })}
            </Text>
          ) : null}
        </View>
        {counted ? (
          <AddPill title={t('addHorse.short')} onPress={onAdd} testID="horses-add-top" />
        ) : null}
      </View>
      {stale ? (
        <Text className="px-xs text-caption text-muted">{t('loadProblem.savedNote')}</Text>
      ) : null}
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
