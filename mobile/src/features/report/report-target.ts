import { uuid } from '@/lib/api/read';
import type { Session } from '@/lib/session';

/** What the app reports for now: an update or an account. Comments stay on the phone until they reach our server. */
export type ReportedThing = { kind: 'update' | 'member'; id: string };

/** Only an owner reports an update: a trainer sees just their own, and the system admin acts on reports instead (R22). */
export function mayReportUpdate(session: Session | undefined): boolean {
  return session?.role === 'owner';
}

/** Owners and trainers report an account, never their own; the system admin acts on reports instead (R22). */
export function mayReportMember(session: Session | undefined, accountId: string): boolean {
  if (session?.role !== 'owner' && session?.role !== 'trainer') return false;
  return session.userId !== accountId;
}

/**
 * The thing a link asks to report, or nothing when the kind or id is not one, or when this person may
 * not report it. Display only: our server checks again who may report what.
 */
export function reportedThing(
  kind: unknown,
  id: unknown,
  session: Session | undefined,
): ReportedThing | undefined {
  const target = uuid(id);
  if (!target) return undefined;
  if (kind === 'update' && mayReportUpdate(session)) return { kind, id: target };
  if (kind === 'member' && mayReportMember(session, target)) return { kind, id: target };
  return undefined;
}
