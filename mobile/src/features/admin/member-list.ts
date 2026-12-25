import type { MessageKey } from '@/i18n';
import { ACCOUNT_ROLES, type Account } from '@/lib/api/members';
import type { Session } from '@/lib/session';
import { matchesQuery } from '@/lib/search-match';

export type MemberFilter = 'all' | 'trainer' | 'owner';
export const MEMBER_FILTERS: readonly MemberFilter[] = ['all', 'trainer', 'owner'];

/** The order of the list's sections: System admin, Owners, Trainers. */
const MEMBER_SECTIONS = ACCOUNT_ROLES;

/** The accounts that match the filter and the words typed (name or email), A to Z by name. */
export function filterMembers(
  members: readonly Account[],
  filter: MemberFilter,
  query: string,
): Account[] {
  return members
    .filter((member) => filter === 'all' || member.role === filter)
    .filter((member) => matchesQuery([member.fullName, member.email ?? ''], query))
    .sort((a, b) => a.fullName.localeCompare(b.fullName));
}

/** The accounts split into the list's sections; a section with nobody in it is left out. */
export function sectionMembers(members: readonly Account[]) {
  return MEMBER_SECTIONS.map((section) => ({
    section,
    members: members.filter((member) => member.role === section),
  })).filter(({ members: inSection }) => inSection.length > 0);
}

/** The word beside an account that is not simply active: invited and not signed in yet, or removed. */
export function statusWords({ status }: Account): MessageKey | undefined {
  if (status === 'active') return undefined;
  return status === 'invited' ? 'admin.invited' : 'admin.removed';
}

/** True for the signed-in admin's own account, matched by the account id from our server. */
export function isSelf(member: Account, session: Session | undefined): boolean {
  return session !== undefined && member.id === session.userId;
}

/**
 * True when the admin may correct the name, change the role or remove the access. Never their own
 * account, another admin or a removed account: our server refuses those (ProfilePolicy and `changeable`).
 */
export function mayChange(member: Account, session: Session | undefined): boolean {
  return !isSelf(member, session) && member.role !== 'system_admin' && member.status !== 'removed';
}

/** True while an invited member has not signed in yet: only then is there a temporary password to replace. */
export function mayInviteAgain(member: Account, session: Session | undefined): boolean {
  return mayChange(member, session) && member.status === 'invited';
}

/**
 * True when the admin may delete the account for good. An account whose access was removed counts too:
 * that person may ask for it as well (decision 0117).
 */
export function mayDelete(member: Account, session: Session | undefined): boolean {
  return !isSelf(member, session) && member.role !== 'system_admin';
}

/** What a member's page shows for a link's id. */
export type MemberView =
  { show: 'page'; member: Account } | { show: 'not-found' | 'shimmer' | 'problem' | 'quiet' };

type MemberAsk = {
  /** The account, null when our server has none with the link's id, or nothing while it loads. */
  member: Account | null | undefined;
  slow: boolean;
  failed: boolean;
};

/** Picks what the page shows; the shimmer keeps its minimum time (decision 0064). */
export function memberView({ member, slow, failed }: MemberAsk): MemberView {
  if (member === null) return { show: 'not-found' };
  if (slow) return { show: 'shimmer' };
  if (member !== undefined) return { show: 'page', member };
  return { show: failed ? 'problem' : 'quiet' };
}
