import type { Session } from '@/lib/session';

/**
 * True when the empty Horses tab of a profile offers Add horse: only a trainer, on their own page.
 * Owners and the admin never add horses, and nobody adds to another trainer's profile (rule R3).
 */
export function mayAddHorseHere(own: boolean, session: Pick<Session, 'role'> | undefined): boolean {
  return own && session?.role === 'trainer';
}
