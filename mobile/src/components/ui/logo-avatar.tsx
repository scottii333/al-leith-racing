import { View } from 'react-native';

import { AvatarPhoto } from '@/components/ui/avatar-photo';
import { Logo } from '@/components/ui/logo';
import { useWorkingPhoto } from '@/hooks/use-working-photo';

// The canvas draws the logo about 60% of the circle: 19 in 32, 34 in 56.
const LOGO_SHARE = 0.6;

type LogoAvatarProps = {
  size: number;
  /** The person's photo link; without one (or when it fails to load) the logo shows. */
  photoUrl?: string;
};

/**
 * A person's photo as a circle; with no photo, the Al Leith crest on a cream circle with a thin
 * edge. The cream keeps the logo's black parts readable in dark mode too.
 */
export function LogoAvatar({ size, photoUrl }: LogoAvatarProps) {
  const photo = useWorkingPhoto(photoUrl);
  if (photo.url) {
    return (
      <View
        className="overflow-hidden rounded-full border border-hairline"
        style={{ width: size, height: size }}
      >
        <AvatarPhoto
          url={photo.url}
          width={size}
          height={size}
          corner={size / 2}
          onError={photo.onError}
        />
      </View>
    );
  }
  return (
    <View
      className="items-center justify-center rounded-full border border-hairline bg-hero-logo-tile"
      style={{ width: size, height: size }}
    >
      <Logo size={Math.round(size * LOGO_SHARE)} alt="" />
    </View>
  );
}
