import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddPill } from '@/components/ui/add-pill';
import { LoadProblem } from '@/components/ui/load-problem';
import { PageHeader } from '@/components/ui/page-header';
import { pullDownControl } from '@/components/ui/pull-down';
import { SearchBar } from '@/components/ui/search-bar';
import { AndroidStatusBarStrip } from '@/components/ui/status-bar-strip';
import { size, spacing } from '@/constants/theme';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTranslation } from '@/i18n';
import { useContentTrainers } from '@/lib/api/admin-content-trainers';
import { loadState } from '@/lib/api/load-state';

import { PillButton } from './pill-button';
import { matchTrainers } from './trainer-list';
import { SavedNote, TrainerListBody } from './trainer-list-body';

/**
 * Account › Admin › Content › Trainers (system admin only): the Team page's trainers in their three
 * countries, with search, Add and Reorder. The whole list comes in one answer (a few dozen rows).
 */
export function TrainersScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const edges = useSafePadding({ top: spacing.sm, side: spacing.md });
  const server = useContentTrainers();
  const slow = useSlowWait(server.waiting);
  const state = loadState({ loaded: server.trainers !== undefined, slow, failed: server.failed });
  const [query, setQuery] = useState('');
  const pull = usePullRefresh(server.reload, false);
  const openScreen = useOpenScreen();
  const shown = matchTrainers(server.trainers ?? [], query);

  return (
    <>
      <ScrollView
        className="bg-background"
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="never"
        contentContainerClassName="grow gap-lg self-center"
        contentContainerStyle={{
          ...edges,
          width: '100%',
          paddingBottom: insets.bottom + size.tabBar + spacing.xl,
        }}
        refreshControl={pullDownControl(state === 'ready' ? pull : undefined)}
      >
        <PageHeader
          title={t('adminContent.rows.trainers')}
          backLabel={t('admin.back')}
          fallback="/members/(account)/admin-content"
        />
        {state === 'problem' ? (
          <LoadProblem title={t('community.cantLoad')} onRetry={server.reload} />
        ) : (
          <>
            <SearchBar
              placeholder={t('adminContent.trainers.search')}
              value={query}
              onChangeText={setQuery}
            />
            <CountRow
              count={state === 'ready' ? shown.length : undefined}
              canReorder={(server.trainers?.length ?? 0) > 1}
            />
            {state === 'ready' && server.failed ? <SavedNote /> : null}
            <TrainerListBody
              state={state}
              shown={shown}
              searching={query.trim() !== ''}
              onOpen={(trainer) => openScreen(`/members/admin-content-trainer/${trainer.id}`)}
            />
          </>
        )}
      </ScrollView>
      <AndroidStatusBarStrip />
    </>
  );
}

type CountRowProps = { count: number | undefined; canReorder: boolean };

/** The count with Reorder and Add; while loading the row keeps its height but shows nothing, as the canvas does. */
function CountRow({ count, canReorder }: CountRowProps) {
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  if (count === undefined) return <View className="min-h-touch" />;
  return (
    <View className="flex-row items-center gap-sm">
      <Text className="flex-1 px-xs text-caption text-muted">
        {t('adminContent.trainers.count', { count: String(count) })}
      </Text>
      {canReorder ? (
        <PillButton
          title={t('adminContent.trainers.reorder')}
          onPress={() => openScreen('/members/admin-content-trainers-order')}
        />
      ) : null}
      <AddPill
        title={t('adminContent.trainers.add')}
        onPress={() => openScreen('/members/admin-content-trainer-new')}
      />
    </View>
  );
}
