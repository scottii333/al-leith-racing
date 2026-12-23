import { useState } from 'react';
import { Alert } from 'react-native';

import { ErrorText } from '@/components/ui/error-text';
import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { TextField } from '@/components/ui/text-field';
import { LockNote, SheetFrame } from '@/features/admin/sheet-frame';
import { SettingsGroup, SettingsRow } from '@/features/settings/settings-rows';
import { useBack } from '@/hooks/use-back';
import { usePageOpen } from '@/hooks/use-close-page';
import { type MessageKey, useTranslation } from '@/i18n';
import {
  isReportReady,
  REPORT_DETAILS_MAX,
  REPORT_REASONS,
  reportDetailsNeeded,
  type ReportReason,
  useReport,
} from '@/lib/api/reports';
import { useSession } from '@/lib/session';
import { showToast } from '@/lib/toast';

import { reportOutcome } from './report-outcome';
import { type ReportedThing, reportedThing, shownName } from './report-target';

type ReportSheetProps = { kind: unknown; id: unknown; name?: string };

/**
 * Report an update or an account to the system admin: a reason, and an explanation that is needed
 * only for "Something else". Nobody is told the outcome (decision 0075).
 */
export function ReportSheet({ kind, id, name }: ReportSheetProps) {
  const { t } = useTranslation();
  const thing = reportedThing(kind, id, useSession());
  if (!thing) {
    return (
      <ScreenPlaceholder
        title={t('reportSheet.title')}
        message={t('reportSheet.refused')}
        back={{ label: t('admin.cancel'), fallback: '/members/home', sheet: true }}
      />
    );
  }
  return <ReportForm thing={thing} name={shownName(name)} />;
}

/** The sheet's title: "Report update", or "Report" and the account's name when the link carried it. */
function titleKey(thing: ReportedThing): MessageKey {
  if (thing.kind === 'member') return 'reportSheet.member';
  return thing.kind === 'update' ? 'reportSheet.update' : 'reportSheet.comment';
}

function ReportForm({ thing, name }: { thing: ReportedThing; name?: string }) {
  const { t } = useTranslation();
  const back = useBack('/members/home');
  const stillOpen = usePageOpen();
  const send = useReport();
  const [reason, setReason] = useState<ReportReason>();
  const [details, setDetails] = useState('');
  const [problem, setProblem] = useState<MessageKey>();
  const draft = { ...thing, reason, details };

  const submit = async () => {
    if (!isReportReady(draft)) {
      setProblem(reason ? 'reportSheet.detailsMissing' : 'reportSheet.chooseReason');
      return;
    }
    const outcome = reportOutcome(await send.mutateAsync(draft));
    if ('problem' in outcome) return setProblem(outcome.problem);
    // Back during the sending already closed the sheet; closing again would take the page under it.
    if (stillOpen()) back();
    // A comment is reported from the comments sheet, which covers a toast, so it says so in an alert.
    if (thing.kind === 'comment')
      Alert.alert(t(outcome.toast), undefined, [{ text: t('reportSheet.ok') }]);
    else showToast(t(outcome.toast));
  };
  const choose = (next: ReportReason) => {
    setReason(next);
    setProblem(undefined);
  };

  return (
    <SheetFrame
      title={t(titleKey(thing), { name: name ?? t('adminReports.kinds.member') })}
      cancel={t('admin.cancel')}
      onCancel={back}
      action={t('reportSheet.send')}
      onAction={submit}
    >
      <ErrorText text={problem ? t(problem) : undefined} />
      <SettingsGroup title={t('reportSheet.reason')}>
        {REPORT_REASONS.map((choice) => (
          <SettingsRow
            key={choice}
            label={t(`reportSheet.reasons.${choice}`)}
            kind="action"
            choice
            selected={choice === reason}
            onPress={() => choose(choice)}
          />
        ))}
      </SettingsGroup>
      <TextField
        label={`${t('reportSheet.explain')}${reportDetailsNeeded(reason) ? '' : ` ${t('reportSheet.optional')}`}`}
        placeholder={t('reportSheet.placeholder')}
        value={details}
        onChangeText={(text) => {
          setDetails(text);
          setProblem(undefined);
        }}
        maxLength={REPORT_DETAILS_MAX}
        multiline
        testID="report-details"
      />
      <LockNote text={t('reportSheet.note')} />
    </SheetFrame>
  );
}
