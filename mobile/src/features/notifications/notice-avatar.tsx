import { LogoAvatar } from '@/components/ui/logo-avatar';
import { size } from '@/constants/theme';

/** The club's logo, for news from Al Leith Racing itself. */
export function ClubAvatar() {
  return <LogoAvatar size={size.avatar} />;
}

/** The person who did it, or the club. Accounts have no photo yet (issue #199), so both show the logo. */
export function ActorAvatar() {
  return <ClubAvatar />;
}
