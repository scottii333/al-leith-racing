import { LogoAvatar } from '@/components/ui/logo-avatar';
import { size } from '@/constants/theme';

/** The club's logo, for news from Al Leith Racing itself. */
export function ClubAvatar() {
  return <LogoAvatar size={size.avatar} />;
}

/** The person who did it: their photo, or the logo when they have none or the news is from the club. */
export function ActorAvatar({ photoUrl }: { photoUrl?: string }) {
  return <LogoAvatar size={size.avatar} photoUrl={photoUrl} />;
}
