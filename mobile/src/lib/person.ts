import type { TeamKey } from '@/lib/data/team';
import { type Session, useSession } from '@/lib/session';

/**
 * Someone who likes, comments or watches: a trainer on the team, or a member (an owner or the
 * admin) known by their account id and name from the sign-in pass.
 */
export type Person =
  { kind: 'trainer'; key: TeamKey } | { kind: 'member'; id: string; name?: string };

/** The person who is signed in, or nothing (signed out, or an old pass without an account id). */
export function personOf(session: Session | undefined): Person | undefined {
  if (!session) return undefined;
  if (session.role === 'trainer') return { kind: 'trainer', key: session.trainerKey };
  return session.userId
    ? { kind: 'member', id: session.userId, name: session.fullName }
    : undefined;
}

/** One text that tells people apart, for lists and for "is this me?". */
export function personKey(person: Person): string {
  return person.kind === 'trainer' ? `trainer:${person.key}` : `member:${person.id}`;
}

export function samePerson(a: Person | undefined, b: Person | undefined): boolean {
  return a !== undefined && b !== undefined && personKey(a) === personKey(b);
}

/** The signed-in person, updated on screen when someone signs in or out. */
export function useMe(): Person | undefined {
  return personOf(useSession());
}
