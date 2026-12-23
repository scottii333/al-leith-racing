import { useState } from 'react';
import { ActivityIndicator, FlatList, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Eyebrow } from '@/components/ui/eyebrow';
import { Icon } from '@/components/ui/icon';
import { LoadProblem } from '@/components/ui/load-problem';
import { PageHeader } from '@/components/ui/page-header';
import { pullDownControl } from '@/components/ui/pull-down';
import { AndroidStatusBarStrip } from '@/components/ui/status-bar-strip';
import { size, spacing } from '@/constants/theme';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { useAdminRecord } from '@/lib/api/admin-record';
import { loadState, type LoadState } from '@/lib/api/load-state';
import { formatDay } from '@/lib/format-date';
import { isFiltered, NO_FILTER, type RecordFilter } from '@/lib/api/record-filter';

import { dayName, type RecordListItem, recordListItems } from './record-list';
import { RecordFilterButton } from './record-filter-button';
import { RecordFilterSheet } from './record-filter-sheet';
import { RecordPlaceholders } from './record-placeholders';
import { RecordRow } from './record-row';
import { LockNote } from './sheet-frame';

const itemKey = (item: RecordListItem) =>
  item.type === 'day' ? `day-${item.id}` : `entry-${item.entry.id}`;

/**
 * Account › Admin record (system admin only): every invite, name correction, removal, hidden item
 * and closed report, newest first, a page at a time as the admin scrolls. Nobody can change it.
 */
export function RecordScreen() {
  const insets = useSafeAreaInsets();
  const edges = useSafePadding({ top: spacing.sm, side: spacing.md });
  const [filter, setFilter] = useState<RecordFilter>(NO_FILTER);
  const [picking, setPicking] = useState(false);
  const server = useAdminRecord(filter);
  const slow = useSlowWait(server.waiting);
  const state = loadState({ loaded: server.entries !== undefined, slow, failed: server.failed });
  const pull = usePullRefresh(server.reload, false);
  const [now] = useState(() => Date.now());

  return (
    <>
      <FlatList
        className="bg-background"
        contentInsetAdjustmentBehavior="never"
        contentContainerClassName="self-center"
        contentContainerStyle={{
          ...edges,
          width: '100%',
          paddingBottom: insets.bottom + size.tabBar + spacing.xl,
        }}
        data={state === 'ready' ? recordListItems(server.entries ?? []) : []}
        keyExtractor={itemKey}
        renderItem={({ item }) => <ListItem item={item} now={now} />}
        ListHeaderComponent={
          <ListTop
            note={state === 'ready' && server.failed}
            filter={filter}
            onFilter={() => setPicking(true)}
          />
        }
        ListEmptyComponent={
          <NotShown state={state} filtered={isFiltered(filter)} onRetry={server.reload} />
        }
        ListFooterComponent={server.loadingMore ? <MoreLoading /> : undefined}
        onEndReached={server.loadMore}
        onEndReachedThreshold={0.5}
        refreshControl={pullDownControl(state === 'ready' ? pull : undefined)}
      />
      <AndroidStatusBarStrip />
      <RecordFilterSheet
        visible={picking}
        applied={filter}
        onApply={(next) => {
          setFilter(next);
          setPicking(false);
        }}
        onClose={() => setPicking(false)}
      />
    </>
  );
}

type ListTopProps = { note: boolean; filter: RecordFilter; onFilter: () => void };

/** Back, the title and Filter, the rule that nobody can change the record, and the note when a refresh failed. */
function ListTop({ note, filter, onFilter }: ListTopProps) {
  const { t } = useTranslation();
  return (
    <View className="gap-lg pb-sm">
      <PageHeader
        title={t('admin.record')}
        backLabel={t('admin.back')}
        fallback="/members/(account)/account"
        trailing={<RecordFilterButton filter={filter} onPress={onFilter} />}
      />
      <LockNote
        text={t(filter.show === 'content_changes' ? 'admin.recordRuleContent' : 'admin.recordRule')}
      />
      {note ? (
        <Text className="px-xs text-caption text-muted">{t('loadProblem.savedNote')}</Text>
      ) : null}
    </View>
  );
}

/** A day's title, or one entry inside its day's rounded card. */
function ListItem({ item, now }: { item: RecordListItem; now: number }) {
  const { t, language } = useTranslation();
  if (item.type === 'day') {
    const name = dayName(item.day, now);
    return (
      <Eyebrow
        accessibilityRole="header"
        className={`px-xs pb-sm text-eyebrow text-muted ${item.first ? 'pt-sm' : 'pt-lg'}`}
      >
        {name === 'date'
          ? formatDay(item.moment, language)
          : t(name === 'today' ? 'adminRecord.today' : 'adminRecord.yesterday')}
      </Eyebrow>
    );
  }
  const corners = `${item.first ? 'rounded-t-card border-t' : ''} ${item.last ? 'rounded-b-card border-b' : ''}`;
  return (
    <View className={`overflow-hidden border-x border-hairline bg-surface ${corners}`}>
      {item.first ? null : <View className="h-hair bg-hairline" />}
      <RecordRow entry={item.entry} />
    </View>
  );
}

function MoreLoading() {
  return (
    <View className="py-md">
      <ActivityIndicator />
    </View>
  );
}

/** In place of the list: nothing for 0.3 seconds, then shapes, the problem, or "No entries". */
function NotShown({
  state,
  filtered,
  onRetry,
}: {
  state: LoadState;
  filtered: boolean;
  onRetry: () => unknown;
}) {
  const { t } = useTranslation();
  if (state === 'shimmer') return <RecordPlaceholders />;
  if (state === 'problem')
    return <LoadProblem title={t('adminRecord.cantLoad')} onRetry={onRetry} />;
  if (state !== 'ready') return null;
  return <NoEntries filtered={filtered} />;
}

function NoEntries({ filtered }: { filtered: boolean }) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View className="items-center gap-md pt-xxl">
      <View
        className="items-center justify-center rounded-full bg-tint"
        style={{ width: size.thumb, height: size.thumb }}
      >
        <Icon name="file-text" size={28} color={theme.muted} />
      </View>
      <Text className="text-body font-semibold text-foreground">
        {t(filtered ? 'adminRecord.filter.noMatch' : 'adminRecord.empty')}
      </Text>
    </View>
  );
}
