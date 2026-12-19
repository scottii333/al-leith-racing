import { useMutation } from '@tanstack/react-query';

import type { ApiAnswer, ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { saveProblemFor, type SaveProblem } from '@/lib/api/save-problem';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/** What a member can report: an update, a comment or an account (decision 0075). */
export type ReportKind = 'update' | 'comment' | 'member';

/** Spam or advertising, rude or abusive, false or misleading, something else; in the sheet's order. */
export const REPORT_REASONS = ['spam', 'abuse', 'false', 'other'] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

/** The most an explanation may hold, counted like our server counts it (JavaScript length, after trimming). */
export const REPORT_DETAILS_MAX = 500;

/** A report as the sheet holds it while the member fills it in. */
export type ReportDraft = {
  kind: ReportKind;
  /** The update's, the comment's or the account's id. */
  id: string;
  reason?: ReportReason;
  details?: string;
};

/** A draft with its reason chosen. */
export type ReadyReport = ReportDraft & { reason: ReportReason };

/** What `POST /reports` takes. */
export type ReportBody = { kind: ReportKind; id: string; reason: ReportReason; details?: string };

/** True when the explanation must be filled in: only "Something else", which says nothing alone. */
export const reportDetailsNeeded = (reason: ReportReason | undefined) => reason === 'other';

/** True when Send may be on: a reason is chosen, and the explanation fits and is there when needed. */
export function isReportReady(draft: ReportDraft): draft is ReadyReport {
  const details = draft.details?.trim() ?? '';
  if (!draft.reason || details.length > REPORT_DETAILS_MAX) return false;
  return !reportDetailsNeeded(draft.reason) || details !== '';
}

/** The body to send; an empty explanation is left out, since our server refuses an empty or null one. */
export function reportBody(report: ReadyReport): ReportBody {
  const details = report.details?.trim();
  const body: ReportBody = { kind: report.kind, id: report.id, reason: report.reason };
  return details ? { ...body, details } : body;
}

/**
 * How a report ended. Already reported is shown like sent (see `reportOutcome`), and not found means
 * the thing was removed meanwhile; refused covers a report our server does not allow.
 */
export type ReportResult = 'sent' | 'already-reported' | 'not-found' | SaveProblem;

/** Sends a report to the system admin. Our server checks again who may report what (rule R22). */
export async function sendReport(report: ReadyReport, call: Call = callApi): Promise<ReportResult> {
  // A draft that is not ready would only be refused, so nothing is sent.
  if (!isReportReady(report)) return 'refused';
  const answer = await call('/reports', { post: reportBody(report) });
  if (answer.ok) return 'sent';
  if (answer.problem === 'conflict') return 'already-reported';
  if (answer.problem === 'not-found') return 'not-found';
  return saveProblemFor(answer.problem);
}

/**
 * Send a report; `isPending` keeps Send off so a double tap sends once. Nothing the reporter sees
 * changes, so no list is asked again.
 */
export function useReport() {
  return useMutation({ mutationFn: (report: ReadyReport) => sendReport(report) });
}
