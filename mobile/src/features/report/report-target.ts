import { uuid } from '@/lib/api/read';
import type { Session } from '@/lib/session';

/** What a member reports: an update, a comment or an account. */
export type ReportedThing = { kind: 'update' | 'comment' | 'member'; id: string };

/** The name a report link shows in the sheet's title: no control characters, at most 80 whole characters. */
export function shownName(name: string | undefined): string | undefined {
  // eslint-disable-next-line no-control-regex
  const clean = name?.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, '').trim();
  return clean ? Array.from(clean).slice(0, 80).join('') : undefined;
}

/** Only an owner reports an update: a trainer sees just their own, and the system admin acts on reports instead (R22). */
export function mayReportUpdate(session: Session | undefined): boolean {
  return session?.role === 'owner';
}

/**
 * Owners and trainers report someone else's comment (a trainer sees only comments on their own
 * updates), never the system admin's, which our server answers "not found" (decision 0075). An
 * unknown writer role, from an older server, is treated as a member.
 */
export function mayReportComment(
  session: Session | undefined,
  authorId: string,
  authorRole?: Session['role'],
): boolean {
  if (session?.role !== 'owner' && session?.role !== 'trainer') return false;
  return session.userId !== authorId && authorRole !== 'system_admin';
}

/** Owners and trainers report an account, never their own; the system admin acts on reports instead (R22). */
export function mayReportMember(session: Session | undefined, accountId: string): boolean {
  if (session?.role !== 'owner' && session?.role !== 'trainer') return false;
  return session.userId !== accountId;
}

/**
 * The thing a link asks to report, or nothing when this person may not report it. A comment's link
 * carries no writer, so our server refuses your own (display only).
 */
export function reportedThing(
  kind: unknown,
  id: unknown,
  session: Session | undefined,
): ReportedThing | undefined {
  const target = uuid(id);
  if (!target) return undefined;
  if (kind === 'update' && mayReportUpdate(session)) return { kind, id: target };
  if (kind === 'comment' && mayReportComment(session, '')) return { kind, id: target };
  if (kind === 'member' && mayReportMember(session, target)) return { kind, id: target };
  return undefined;
}
