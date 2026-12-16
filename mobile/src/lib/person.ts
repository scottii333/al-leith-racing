import { type Session, useSession } from '@/lib/session';

/**
 * Someone who likes, comments or watches: an account, known by its id and name, as everyone who
 * signs in is (decision 0063).
 */
export type Person = { id: string; name?: string };

/** The person who is signed in, or nothing when signed out. */
export function personOf(session: Session | undefined): Person | undefined {
  return session ? { id: session.userId, name: session.fullName } : undefined;
}

/** One text that tells people apart, for lists and for "is this me?". */
export function personKey(person: Person): string {
  return person.id;
}

export function samePerson(a: Person | undefined, b: Person | undefined): boolean {
  return a !== undefined && b !== undefined && personKey(a) === personKey(b);
}

/** The signed-in person, updated on screen when someone signs in or out. */
export function useMe(): Person | undefined {
  return personOf(useSession());
}
