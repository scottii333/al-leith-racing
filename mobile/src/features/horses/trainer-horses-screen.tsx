import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';

import { AddPill } from '@/components/ui/add-pill';
import { Button } from '@/components/ui/button';
import { LoadProblem } from '@/components/ui/load-problem';
import { addPlace } from '@/features/members/add-place';
import { PhotoNote } from '@/features/members/photo-note';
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
 * A trainer's Horses: "Your horses", kept by our server, and one "Add horse" (decision 0033). Our
 * server shows a trainer only their own horses (rule R3).
 */
export function TrainerHorsesScreen() {
  const { t } = useTranslation();
  const server = useOwnHorses();
  const slow = useSlowWait(server.waiting);
  const state = loadState({ loaded: server.horses !== undefined, slow, failed: server.failed });
  const loaded = state === 'ready';
  const horses = useMemo(() => toStableHorses(server.horses), [server.horses]);
  const place = addPlace(state, horses.length === 0);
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
            count={loaded && place === 'top' ? horses.length : undefined}
            onAdd={place === 'top' ? () => setAdding(true) : undefined}
            stale={loaded && server.failed}
          />
        }
        empty={
          place === 'note' ? (
            <PhotoNote text={t('addHorse.empty')}>
              <Button
                variant="onPhoto"
                title={t('addHorse.short')}
                onPress={() => setAdding(true)}
                testID="horses-add-empty"
              />
            </PhotoNote>
          ) : (
            <NotLoaded state={state} onRetry={server.reload} />
          )
        }
        refreshing={pulled}
        onRefresh={loaded ? refresh : undefined}
      />
      <AddHorseSheet visible={adding} horses={horses} onClose={() => setAdding(false)} />
    </>
  );
}

type TrainerHorsesHeaderProps = {
  /** How many horses, or nothing while they load or when there are none. */
  count: number | undefined;
  /** Nothing when the list is empty: the note's button is then the one Add on the screen. */
  onAdd: (() => void) | undefined;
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
          {counted ? <Text className="text-caption text-muted">{counted}</Text> : null}
        </View>
        {onAdd ? (
          <AddPill title={t('addHorse.short')} onPress={onAdd} testID="horses-add-top" />
        ) : null}
      </View>
      {stale ? (
        <Text className="px-xs text-caption text-muted">{t('loadProblem.savedNote')}</Text>
      ) : null}
    </View>
  );
}
