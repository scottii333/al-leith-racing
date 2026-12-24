import {
  type ReportAction,
  type ReportPerson,
  readPerson,
  REPORT_ACTIONS,
} from '@/lib/api/admin-reports-read';
import { ACCOUNT_ROLES, type AccountRole } from '@/lib/api/members';
import { moment, oneOf, record, text, wholeNumber } from '@/lib/api/read';

/** What our server writes in the admin record (backend `audit_log`). */
const RECORD_ACTIONS = [
  'invite',
  'rename',
  'change_role',
  'remove',
  'hide',
  'restore',
  'close_report',
  'create',
  'update',
  'reorder',
  'delete_account',
] as const;
type RecordAction = (typeof RECORD_ACTIONS)[number];

/** What an entry can be about. A newer kind reads as "other" and still shows a plain line. */
const RECORD_TABLES = [
  'profiles',
  'updates',
  'update_comments',
  'race_entries',
  'wins',
  'race_days',
  'reports',
  'trainers',
  'horses',
  'stable_facts',
] as const;
type RecordTable = (typeof RECORD_TABLES)[number];

/** The account an entry is about, as it is today (never copied into the record, decision 0066). */
type RecordAccount = ReportPerson & { email: string };

/** What a closed report was about: an update, a comment or an account. */
export const REPORTED_KINDS = ['update', 'comment', 'member'] as const;
export type ReportedKind = (typeof REPORTED_KINDS)[number];

/** The few facts of an entry that are not about a person. */
type RecordDetails = {
  role?: AccountRole;
  action?: ReportAction;
  kind?: ReportedKind;
  venue?: string;
  /** The invite made a review account (decision 0125). */
  account?: 'review';
  /** True when an invite was sent again, so its line can say so. */
  again?: true;
};

/** One line of the admin record. */
export type RecordEntry = {
  /** Our server's counting number: newer entries have bigger ones. */
  id: number;
  action: RecordAction | 'other';
  table: RecordTable | 'other';
  createdAt: string;
  actor: ReportPerson;
  /** Nothing when the entry is about something else, or the account is deleted. */
  account?: RecordAccount;
  /** True when the system admin deleted someone's account, so the line can say who did it. */
  byAdmin?: true;
  details: RecordDetails;
};

/** One page of the record, and where the next one starts, if there is one. */
export type RecordPage = { items: RecordEntry[]; next?: string; count?: number };

// A whole number from one, the same shape as our server's cursor, so a made-up one is never sent back.
const CURSOR = /^[1-9][0-9]{0,14}$/;

function readAccount(value: unknown): RecordAccount | undefined {
  const person = readPerson(value);
  const email = text(record(value)?.email);
  return person && email ? { ...person, email } : undefined;
}

/** What only an invite's line says: made for a review account, or sent again. Our server marks each with one word. */
const readInvite = (row?: Record<string, unknown>): Pick<RecordDetails, 'account' | 'again'> => ({
  ...(row?.account === 'review' && { account: 'review' }),
  ...(row?.kind === 'again' && { again: true }),
});

function readDetails(value: unknown): RecordDetails {
  const row = record(value);
  const role = oneOf(ACCOUNT_ROLES, row?.role);
  const action = oneOf(REPORT_ACTIONS, row?.action);
  const kind = oneOf(REPORTED_KINDS, row?.kind);
  const venue = text(row?.venue);
  return {
    ...(role && { role }),
    ...(action && { action }),
    ...(kind && { kind }),
    ...(venue && { venue }),
    ...readInvite(row),
  };
}

/** The three parts every entry has, or nothing when one is missing or of the wrong shape. */
function readHead(row: Record<string, unknown>) {
  const id = wholeNumber(row.id);
  const createdAt = moment(row.createdAt);
  const actor = readPerson(row.actor);
  return id !== undefined && id >= 1 && createdAt && actor ? { id, createdAt, actor } : undefined;
}

/** Our server names the emptied record as the actor when a member deleted their own account. */
function deletedByAdmin(row: Record<string, unknown>, actor: ReportPerson): boolean {
  return row.action === 'delete_account' && !!text(row.targetId) && row.targetId !== actor.id;
}

/** One entry of the answer, or nothing when its shape is wrong, so one bad row never blanks the list. */
export function readRecordEntry(value: unknown): RecordEntry | undefined {
  const row = record(value);
  const head = row && readHead(row);
  if (!row || !head) return undefined;
  const account = readAccount(row.target);
  return {
    ...head,
    action: oneOf(RECORD_ACTIONS, row.action) ?? 'other',
    table: oneOf(RECORD_TABLES, row.targetTable) ?? 'other',
    ...(account && { account }),
    ...(deletedByAdmin(row, head.actor) && { byAdmin: true as const }),
    details: readDetails(row.details),
  };
}

/** A page of the answer, or nothing when the answer is not a page. */
export function readRecordPage(data: unknown): RecordPage | undefined {
  const page = record(data);
  if (!Array.isArray(page?.items)) return undefined;
  const items = page.items.map(readRecordEntry).filter((item) => item !== undefined);
  const next = text(page.next);
  const count = wholeNumber(page.count);
  return {
    items,
    ...(next && CURSOR.test(next) && { next }),
    ...(count !== undefined && count >= 0 && { count }),
  };
}
