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
import { MemberPlaceholders } from '@/features/admin/member-placeholders';
import { pluralForm } from '@/features/races/race-text';
import { SettingsGroup } from '@/features/settings/settings-rows';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTranslation } from '@/i18n';
import { trainerNamesOf, useHorseTrainers } from '@/lib/api/admin-content-horse-trainers';
import { type ContentHorse, useContentHorses } from '@/lib/api/admin-content-horses';
import { loadState } from '@/lib/api/load-state';

import { ContentListRow } from '../shared/content-list-row';
import { HorseBadge } from './horse-badge';
import {
  filterHorses,
  HORSE_FILTERS,
  type HorseFilter,
  horseLine,
  trainersLine,
} from './horse-list';

const NONE: readonly ContentHorse[] = [];

/**
 * Account › Admin › Content › Horses (system admin only): the stable's public horses A to Z with
 * the country bred in and who trains each, search, Shown and Hidden, and Add. Our server sends the
 * whole list in one answer, so a plain scrolling page is enough.
 */
export function HorsesScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const edges = useSafePadding({ top: spacing.sm, side: spacing.md });
  const server = useContentHorses();
  const slow = useSlowWait(server.waiting);
  const state = loadState({ loaded: server.horses !== undefined, slow, failed: server.failed });
  const [filter, setFilter] = useState<HorseFilter>('all');
  const [query, setQuery] = useState('');
  const pull = usePullRefresh(server.reload, false);
  const horses = server.horses ?? NONE;
  const shown = filterHorses(horses, filter, query);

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
          title={t('adminContent.horses.title')}
          backLabel={t('admin.back')}
          fallback="/members/(account)/admin-content"
        />
        {state === 'problem' ? (
          <LoadProblem title={t('horses.cantLoad')} onRetry={server.reload} />
        ) : (
          <>
            <SearchBar
              placeholder={t('adminContent.horses.search')}
              value={query}
              onChangeText={setQuery}
            />
            <ChoiceChips
              label={t('adminContent.horses.show')}
              choices={HORSE_FILTERS}
              value={filter}
              wordOf={(choice) => t(FILTER_WORDS[choice])}
              onChange={setFilter}
            />
            <CountRow
              count={state === 'ready' ? shown.length : undefined}
              all={horses.length === 0}
            />
            {state === 'ready' && server.failed ? (
              <Text className="px-xs text-caption text-muted">{t('loadProblem.savedNote')}</Text>
            ) : null}
            {state === 'ready' ? (
              <Horses horses={shown} none={horses.length === 0} />
            ) : state === 'shimmer' ? (
              <MemberPlaceholders />
            ) : null}
          </>
        )}
      </ScrollView>
      <AndroidStatusBarStrip />
    </>
  );
}

const FILTER_WORDS = {
  all: 'admin.filters.all',
  shown: 'adminContent.horses.shown',
  hidden: 'adminContent.hidden',
} as const;

/** The count and Add; while loading the row keeps its height but shows neither, as the canvas does. */
function CountRow({ count, all }: { count: number | undefined; all: boolean }) {
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  if (count === undefined) return <View className="min-h-touch" />;
  return (
    <View className="flex-row items-center gap-sm">
      <Text className="flex-1 px-xs text-caption text-muted">
        {t(all ? 'adminContent.horses.countNone' : 'adminContent.horses.count', {
          count: String(count),
        })}
      </Text>
      <AddPill
        title={t('adminContent.horses.add')}
        onPress={() => openScreen('/members/admin-content-horse-new')}
      />
    </View>
  );
}

function Horses({ horses, none }: { horses: readonly ContentHorse[]; none: boolean }) {
  const { t, language } = useTranslation();
  const openScreen = useOpenScreen();
  const trainers = useHorseTrainers();
  if (horses.length === 0) {
    return (
      <View className="pt-xxl">
        {none ? (
          <EmptyBlock
            icon="horse"
            text={t('horses.empty')}
            action={{
              label: t('addHorse.short'),
              onPress: () => openScreen('/members/admin-content-horse-new'),
            }}
          />
        ) : (
          <EmptyBlock icon="search" text={t('adminContent.horses.noMatch')} muted />
        )}
      </View>
    );
  }
  return (
    <SettingsGroup>
      {horses.map((horse) => (
        <ContentListRow
          key={horse.id}
          title={horse.name}
          sub={horseLine([
            horse.bredIn ? t(`adminContent.horses.countries.${horse.bredIn}`) : undefined,
            trainersLine(trainerNamesOf(horse.id, trainers ?? []), (count) =>
              t(`adminContent.horses.trainerCount.${pluralForm(count, language)}`, {
                count: String(count),
              }),
            ),
          ])}
          hidden={horse.hidden}
          leading={<HorseBadge />}
          onPress={() => openScreen(`/members/admin-content-horse/${horse.id}`)}
        />
      ))}
    </SettingsGroup>
  );
}
