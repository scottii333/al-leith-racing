import { postsUpdates, seesAllTrainers, type Session } from '@/lib/session';

export type MemberTab = 'home' | 'races' | 'new-update' | 'trainers' | 'horses' | 'account';

/**
 * The bottom menu, in order, for this person (decision 0045). Trainers get the + in the middle;
 * owners and the admin get Trainers there instead.
 */
export function memberTabs(session: Session): MemberTab[] {
  return [
    'home',
    'races',
    ...(postsUpdates(session) ? (['new-update'] as const) : []),
    ...(seesAllTrainers(session) ? (['trainers'] as const) : []),
    'horses',
    'account',
  ];
}

/**
 * True on the members' first page (Updates, nothing opened on top). Back there would leave the
 * members' area for the public Home or Welcome under it, so it closes the app instead.
 */
export function isMembersStart(segments: readonly string[]): boolean {
  return segments.join('/') === 'members/(home)/home';
}
