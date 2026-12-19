import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { EmptyBlock } from '@/components/ui/empty-block';
import { LoadProblem } from '@/components/ui/load-problem';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTranslation } from '@/i18n';
import { toStableHorses, useHorses } from '@/lib/api/horses';
import { loadState, type LoadState } from '@/lib/api/load-state';
import type { StableHorse } from '@/lib/data/stable-horses';

import { HorseCardPlaceholders } from './horse-card-placeholder';
import { HorsesFilterBar, HorsesFilterSheet } from './horses-filter';
import { HorsesList } from './horses-list';
import { useOwnerHorses } from './use-owner-horses';

const NONE: readonly StableHorse[] = [];

/** What stands in for the cards before they load: nothing for 0.3 seconds, then shapes, or the problem. */
function NotLoaded({ state, onRetry }: { state: LoadState; onRetry: () => unknown }) {
  const { t } = useTranslation();
  if (state === 'shimmer') return <HorseCardPlaceholders />;
  if (state === 'problem') return <LoadProblem title={t('horses.cantLoad')} onRetry={onRetry} />;
  return null;
}

/**
 * Horses for owners and the admin: every trainer's horses from our server, read only, with the
 * search and the Filter and sort sheet (decision 0039). They never add a horse.
 */
export function OwnerHorsesScreen() {
  const { t } = useTranslation();
  const server = useHorses();
  const slow = useSlowWait(server.waiting);
  const state = loadState({ loaded: server.horses !== undefined, slow, failed: server.failed });
  const loaded = state === 'ready';
  const all = useMemo(() => toStableHorses(server.horses), [server.horses]);
  const owner = useOwnerHorses(all);
  const pull = usePullRefresh(server.reload, false);

  return (
    <>
      <HorsesList
        horses={loaded ? owner.shown : NONE}
        fadeIn
        header={
          <View className="gap-sm pb-sm">
            <Text accessibilityRole="header" className="font-display text-hero text-foreground">
              {t('ownerHorses.title')}
            </Text>
            <HorsesFilterBar horses={owner} loaded={loaded} failed={state === 'problem'} />
            {loaded && server.failed ? (
              <Text className="px-xs text-caption text-muted">{t('loadProblem.savedNote')}</Text>
            ) : null}
          </View>
        }
        empty={
          loaded ? (
            <EmptyBlock
              icon={owner.filtered ? 'search' : 'horse'}
              text={t(owner.filtered ? 'ownerHorses.empty' : 'horses.empty')}
              muted
            />
          ) : (
            <NotLoaded state={state} onRetry={server.reload} />
          )
        }
        pull={loaded ? pull : undefined}
      />
      <HorsesFilterSheet horses={owner} />
    </>
  );
}
