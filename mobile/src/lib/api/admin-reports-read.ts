import { ACCOUNT_ROLES, type AccountRole, type AccountStatus } from '@/lib/api/members';
import { record, text, uuid } from '@/lib/api/read';
import { REPORT_REASONS, type ReportReason } from '@/lib/api/reports';

/** What the system admin decides when closing a report (decision 0075). */
export const REPORT_ACTIONS = ['remove_content', 'remove_access', 'no_action'] as const;
export type ReportAction = (typeof REPORT_ACTIONS)[number];

/** Someone named in a report: who reported, who closed, a trainer or a comment's writer. */
export type ReportPerson = { id: string; fullName: string };

/** What a report is about, as our server describes it to the system admin. */
export type ReportTarget =
  | { kind: 'update'; id: string; trainer: ReportPerson; horse: string; hidden: boolean }
  | {
      kind: 'comment';
      id: string;
      updateId: string;
      author: ReportPerson;
      body: string;
      hidden: boolean;
    }
  | { kind: 'member'; id: string; fullName: string; role?: AccountRole; status?: AccountStatus };

/** One report in the admin's list. `closed` is there only once the report is closed. */
export type AdminReport = {
  id: string;
  reason: ReportReason;
  details?: string;
  createdAt: string;
  reporter: ReportPerson;
  target: ReportTarget;
  closed?: { action: ReportAction; by: ReportPerson; at: string };
};

/** One page of the list, and where the next one starts, if there is one. */
export type ReportsPage = { items: AdminReport[]; next?: string };

const STATUSES: readonly AccountStatus[] = ['invited', 'active', 'removed'];

// The same shape as our server's cursor, so a made-up one is never sent back.
const CURSOR = /^(open|closed)_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const oneOf = <T extends string>(known: readonly T[], value: unknown): T | undefined =>
  known.find((item) => item === value);

const moment = (value: unknown) => {
  const written = text(value);
  return written && !Number.isNaN(Date.parse(written)) ? written : undefined;
};

function readPerson(value: unknown): ReportPerson | undefined {
  const row = record(value);
  const id = uuid(row?.id);
  const fullName = text(row?.fullName);
  return id && fullName ? { id, fullName } : undefined;
}

function readUpdateTarget(row: Record<string, unknown>): ReportTarget | undefined {
  const id = uuid(row.id);
  const trainer = readPerson(row.trainer);
  const horse = text(record(row.horse)?.name);
  if (!id || !trainer || !horse) return undefined;
  return { kind: 'update', id, trainer, horse, hidden: row.hidden === true };
}

function readCommentTarget(row: Record<string, unknown>): ReportTarget | undefined {
  const id = uuid(row.id);
  const updateId = uuid(row.updateId);
  const author = readPerson(row.author);
  const body = text(row.body);
  if (!id || !updateId || !author || !body) return undefined;
  return { kind: 'comment', id, updateId, author, body, hidden: row.hidden === true };
}

function readMemberTarget(row: Record<string, unknown>): ReportTarget | undefined {
  const person = readPerson(row);
  if (!person) return undefined;
  // An unknown role or status still shows the report: the name is what the admin needs.
  const role = oneOf(ACCOUNT_ROLES, row.role);
  const status = oneOf(STATUSES, row.status);
  return { kind: 'member', ...person, role, status };
}

/** What the report is about, read by its kind; nothing when the shape is wrong. */
export function readTarget(kind: unknown, value: unknown): ReportTarget | undefined {
  const row = record(value);
  if (!row) return undefined;
  if (kind === 'update') return readUpdateTarget(row);
  if (kind === 'comment') return readCommentTarget(row);
  return kind === 'member' ? readMemberTarget(row) : undefined;
}

/** The closing of a closed report, or "wrong" when its shape is wrong. */
function readClosed(value: unknown): AdminReport['closed'] | 'wrong' {
  const row = record(value);
  const action = oneOf(REPORT_ACTIONS, row?.action);
  const by = readPerson(row?.by);
  const at = moment(row?.at);
  return action && by && at ? { action, by, at } : 'wrong';
}

/** The parts every report has, or nothing when one is missing or of the wrong shape. */
function readOpenPart(row: Record<string, unknown>): AdminReport | undefined {
  const id = uuid(row.id);
  const reason = oneOf(REPORT_REASONS, row.reason);
  const createdAt = moment(row.createdAt);
  const reporter = readPerson(row.reporter);
  const target = readTarget(row.kind, row.target);
  if (!id || !reason || !createdAt || !reporter || !target) return undefined;
  const details = text(row.details);
  return details
    ? { id, reason, details, createdAt, reporter, target }
    : { id, reason, createdAt, reporter, target };
}

/** One report of the answer, or nothing when its shape is wrong, so one bad row never blanks the list. */
export function readAdminReport(value: unknown): AdminReport | undefined {
  const row = record(value) ?? {};
  const report = readOpenPart(row);
  if (!report || row.state === 'open') return report;
  if (row.state !== 'closed') return undefined;
  const closed = readClosed(row.closed);
  return closed === 'wrong' ? undefined : { ...report, closed };
}

/** A page of the answer, or nothing when the answer is not a page. */
export function readReportsPage(data: unknown): ReportsPage | undefined {
  const page = record(data);
  if (!Array.isArray(page?.items)) return undefined;
  const items = page.items.map(readAdminReport).filter((item) => item !== undefined);
  const next = text(page.next);
  return next && CURSOR.test(next) ? { items, next } : { items };
}

/**
 * The pages joined, each report once. A report that changed between two pages can come twice; the
 * later page is the newer answer, so its copy is kept, in the place it was first seen.
 */
export function dedupeReports(reports: readonly AdminReport[]): AdminReport[] {
  const byId = new Map<string, AdminReport>();
  for (const report of reports) byId.set(report.id, report);
  return [...byId.values()];
}
