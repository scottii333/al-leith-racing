import { InitialsAvatar } from '@/components/ui/initials-avatar';
import { size as sizes } from '@/constants/theme';
import { useSession } from '@/lib/session';

import { useSignedInName } from './use-signed-in-name';

type SignedInAvatarProps = {
  size: number;
  /** False while a removed photo waits for Save, so the letters show at once. */
  withPhoto?: boolean;
};

/**
 * Whoever is signed in: their photo, or their initials on navy when they have none (or it fails to
 * load). An empty circle is never shown.
 */
export function SignedInAvatar({ size, withPhoto = true }: SignedInAvatarProps) {
  const name = useSignedInName();
  const session = useSession();
  return (
    <InitialsAvatar
      name={name}
      size={size}
      photoUrl={withPhoto ? session?.photoUrl : undefined}
      textClassName={`font-display ${size >= sizes.thumbLarge ? 'text-number' : 'text-section'}`}
    />
  );
}
