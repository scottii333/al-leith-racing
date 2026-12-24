import { useSyncExternalStore } from 'react';

/**
 * Who is signed in, with the database's role names (decision 0027); its fourth role, "user", has no
 * access yet and never signs in. Every role is an account of its own, apart from the public Team page
 * (decision 0063), so a trainer sees only the things that carry their account id.
 */
export type Session = {
  role: 'trainer' | 'owner' | 'system_admin';
  /** Our profile id, from `GET /me`: who this is, and whose things a trainer sees. */
  userId: string;
  fullName?: string;
  /** The person's profile photo as a 1-hour link from `GET /me`; nothing when they have none. */
  photoUrl?: string;
  /** True until the person agrees to the current community rules (`GET /me`, decision 0076). */
  rulesToAccept?: boolean;
};

/** True while the Community rules screen stands in front of the members' area (rule R23). */
export function mustAgreeToRules(session: Session): boolean {
  return session.rulesToAccept === true;
}

/** True when the person sees every trainer (owners, and the system admin for now). */
export function seesAllTrainers(session: Session): boolean {
  return session.role !== 'trainer';
}

/** True for the system admin, the only person who sees the admin tools (rule R14). Display only: the server checks too. */
export function isSystemAdmin(session: Session | undefined): boolean {
  return session?.role === 'system_admin';
}

/** The trainer whose things this person manages (their own account), or nothing for owners and the admin. */
export function ownTrainerId(session: Session): string | undefined {
  return session.role === 'trainer' ? session.userId : undefined;
}

/**
 * True when this person may see a thing owned by these trainers (rule R3). Links are untrusted, so
 * every members' page asks this, not only the lists.
 */
export function mayView(session: Session | undefined, trainers: readonly string[]): boolean {
  if (!session) return false;
  const own = ownTrainerId(session);
  return own === undefined || trainers.includes(own);
}

/** True when this is the trainer's own thing, which only they may change or remove. Display only: the server checks too. */
export function ownsAsTrainer(session: Session | undefined, trainerId: string): boolean {
  return session !== undefined && ownTrainerId(session) === trainerId;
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
const cleaners = new Set<() => void>();

/** A store of members' things registers here, so the next person on this phone never sees them. */
export function clearOnSignOut(clean: () => void) {
  cleaners.add(clean);
}

function emit() {
  listeners.forEach((listener) => listener());
}

/** Tells a listener outside the screens about every sign-in, sign-out and change of the person. */
export function onSessionChange(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Who the session belongs to: the same person after a refreshed pass, someone else otherwise. */
function personOf(session: Session): string {
  return `${session.role}:${session.userId}`;
}

export function startSession(session: Session) {
  // A different account signing in without a sign-out first must not see the last person's things.
  const someoneElse = current !== undefined && personOf(current) !== personOf(session);
  current = session;
  if (someoneElse) cleaners.forEach((clean) => clean());
  emit();
}

/** Changes a few facts of the person signed in, such as their photo, without treating it as a new sign-in. */
export function updateSession(change: Partial<Pick<Session, 'photoUrl'>>) {
  if (!current) return;
  current = { ...current, ...change };
  emit();
}

export function endSession() {
  const wasSignedIn = current !== undefined;
  current = undefined;
  if (wasSignedIn) cleaners.forEach((clean) => clean());
  emit();
}

export function getSession(): Session | undefined {
  return current;
}

/** Who is signed in, updated on screen when it changes. */
export function useSession(): Session | undefined {
  return useSyncExternalStore(onSessionChange, getSession);
}
