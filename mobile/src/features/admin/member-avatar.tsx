import { SignedInAvatar } from '@/features/profile/signed-in-avatar';
import { TrainerPhoto } from '@/features/team/trainer-photo';
import { getMember } from '@/lib/data/team';

import type { AdminMember } from './member-list';

/** A trainer's portrait, or the admin's own initials. */
export function MemberAvatar({ member, size }: { member: AdminMember; size: number }) {
  const trainer = member.key === 'me' ? undefined : getMember(member.key);
  if (trainer) return <TrainerPhoto member={trainer} size={size} corner={size / 2} />;
  return <SignedInAvatar size={size} />;
}
