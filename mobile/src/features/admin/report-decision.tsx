import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';

import { ErrorText } from '@/components/ui/error-text';
import { Icon, type IconName } from '@/components/ui/icon';
import { SAVE_PROBLEM_WORDS } from '@/components/ui/save-problem-text';
import { withAlpha } from '@/constants/theme';
import { pluralForm } from '@/features/races/race-text';
import { useBack } from '@/hooks/use-back';
import { useTheme } from '@/hooks/use-theme';
import { type MessageKey, useTranslation } from '@/i18n';
import { useCloseReport } from '@/lib/api/admin-reports';
import type { AdminReport, ReportAction } from '@/lib/api/admin-reports-read';
import { formatNumber } from '@/lib/format-number';
import { showToast } from '@/lib/toast';

import { accessPerson, allowedActions, closeOutcome, doneKey } from './report-list';

type T = ReturnType<typeof useTranslation>['t'];

/** Closes the report with one action, then goes back with a toast, or says why it did not. */
function useDecide(report: AdminReport) {
  const { t } = useTranslation();
  const close = useCloseReport();
  const back = useBack('/members/(account)/admin-reports');
  const [busy, setBusy] = useState<ReportAction>();
  const [error, setError] = useState<MessageKey>();
  const decide = async (action: ReportAction) => {
    setBusy(action);
    setError(undefined);
    const outcome = closeOutcome(await close(report.id, action));
    // The buttons stay off while the screen leaves, so a quick second tap sends nothing.
    if (outcome.back) {
      if (outcome.toast) showToast(t(doneKey(report.target, action)));
      back();
      return;
    }
    setBusy(undefined);
    setError('gone' in outcome ? 'reportSheet.notFound' : SAVE_PROBLEM_WORDS[outcome.problem]);
  };
  return { busy, error, decide };
}

/** Asks first with the phone's own two-button alert: Cancel, then the action in red. */
function confirmRemove(t: T, report: AdminReport, action: ReportAction, run: () => void) {
  const { target } = report;
  const name = accessPerson(target).fullName;
  const [title, text, button] =
    action === 'remove_access' || target.kind === 'member'
      ? [
          t('admin.detail.removeTitle', { name }),
          t('admin.detail.removeText', { name }),
          t('admin.detail.remove'),
        ]
      : [
          t(`adminReports.confirm.${target.kind}.title`),
          t(`adminReports.confirm.${target.kind}.text`, { trainer: name }),
          t('adminReports.confirm.remove'),
        ];
  Alert.alert(title, text, [
    { text: t('admin.cancel'), style: 'cancel' },
    { text: button, style: 'destructive', onPress: run },
  ]);
}

const BUTTONS: Record<
  ReportAction,
  { icon?: IconName; words: (report: AdminReport) => MessageKey }
> = {
  remove_content: {
    icon: 'trash',
    words: (report) =>
      report.target.kind === 'comment' ? 'adminReports.removeComment' : 'adminReports.removeUpdate',
  },
  remove_access: { icon: 'user-minus', words: () => 'admin.detail.remove' },
  no_action: { words: () => 'adminReports.noAction' },
};

type DecisionProps = { report: AdminReport; others: number | undefined };

/**
 * The admin's decision on an open report: the two removes in red, asked first, then No action in an
 * outline, which closes at once. The line under them says how many other reports close with it.
 */
export function Decision({ report, others }: DecisionProps) {
  const { t } = useTranslation();
  const { busy, error, decide } = useDecide(report);
  return (
    <View className="gap-sm">
      <Text
        accessibilityRole="header"
        className="px-xs text-eyebrow uppercase tracking-widest text-muted"
      >
        {t('adminReports.decision')}
      </Text>
      {allowedActions(report.target).map((action) => (
        <DecisionButton
          key={action}
          title={t(BUTTONS[action].words(report))}
          icon={BUTTONS[action].icon}
          danger={action !== 'no_action'}
          busy={busy === action}
          disabled={busy !== undefined}
          onPress={() =>
            action === 'no_action'
              ? void decide(action)
              : confirmRemove(t, report, action, () => void decide(action))
          }
        />
      ))}
      <AlsoCloses report={report} others={others} />
      <ErrorText text={error ? t(error) : undefined} className="px-xs" />
    </View>
  );
}

/** "Also closes 2 other reports about this update.", only when there are others. */
function AlsoCloses({ report, others }: DecisionProps) {
  const { t, language } = useTranslation();
  if (!others) return null;
  const key =
    `adminReports.alsoCloses.${report.target.kind}.${pluralForm(others, language)}` as const;
  return (
    <Text className="px-xs text-caption text-muted">
      {t(key, { count: formatNumber(others, language) })}
    </Text>
  );
}

type ButtonProps = {
  title: string;
  icon?: IconName;
  danger: boolean;
  busy: boolean;
  disabled: boolean;
  onPress: () => void;
};

/** A full-width pill: red-tinted for a remove, a navy (cream in dark mode) outline for No action. */
function DecisionButton({ title, icon, danger, busy, disabled, onPress }: ButtonProps) {
  const theme = useTheme();
  const color = danger ? theme.error : theme.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled, busy }}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-control flex-row items-center justify-center gap-sm rounded-full px-lg active:opacity-70 ${danger ? '' : 'border border-primary'} ${disabled && !busy ? 'opacity-40' : 'opacity-100'}`}
      style={danger ? { backgroundColor: withAlpha(theme.error, 0.12) } : undefined}
    >
      {busy ? (
        <ActivityIndicator color={color} />
      ) : (
        <ButtonWords title={title} icon={icon} danger={danger} color={color} />
      )}
    </Pressable>
  );
}

type WordsProps = { title: string; icon?: IconName; danger: boolean; color: string };

/** The icon and title of a decision button, in place of the spinner while it is not busy. */
function ButtonWords({ title, icon, danger, color }: WordsProps) {
  return (
    <>
      {icon ? <Icon name={icon} size={20} color={color} /> : null}
      <Text className={`shrink text-button ${danger ? 'text-error' : 'text-primary'}`}>
        {title}
      </Text>
    </>
  );
}
