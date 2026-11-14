import { InitialsAvatar } from '@/components/ui/initials-avatar';
import { size as sizes } from '@/constants/theme';
import { TrainerPhoto } from '@/features/team/trainer-photo';
import { getMember } from '@/lib/data/team';
import { useSession } from '@/lib/session';

import { useSignedInName } from './use-signed-in-name';

/**
 * The round photo of whoever is signed in: a trainer's portrait, or the initials on navy for an
 * owner or the admin (they have no photo in the app yet), never an empty circle.
 */
export function SignedInAvatar({ size }: { size: number }) {
  const session = useSession();
  const name = useSignedInName();
  const member = session?.role === 'trainer' ? getMember(session.trainerKey) : undefined;
  if (member) return <TrainerPhoto member={member} size={size} corner={size / 2} />;
  return (
    <InitialsAvatar
      name={name}
      size={size}
      textClassName={`font-display ${size >= sizes.thumbLarge ? 'text-number' : 'text-section'}`}
    />
  );
}
