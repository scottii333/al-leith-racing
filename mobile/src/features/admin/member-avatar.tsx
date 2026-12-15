import { InitialsAvatar } from '@/components/ui/initials-avatar';
import { size as sizes } from '@/constants/theme';
import type { Account } from '@/lib/api/members';

/** The account's initials: accounts have no photo in the app yet (issue #199). */
export function MemberAvatar({ member, size }: { member: Account; size: number }) {
  return (
    <InitialsAvatar
      name={member.fullName}
      size={size}
      textClassName={`font-display ${size >= sizes.thumbLarge ? 'text-number' : 'text-section'}`}
    />
  );
}
