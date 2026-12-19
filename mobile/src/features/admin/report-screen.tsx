import { type ReactNode, useEffect } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoadProblem } from '@/components/ui/load-problem';
import { PageHeader } from '@/components/ui/page-header';
import { pullDownControl, PullDownNote } from '@/components/ui/pull-down';
import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { size, spacing } from '@/constants/theme';
import { type PullDown, usePullRefresh } from '@/hooks/use-pull-refresh';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTranslation } from '@/i18n';
import { useReports } from '@/lib/api/admin-reports';
import type { AdminReport } from '@/lib/api/admin-reports-read';
import { loadState } from '@/lib/api/load-state';
import { formatMoment } from '@/lib/format-date';

import { MemberPlaceholders } from './member-placeholders';
import { Decision } from './report-decision';
import { othersAboutSame, outcomeKey, reportView } from './report-list';
import { Outcome } from './report-row';
import { TargetCard } from './report-target-card';

const LIST = '/members/(account)/admin-reports';

/**
 * One report (system admin only): what it is about, why, who reported it and when, then the
 * decision for an open one or what was done for a closed one.
 */
export function ReportScreen({ reportId }: { reportId: unknown }) {
  const { t, language } = useTranslation();
  const server = useReports();
  const slow = useSlowWait(server.waiting);
  const state = loadState({ loaded: server.reports !== undefined, slow, failed: server.failed });
  const view = reportView(reportId, server, state);
  // The short note shows only with an older copy on screen; with none, the page says so itself.
  const pull = usePullRefresh(server.reload, server.failed && view.show === 'page');
  // A report further down the list than the pages loaded so far: load on until it is found.
  // Not after a failed page, or it would ask again at once, for ever.
  const lookFurther = view.show === 'shimmer' && state === 'ready' && !server.failed;
  const { loadMore } = server;
  useEffect(() => {
    if (lookFurther) loadMore();
  }, [lookFurther, loadMore, server.reports]);
  if (view.show === 'not-found')
    return (
      <ScreenPlaceholder
        title={t('adminReports.report')}
        message={t('reportSheet.notFound')}
        back={{ label: t('admin.back'), fallback: LIST }}
      />
    );
  const header = (
    <PageHeader title={t('adminReports.report')} backLabel={t('admin.back')} fallback={LIST} />
  );
  if (view.show !== 'page')
    return (
      <ReportPage>
        {header}
        {view.show === 'shimmer' ? <MemberPlaceholders /> : null}
        {view.show === 'problem' ? (
          <LoadProblem title={t('adminReports.cantLoad')} onRetry={server.reload} />
        ) : null}
      </ReportPage>
    );
  const { report } = view;
  return (
    <ReportPage pull={pull}>
      {header}
      <PullDownNote pull={pull} />
      <TargetCard target={report.target} />
      <ReportFacts report={report} />
      {report.closed ? (
        <Outcome
          label={t(outcomeKey(report.target, report.closed.action))}
          closer={t('adminReports.nameAndTime', {
            name: report.closed.by.fullName,
            time: formatMoment(report.closed.at, language),
          })}
        />
      ) : (
        <Decision
          report={report}
          others={othersAboutSame(report, server.reports ?? [], server.complete)}
        />
      )}
    </ReportPage>
  );
}

/** The reason, the reporter's explanation when there is one, and who reported it and when. */
function ReportFacts({ report }: { report: AdminReport }) {
  const { t, language } = useTranslation();
  return (
    <View className="gap-md rounded-card border border-hairline bg-surface p-md">
      <Fact label={t('reportSheet.reason')}>{t(`reportSheet.reasons.${report.reason}`)}</Fact>
      {report.details ? <Fact label={t('adminReports.explanation')}>{report.details}</Fact> : null}
      <Fact label={t('adminReports.reporter')}>
        {t('adminReports.nameAndTime', {
          name: report.reporter.fullName,
          time: formatMoment(report.createdAt, language),
        })}
      </Fact>
    </View>
  );
}

function Fact({ label, children }: { label: string; children: string }) {
  return (
    <View accessible accessibilityLabel={`${label}, ${children}`} className="gap-hair">
      <Text className="text-eyebrow uppercase tracking-widest text-muted">{label}</Text>
      <Text selectable className="text-body text-foreground">
        {children}
      </Text>
    </View>
  );
}

function ReportPage({ children, pull }: { children: ReactNode; pull?: PullDown }) {
  const insets = useSafeAreaInsets();
  const { isTablet } = useScreenSize();
  const edges = useSafePadding({ top: spacing.sm, side: isTablet ? spacing.xl : spacing.md });
  return (
    <ScrollView
      className="bg-background"
      refreshControl={pullDownControl(pull)}
      contentInsetAdjustmentBehavior="never"
      contentContainerClassName="gap-lg self-center tablet:max-w-form"
      contentContainerStyle={{
        ...edges,
        width: '100%',
        paddingBottom: insets.bottom + size.tabBar + spacing.xl,
      }}
    >
      {children}
    </ScrollView>
  );
}
