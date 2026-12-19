import { View } from 'react-native';

import { Logo } from '@/components/ui/logo';

// The canvas draws the logo about 60% of the circle: 19 in 32, 34 in 56.
const LOGO_SHARE = 0.6;

/**
 * The Al Leith crest on a cream circle with a thin edge, in place of a missing profile photo. The
 * cream keeps the logo's black parts readable in dark mode too.
 */
export function LogoAvatar({ size }: { size: number }) {
  return (
    <View
      className="items-center justify-center rounded-full border border-hairline bg-hero-logo-tile"
      style={{ width: size, height: size }}
    >
      <Logo size={Math.round(size * LOGO_SHARE)} alt="" />
    </View>
  );
}
