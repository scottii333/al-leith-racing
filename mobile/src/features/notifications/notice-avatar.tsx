import { View } from 'react-native';

import { InitialsAvatar } from '@/components/ui/initials-avatar';
import { Logo } from '@/components/ui/logo';
import { size } from '@/constants/theme';

const AVATAR = size.avatar;

/** The club's logo, for news from Al Leith Racing itself. */
export function ClubAvatar() {
  return (
    <View
      className="items-center justify-center rounded-full bg-hero-logo-tile"
      style={{ width: AVATAR, height: AVATAR }}
    >
      <Logo size={AVATAR * 0.7} alt="" />
    </View>
  );
}

/** The person who did it, by initials (accounts have no photo yet, issue #199), or the club's logo. */
export function ActorAvatar({ name }: { name?: string }) {
  if (!name) return <ClubAvatar />;
  return <InitialsAvatar name={name} size={AVATAR} textClassName="text-label font-semibold" />;
}
