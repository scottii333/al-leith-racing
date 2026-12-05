import { getMember, getTeam, type TeamKey } from '@/lib/data/team';
import { matchesQuery } from '@/lib/search-match';

/**
 * One account in the admin's Members list. Until our server lists the accounts, the list is the
 * signed-in admin and the trainers on the team; owners appear once the server sends them.
 */
export type AdminMember = { key: 'me'; kind: 'system_admin' } | { key: TeamKey; kind: 'trainer' };

export type MemberFilter = 'all' | 'trainer' | 'owner';
export const MEMBER_FILTERS: readonly MemberFilter[] = ['all', 'trainer', 'owner'];

/** The order of the list's sections. */
export const MEMBER_SECTIONS = ['system_admin', 'owner', 'trainer'] as const;
export type MemberSection = (typeof MEMBER_SECTIONS)[number];

type NameOf = (member: AdminMember) => string;

export function getAdminMembers(): AdminMember[] {
  return [
    { key: 'me', kind: 'system_admin' },
    ...getTeam().map((member) => ({ key: member.key, kind: 'trainer' as const })),
  ];
}

/** One account by the key in a link, or nothing. The key comes from a link, so it is untrusted. */
export function findAdminMember(key: unknown): AdminMember | undefined {
  if (key === 'me') return { key: 'me', kind: 'system_admin' };
  const member = typeof key === 'string' ? getMember(key) : undefined;
  return member ? { key: member.key, kind: 'trainer' } : undefined;
}

/** The accounts that match the filter and the words typed, A to Z by name. */
export function filterMembers(
  members: readonly AdminMember[],
  filter: MemberFilter,
  query: string,
  nameOf: NameOf,
): AdminMember[] {
  return members
    .filter((member) => filter === 'all' || member.kind === filter)
    .filter((member) => matchesQuery([nameOf(member)], query))
    .sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
}

/** The accounts split into the list's sections; a section with nobody in it is left out. */
export function sectionMembers(members: readonly AdminMember[]) {
  return MEMBER_SECTIONS.map((section) => ({
    section,
    members: members.filter((member) => member.kind === section),
  })).filter(({ members: inSection }) => inSection.length > 0);
}

/** The admin cannot remove themselves or change their own role, so they never lock themselves out. */
export function isSelf(member: AdminMember): boolean {
  return member.key === 'me';
}
