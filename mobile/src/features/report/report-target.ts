import { uuid } from '@/lib/api/read';
import type { Session } from '@/lib/session';

/** What a member reports: an update, a comment or an account. */
export type ReportedThing = { kind: 'update' | 'comment' | 'member'; id: string };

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
