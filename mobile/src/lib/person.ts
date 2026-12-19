import { mayView, type Session, useSession } from '@/lib/session';

/**
 * Someone who likes, comments or watches: an account, known by its id, name and role, as everyone
 * who signs in is (decision 0063).
 */
export type Person = {
  id: string;
  name?: string;
  role?: Session['role'];
  /** A 1-hour link to their profile photo; nothing when they have none. */
  photoUrl?: string;
};

/** The person who is signed in, or nothing when signed out. */
export function personOf(session: Session | undefined): Person | undefined {
  return session
    ? { id: session.userId, name: session.fullName, role: session.role, photoUrl: session.photoUrl }
    : undefined;
}

/** One text that tells people apart, for lists. */
export function personKey(person: Person): string {
  return person.id;
}

/**
 * True when this person's row may open their profile for the viewer: only a trainer account has one,
 * and a trainer sees only their own (rule R3).
 */
export function opensProfile(person: Person, viewer: Session | undefined): boolean {
  return person.role === 'trainer' && mayView(viewer, [person.id]);
}

/** The signed-in person, updated on screen when someone signs in or out. */
export function useMe(): Person | undefined {
  return personOf(useSession());
}
