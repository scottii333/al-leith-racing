import { SAVE_PROBLEM_WORDS } from '@/components/ui/save-problem-text';
import type { MessageKey } from '@/i18n';
import type { AdminReport, ReportAction, ReportTarget } from '@/lib/api/admin-reports-read';
import type { CloseResult } from '@/lib/api/admin-reports';
import { uuid } from '@/lib/api/read';
import type { SaveProblem } from '@/lib/api/save-problem';

type Say = (key: MessageKey, values?: Record<string, string>) => string;

type ReportSection = 'open' | 'closed';

/** One line of the Reports list: a group's title, or a report with its place in its group's card. */
export type ReportListItem =
  | { type: 'section'; section: ReportSection; first: boolean }
  | { type: 'report'; report: AdminReport; first: boolean; last: boolean };

/** The list as the screen draws it: Open, then Closed, in our server's order; an empty group is left out. */
export function reportListItems(reports: readonly AdminReport[]): ReportListItem[] {
  const groups: [ReportSection, AdminReport[]][] = [
    ['open', reports.filter((report) => !report.closed)],
    ['closed', reports.filter((report) => report.closed)],
  ];
  return groups
    .filter(([, inGroup]) => inGroup.length > 0)
    .flatMap(([section, inGroup], index) => [
      { type: 'section' as const, section, first: index === 0 },
      ...inGroup.map((report, at) => ({
        type: 'report' as const,
        report,
        first: at === 0,
        last: at === inGroup.length - 1,
      })),
    ]);
}

/** The first line of a comment, with "…" when more follows, so a row stays one line of words. */
export function firstLine(body: string): string {
  const lines = body.trim().split(/\r?\n/);
  const first = lines[0]?.trim() ?? '';
  return lines.length > 1 ? `${first}…` : first;
}

/** The small line above a row's headline: whose update or comment, or the account's role. */
export function reportOverline(target: ReportTarget, say: Say): string {
  if (target.kind === 'update')
    return say('reportSheet.updateBy', { name: target.trainer.fullName });
  if (target.kind === 'comment')
    return say('reportSheet.commentBy', { name: target.author.fullName });
  if (!target.role) return say('adminReports.kinds.member');
  return say('adminReports.accountRole', { role: say(`members.roles.${target.role}`) });
}

/** A row's headline: the horse of an update or "No horse", a comment's first line in quotes, or the account's name. */
export function reportHeadline(target: ReportTarget, say: Say): string {
  if (target.kind === 'update') return target.horse ?? say('newPost.noHorse');
  if (target.kind === 'comment') return say('adminReports.quote', { text: firstLine(target.body) });
  return target.fullName;
}

/** The person whose access Remove access takes away: the update's trainer, the comment's writer, or the account. */
export function accessPerson(target: ReportTarget): { id: string; fullName: string } {
  if (target.kind === 'update') return target.trainer;
  if (target.kind === 'comment') return target.author;
  return { id: target.id, fullName: target.fullName };
}

/** The admin's choices for a report: an account has no content to remove (our server refuses it with 400). */
export function allowedActions(target: ReportTarget): readonly ReportAction[] {
  return target.kind === 'member'
    ? ['remove_access', 'no_action']
    : ['remove_content', 'remove_access', 'no_action'];
}

/** The toast after a close, which is also what a closed report says was done. */
export function doneKey(target: ReportTarget, action: ReportAction): MessageKey {
  if (action === 'no_action') return 'adminReports.done.reportClosed';
  if (action === 'remove_access') return 'adminReports.done.accessRemoved';
  return target.kind === 'comment'
    ? 'adminReports.done.commentRemoved'
    : 'adminReports.done.updateRemoved';
}

/** The label on a closed report: what was done, or "No action". */
export function outcomeKey(target: ReportTarget, action: ReportAction): MessageKey {
  return action === 'no_action' ? 'adminReports.noAction' : doneKey(target, action);
}

/**
 * How many other open reports are about the same thing, so they close with this one. Nothing when
 * that cannot be known: open reports come first, so they are all here once the list is complete or
 * a closed one has arrived.
 */
export function othersAboutSame(
  report: AdminReport,
  reports: readonly AdminReport[],
  complete: boolean,
): number | undefined {
  if (!complete && !reports.some((other) => other.closed)) return undefined;
  const { kind, id } = report.target;
  return reports.filter(
    (other) =>
      other.id !== report.id &&
      !other.closed &&
      other.target.kind === kind &&
      other.target.id === id,
  ).length;
}

/** What the page does after a close: go back to the list (with a toast when it worked), or say why not. */
export type CloseOutcome =
  | { back: true; toast: boolean }
  | { back: false; gone: true }
  | { back: false; problem: SaveProblem };

export function closeOutcome(result: CloseResult): CloseOutcome {
  if (result === 'closed') return { back: true, toast: true };
  // Already closed, for example with another report about the same thing: the list shows how.
  if (result === 'already-closed') return { back: true, toast: false };
  if (result === 'gone') return { back: false, gone: true };
  return { back: false, problem: result };
}

/** The words an alert says when a close did not go through. */
export function closeProblemKey(outcome: Exclude<CloseOutcome, { back: true }>): MessageKey {
  return 'gone' in outcome ? 'reportSheet.notFound' : SAVE_PROBLEM_WORDS[outcome.problem];
}

/** Where one report stands: shown, still loading, not loaded, or not in the admin's list. */
export type ReportView =
  { show: 'page'; report: AdminReport } | { show: 'shimmer' | 'problem' | 'quiet' | 'not-found' };

/**
 * The report from the admin's saved list, as our server has no page for one report. It is "not
 * found" once every page is loaded without it, or when the link's id cannot be a report's.
 */
export function reportView(
  id: unknown,
  list: { reports: readonly AdminReport[] | undefined; complete: boolean },
  state: 'ready' | 'shimmer' | 'problem' | 'quiet',
): ReportView {
  const reportId = uuid(id);
  if (!reportId) return { show: 'not-found' };
  const report = list.reports?.find((one) => one.id === reportId);
  if (report) return { show: 'page', report };
  if (state !== 'ready') return { show: state };
  return list.complete ? { show: 'not-found' } : { show: 'shimmer' };
}
