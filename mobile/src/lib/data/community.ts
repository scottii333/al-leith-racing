import { getMember, getTeam, type TeamMember } from '@/lib/data/team';

/** Every user of the app is in the Community: trainers and the club's members. */
export type CommunityRole = 'trainer' | 'member';

export type CommunityPerson = { member: TeamMember; role: CommunityRole };

/** Everyone in the Community. Until our server lists the members, the sample users are the trainers. */
export function getCommunity(): CommunityPerson[] {
  return getTeam().map((member) => ({ member, role: 'trainer' }));
}

/** One person by key, or nothing. The key comes from a link (untrusted). */
export function getPerson(key: string | string[] | undefined): CommunityPerson | undefined {
  if (typeof key !== 'string') return undefined;
  const member = getMember(key);
  return member ? { member, role: 'trainer' } : undefined;
}
