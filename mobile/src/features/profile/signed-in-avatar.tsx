import { LogoAvatar } from '@/components/ui/logo-avatar';
import { useSession } from '@/lib/session';

type SignedInAvatarProps = {
  size: number;
  /** False while a removed photo waits for Save, so the logo shows at once. */
  withPhoto?: boolean;
};

/**
 * Whoever is signed in: their photo, or the Al Leith logo when they have none (or it fails to
 * load). An empty circle is never shown.
 */
export function SignedInAvatar({ size, withPhoto = true }: SignedInAvatarProps) {
  const session = useSession();
  return <LogoAvatar size={size} photoUrl={withPhoto ? session?.photoUrl : undefined} />;
}
