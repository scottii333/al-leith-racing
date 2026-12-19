import { View } from 'react-native';

import { InitialsAvatar } from '@/components/ui/initials-avatar';
import { Logo } from '@/components/ui/logo';
import { size } from '@/constants/theme';

const AVATAR = size.avatar;
// The canvas draws the logo 34 inside the 56 circle.
const LOGO = 34;

/** The club's logo, for news from Al Leith Racing itself. */
export function ClubAvatar() {
  return (
    <View
      className="items-center justify-center rounded-full border border-hairline bg-hero-logo-tile"
      style={{ width: AVATAR, height: AVATAR }}
    >
      <Logo size={LOGO} alt="" />
    </View>
  );
}

/** The person who did it, by initials (accounts have no photo yet, issue #199), or the club's logo. */
export function ActorAvatar({ name }: { name?: string }) {
  if (!name) return <ClubAvatar />;
  return <InitialsAvatar name={name} size={AVATAR} textClassName="text-label font-semibold" />;
}
