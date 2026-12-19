import type { MessageKey } from '@/i18n';
import type { ReportResult } from '@/lib/api/reports';

/** What the sheet does after a send: close with a toast, or stay and say why it was not sent. */
export type ReportOutcome = { toast: MessageKey } | { problem: MessageKey };

/**
 * Already reported is shown exactly like sent, so nobody learns whether the admin still has an open
 * report. A thing removed meanwhile, a refusal and a busy or lost connection each say so, and the
 * sheet stays for another try.
 */
export function reportOutcome(result: ReportResult): ReportOutcome {
  switch (result) {
    case 'sent':
    case 'already-reported':
      return { toast: 'reportSheet.sent' };
    case 'not-found':
      return { problem: 'reportSheet.notFound' };
    case 'refused':
      return { problem: 'reportSheet.refused' };
    case 'signed-out':
      return { problem: 'saveProblem.signedOut' };
    default:
      return { problem: 'reportSheet.cantSend' };
  }
}
