import { InitialsAvatar } from '@/components/ui/initials-avatar';
import { size as sizes } from '@/constants/theme';

import { useSignedInName } from './use-signed-in-name';

/**
 * Whoever is signed in, as their initials on navy: accounts have no photo in the app yet (issue
 * #199), and an empty circle is never shown.
 */
export function SignedInAvatar({ size }: { size: number }) {
  const name = useSignedInName();
  return (
    <InitialsAvatar
      name={name}
      size={size}
      textClassName={`font-display ${size >= sizes.thumbLarge ? 'text-number' : 'text-section'}`}
    />
  );
}
