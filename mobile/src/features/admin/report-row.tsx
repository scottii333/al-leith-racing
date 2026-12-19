import { Platform, Pressable, Text, View } from 'react-native';

import { arrowForward } from '@/components/ui/arrow-icons';
import { Icon } from '@/components/ui/icon';
import { size } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import type { AdminReport } from '@/lib/api/admin-reports-read';
import { timeAgo } from '@/lib/time-ago';

import { outcomeKey, reportHeadline, reportOverline } from './report-list';
import { RowOutcome } from './report-row-outcome';
import { ReportTile } from './report-tile';

type ReportRowProps = { report: AdminReport; now: number; onPress: () => void };

/** The words of a row, in the order a screen reader says them. */
function useRowWords(report: AdminReport, now: number) {
  const { t } = useTranslation();
  const ago = timeAgo(Date.parse(report.createdAt), now);
  const { closed, target } = report;
  return {
    overline: reportOverline(target, t),
    headline: reportHeadline(target, t),
    reason: t(`reportSheet.reasons.${report.reason}`),
    reporter: t('adminReports.reportedBy', { name: report.reporter.fullName }),
    when: t(`comments.time.${ago.unit}`, { count: String(ago.count) }),
    outcome: closed ? t(outcomeKey(target, closed.action)) : undefined,
    closer: closed ? t('adminReports.closedBy', { name: closed.by.fullName }) : undefined,
  };
}

/**
 * One report in the list: what it is about, the reason, who reported it and when; a closed one adds
 * what was done and by whom, under the words, on its own lines. Android lists have no arrows, so
 * only iPhone shows one.
 */
export function ReportRow({ report, now, onPress }: ReportRowProps) {
  const theme = useTheme();
  const words = useRowWords(report, now);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={Object.values(words).filter(Boolean).join(', ')}
      onPress={onPress}
      className={`min-h-touch px-md pt-compact active:opacity-70 ${words.outcome ? 'pb-xs' : 'pb-compact'}`}
    >
      <View className="flex-row items-start gap-compact">
        <ReportTile kind={report.target.kind} size={size.touch} />
        <View className="flex-1">
          <View className="flex-row items-baseline gap-sm">
            <Text className="flex-1 text-caption text-muted" numberOfLines={1}>
              {words.overline}
            </Text>
            <Text className="text-caption text-muted">{words.when}</Text>
          </View>
          <Text className="text-body font-bold text-foreground" numberOfLines={1}>
            {words.headline}
          </Text>
          <Text className="text-body text-foreground">{words.reason}</Text>
          <Text className="text-caption text-muted">{words.reporter}</Text>
        </View>
        {Platform.OS === 'ios' ? (
          <View className="self-center">
            <Icon name={arrowForward()} size={16} color={theme.muted} />
          </View>
        ) : null}
      </View>
      {words.outcome ? <RowOutcome label={words.outcome} closer={words.closer} /> : null}
    </Pressable>
  );
}

/** What was done, on a small cream pill, then who closed it. */
export function Outcome({ label, closer }: { label: string; closer?: string }) {
  return (
    <View className="mt-xs flex-row flex-wrap items-center gap-sm">
      <View className="rounded-full bg-tint px-sm py-hair">
        <Text className="text-caption font-semibold text-primary">{label}</Text>
      </View>
      {closer ? <Text className="text-caption text-muted">{closer}</Text> : null}
    </View>
  );
}
