import { View, type ViewStyle } from 'react-native';

import { AvatarPhoto } from '@/components/ui/avatar-photo';
import { Logo } from '@/components/ui/logo';
import { useWorkingPhoto } from '@/hooks/use-working-photo';
import { type AvatarSize, avatarBox } from '@/lib/avatar-box';

type LogoAvatarProps = AvatarSize & {
  /** How round the corners are. A circle by default (a card that fills its width needs it). */
  corner?: number;
  /** The thin edge around the circle. Off for the Seen by faces, which draw their own ring. */
  edge?: boolean;
  /** The person's photo link; without one (or when it fails to load) the logo shows. */
  photoUrl?: string;
  className?: string;
  style?: ViewStyle;
};

/**
 * A person's photo, or the Al Leith crest on cream when there is none (owner's rule: never initials).
 * The name is always written beside it, so the avatar is not read aloud.
 */
export function LogoAvatar(props: LogoAvatarProps) {
  const { size, edge = true, photoUrl, className, style } = props;
  const photo = useWorkingPhoto(photoUrl);
  const { height, corner: radius, logo } = avatarBox(props);
  const box = [{ width: size, height, borderRadius: radius }, style];
  const classes = `overflow-hidden ${edge ? 'border border-hairline' : ''} ${className ?? ''}`;
  if (photo.url) {
    return (
      <View className={classes} style={box}>
        <AvatarPhoto
          url={photo.url}
          width={size}
          height={height}
          corner={radius}
          onError={photo.onError}
        />
      </View>
    );
  }
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={`items-center justify-center bg-hero-logo-tile ${classes}`}
      style={box}
    >
      <Logo size={logo} alt="" />
    </View>
  );
}
