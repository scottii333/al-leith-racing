import type { TeamKey } from '@/lib/data/team';
import { type Session, useSession } from '@/lib/session';

/**
 * Someone who likes, comments or watches: a trainer on the Team page (the sample updates), or a
 * member known by their account id and name, as everyone who signs in is.
 */
export type Person =
  { kind: 'trainer'; key: TeamKey } | { kind: 'member'; id: string; name?: string };

/** The person who is signed in, or nothing when signed out. */
export function personOf(session: Session | undefined): Person | undefined {
  return session ? { kind: 'member', id: session.userId, name: session.fullName } : undefined;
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
