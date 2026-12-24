export const MEMBER_ROLES = ['trainer', 'owner', 'system_admin'] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];

// The signed-in person, loaded from our database on every request, so a role change counts at once.
export type Member = {
  id: string;
  fullName: string;
  role: MemberRole;
  // An account made for the stores' reviewers (decision 0125).
  isReview: boolean;
};

// Loaded in the same query as the member, so checking the community rules (decision 0076) costs no extra query.
export type SignedInMember = Member & {
  rulesVersion: number | null;
  // From the pass, not the database: when the password was last typed, in seconds since 1970.
  authTime?: number | undefined;
};

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: SignedInMember;
  }
}

// R3: owners and the system admin see every trainer's things; a trainer sees only their own account's.
export function ownTrainerOnly(member: Member): string | undefined {
  return member.role === 'trainer' ? member.id : undefined;
}

export function isMemberRole(role: string): role is MemberRole {
  return (MEMBER_ROLES as readonly string[]).includes(role);
}
