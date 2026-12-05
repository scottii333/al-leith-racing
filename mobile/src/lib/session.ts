import { useSyncExternalStore } from 'react';

import type { TeamKey } from '@/lib/data/team';

/**
 * The roles that may open the members' area, the same names as the database (decision 0027).
 * The database's fourth role, "user", means no access yet, so it never signs in here.
 */
export type MemberRole = 'trainer' | 'owner' | 'system_admin';

/** Who is signed in. A trainer is linked to their place on the team, so they see only their own things. */
export type Session =
  | { role: 'trainer'; trainerKey: TeamKey }
  | {
      role: 'owner' | 'system_admin';
      fullName?: string;
      /** The account's id from the sign-in pass (`sub`), so the trainer can see who watched. */
      userId?: string;
    };

/** True when the person sees every trainer (owners, and the system admin for now). */
export function seesAllTrainers(session: Session): boolean {
  return session.role !== 'trainer';
}

/** True for the system admin, the only person who sees the admin tools (rule R14). Display only: the server checks too. */
export function isSystemAdmin(session: Session | undefined): boolean {
  return session?.role === 'system_admin';
}

/** The trainer whose things this person manages, or nothing for owners and the admin. */
export function ownTrainerKey(session: Session): TeamKey | undefined {
  return session.role === 'trainer' ? session.trainerKey : undefined;
}

/**
 * True when this person may see a thing owned by these trainers (rule R3). Links are untrusted, so
 * every members' page asks this, not only the lists.
 */
export function mayView(session: Session | undefined, trainers: readonly TeamKey[]): boolean {
  if (!session) return false;
  const own = ownTrainerKey(session);
  return own === undefined || trainers.includes(own);
}

/** True when the person posts updates, so their menu has the + button (trainers only, rule R4). */
export function postsUpdates(session: Session): boolean {
  return session.role === 'trainer';
}

/**
 * Kept on this phone while the app is open; real sign-in will change how it is filled, not the
 * screens that read it. The server still checks the role on every request, so this is only for
 * display.
 */
let current: Session | undefined;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function startSession(session: Session) {
  current = session;
  emit();
}

export function endSession() {
  current = undefined;
  emit();
}

export function getSession(): Session | undefined {
  return current;
}

/** Who is signed in, updated on screen when it changes. */
export function useSession(): Session | undefined {
  return useSyncExternalStore(subscribe, getSession);
}
