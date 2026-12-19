import { InitialsAvatar } from '@/components/ui/initials-avatar';
import { size as sizes } from '@/constants/theme';
import type { Account } from '@/lib/api/members';

/** The account's photo, or its initials when it has none or the photo fails to load. */
export function MemberAvatar({ member, size }: { member: Account; size: number }) {
  return (
    <InitialsAvatar
      name={member.fullName}
      photoUrl={member.photoUrl}
      size={size}
      textClassName={`font-display ${size >= sizes.thumbLarge ? 'text-number' : 'text-section'}`}
    />
  );
}
