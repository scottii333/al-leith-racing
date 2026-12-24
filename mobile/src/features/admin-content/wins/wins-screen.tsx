import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddPill } from '@/components/ui/add-pill';
import { EmptyBlock } from '@/components/ui/empty-block';
import { LoadProblem } from '@/components/ui/load-problem';
import { PageHeader } from '@/components/ui/page-header';
import { pullDownControl } from '@/components/ui/pull-down';
import { SearchBar } from '@/components/ui/search-bar';
import { AndroidStatusBarStrip } from '@/components/ui/status-bar-strip';
import { size, spacing } from '@/constants/theme';
import { ChoiceChips } from '@/features/admin/choice-chips';
import { pluralForm } from '@/features/races/race-text';
import { SettingsGroup } from '@/features/settings/settings-rows';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTranslation } from '@/i18n';
import { type AdminWin, useAdminWins, type WinsData } from '@/lib/api/admin-content-wins';
import { loadState } from '@/lib/api/load-state';

import { filterWins, horseNameOf, seasonsOf, WIN_FILTERS, type WinFilter } from './win-list';
import { WinListShapes } from './win-list-shapes';
import { WinRow } from './win-row';

const FILTER_WORDS = {
  all: 'admin.filters.all',
  shown: 'adminContent.wins.shown',
  hidden: 'adminContent.hidden',
} as const;

const ADD = '/members/admin-content-win-new';

/**
 * Account › Admin › Content › Wins (system admin only): every win, newest first and by season,
 * with search, Shown and Hidden, and Add. Our server sends them all in one answer, so a plain
 * scrolling page is enough.
 */
export function WinsScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const edges = useSafePadding({ top: spacing.sm, side: spacing.md });
  const server = useAdminWins();
  const slow = useSlowWait(server.waiting);
  const state = loadState({ loaded: server.data !== undefined, slow, failed: server.failed });
  const [filter, setFilter] = useState<WinFilter>('all');
  const [query, setQuery] = useState('');
  const pull = usePullRefresh(server.reload, false);
  const shown = server.data ? filterWins(server.data.wins, server.data.horses, filter, query) : [];

  return (
    <>
      <ScrollView
        className="bg-background"
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="never"
        contentContainerClassName="gap-lg self-center"
        contentContainerStyle={{
          ...edges,
          width: '100%',
          paddingBottom: insets.bottom + size.tabBar + spacing.xl,
        }}
        refreshControl={pullDownControl(state === 'ready' ? pull : undefined)}
      >
        <PageHeader
          title={t('adminContent.wins.title')}
          backLabel={t('admin.back')}
          fallback="/members/(account)/admin-content"
        />
        {state === 'problem' ? (
          <LoadProblem title={t('horseWins.cantLoad')} onRetry={server.reload} />
        ) : (
          <>
            <SearchBar
              placeholder={t('adminContent.wins.search')}
              value={query}
              onChangeText={setQuery}
            />
            <ChoiceChips
              label={t('adminContent.wins.show')}
              choices={WIN_FILTERS}
              value={filter}
              wordOf={(choice) => t(FILTER_WORDS[choice])}
              onChange={setFilter}
            />
            <CountRow count={state === 'ready' ? shown.length : undefined} />
            {state === 'ready' && server.failed ? (
              <Text className="px-xs text-caption text-muted">{t('loadProblem.savedNote')}</Text>
            ) : null}
            {state === 'ready' && server.data ? (
              <Seasons wins={shown} data={server.data} />
            ) : state === 'shimmer' ? (
              <WinListShapes />
            ) : null}
          </>
        )}
      </ScrollView>
      <AndroidStatusBarStrip />
    </>
  );
}

/** The count and Add; while loading the row keeps its height but shows neither, as the canvas does. */
function CountRow({ count }: { count: number | undefined }) {
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  if (count === undefined) return <View className="min-h-touch" />;
  return (
    <View className="flex-row items-center gap-sm">
      <Text className="flex-1 px-xs text-caption text-muted">
        {t('adminContent.wins.count', { count: String(count) })}
      </Text>
      <AddPill title={t('adminContent.wins.add')} onPress={() => openScreen(ADD)} />
    </View>
  );
}

function Seasons({ wins, data }: { wins: readonly AdminWin[]; data: WinsData }) {
  const { t, language } = useTranslation();
  const openScreen = useOpenScreen();
  if (wins.length === 0) {
    return (
      <View className="pt-xxl">
        {data.wins.length === 0 ? (
          <EmptyBlock
            icon="trophy"
            text={t('adminContent.wins.empty')}
            action={{ label: t('adminContent.wins.add'), onPress: () => openScreen(ADD) }}
          />
        ) : (
          <EmptyBlock icon="search" text={t('adminContent.wins.noMatch')} muted />
        )}
      </View>
    );
  }
  return (
    <>
      {seasonsOf(wins).map(({ year, wins: inYear }) => (
        <SettingsGroup
          key={year}
          title={t(`adminContent.wins.season.${pluralForm(inYear.length, language)}`, {
            year,
            count: String(inYear.length),
          })}
        >
          {inYear.map((win) => (
            <WinRow
              key={win.id}
              win={win}
              horse={horseNameOf(win, data.horses)}
              onPress={() => openScreen(`/members/admin-content-win/${win.id}`)}
            />
          ))}
        </SettingsGroup>
      ))}
    </>
  );
}
