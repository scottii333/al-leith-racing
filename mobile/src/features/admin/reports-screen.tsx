import { useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/ui/icon';
import { LoadProblem } from '@/components/ui/load-problem';
import { PageHeader } from '@/components/ui/page-header';
import { size, spacing } from '@/constants/theme';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { useReports } from '@/lib/api/admin-reports';
import { loadState, type LoadState } from '@/lib/api/load-state';

import { MemberPlaceholders } from './member-placeholders';
import { type ReportListItem, reportListItems } from './report-list';
import { ReportRow } from './report-row';

const itemKey = (item: ReportListItem) =>
  item.type === 'section' ? `section-${item.section}` : item.report.id;

/**
 * Account › Reports (system admin only): open reports, then closed ones, a page at a time as the
 * admin scrolls. A tap opens the report to decide on it.
 */
export function ReportsScreen() {
  const insets = useSafeAreaInsets();
  const { isTablet } = useScreenSize();
  const edges = useSafePadding({ top: spacing.sm, side: isTablet ? spacing.xl : spacing.md });
  const server = useReports();
  const slow = useSlowWait(server.waiting);
  const state = loadState({ loaded: server.reports !== undefined, slow, failed: server.failed });
  const [pulled, setPulled] = useState(false);
  const [now] = useState(() => Date.now());

  const refresh = () => {
    setPulled(true);
    void server.reload().finally(() => setPulled(false));
  };

  return (
    <FlatList
      className="bg-background"
      contentInsetAdjustmentBehavior="never"
      contentContainerClassName="self-center tablet:max-w-form"
      contentContainerStyle={{
        ...edges,
        width: '100%',
        paddingBottom: insets.bottom + size.tabBar + spacing.xl,
      }}
      data={state === 'ready' ? reportListItems(server.reports ?? []) : []}
      keyExtractor={itemKey}
      renderItem={({ item }) => <ListItem item={item} now={now} />}
      ListHeaderComponent={<ListTop note={state === 'ready' && server.failed} />}
      ListEmptyComponent={<NotShown state={state} onRetry={server.reload} />}
      ListFooterComponent={server.loadingMore ? <MoreLoading /> : undefined}
      onEndReached={server.loadMore}
      onEndReachedThreshold={0.5}
      refreshControl={
        state === 'ready' ? <RefreshControl refreshing={pulled} onRefresh={refresh} /> : undefined
      }
    />
  );
}

/** Back and the title, and the note when the shown list could not be refreshed. */
function ListTop({ note }: { note: boolean }) {
  const { t } = useTranslation();
  return (
    <View className="gap-lg pb-sm">
      <PageHeader
        title={t('admin.reports')}
        backLabel={t('admin.back')}
        fallback="/members/(account)/account"
      />
      {note ? (
        <Text className="px-xs text-caption text-muted">{t('loadProblem.savedNote')}</Text>
      ) : null}
    </View>
  );
}

/** A group's title, or one report inside its group's rounded card. */
function ListItem({ item, now }: { item: ReportListItem; now: number }) {
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  if (item.type === 'section') {
    return (
      <Text
        accessibilityRole="header"
        className={`px-xs pb-sm text-eyebrow uppercase tracking-widest text-muted ${item.first ? 'pt-sm' : 'pt-lg'}`}
      >
        {t(item.section === 'open' ? 'adminReports.open' : 'adminReports.closed')}
      </Text>
    );
  }
  const corners = `${item.first ? 'rounded-t-card border-t' : ''} ${item.last ? 'rounded-b-card border-b' : ''}`;
  return (
    <View className={`overflow-hidden border-x border-hairline bg-surface ${corners}`}>
      {item.first ? null : <View className="h-hair bg-hairline" />}
      <ReportRow
        report={item.report}
        now={now}
        onPress={() => openScreen(`/members/admin-report/${item.report.id}`)}
      />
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

/** In place of the list: nothing for 0.3 seconds, then shapes, the problem, or "No reports". */
function NotShown({ state, onRetry }: { state: LoadState; onRetry: () => unknown }) {
  const { t } = useTranslation();
  if (state === 'shimmer') return <MemberPlaceholders />;
  if (state === 'problem')
    return <LoadProblem title={t('adminReports.cantLoad')} onRetry={onRetry} />;
  if (state !== 'ready') return null;
  return <NoReports />;
}

function NoReports() {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View className="items-center gap-md pt-xxl">
      <View
        className="items-center justify-center rounded-full bg-tint"
        style={{ width: size.thumb, height: size.thumb }}
      >
        <Icon name="flag" size={28} color={theme.muted} />
      </View>
      <Text className="text-body font-semibold text-foreground">{t('adminReports.empty')}</Text>
    </View>
  );
}
