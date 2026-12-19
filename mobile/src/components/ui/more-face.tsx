import { View } from 'react-native';

import { GlassPillFace } from '@/components/ui/glass-pill';
import { Icon } from '@/components/ui/icon';
import { size } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type MoreFaceProps = {
  plain?: boolean;
  onPhoto?: boolean;
  /** With `onPhoto`: a white circle with a dark icon, never glass (see GlassPill). */
  chip?: boolean;
  /** False inside the iPhone's native menu, whose own press look replaces the glass's. */
  interactive?: boolean;
};

/**
 * The look of a "…" button: the glass pill, or a small round tint button on a row of a page
 * (decision 0074). The tap area stays 44 wide even when the circle is smaller.
 */
export function MoreFace({ plain = false, onPhoto, chip, interactive }: MoreFaceProps) {
  const theme = useTheme();
  if (!plain)
    return <GlassPillFace icon="more" onPhoto={onPhoto} chip={chip} interactive={interactive} />;
  return (
    <View className="min-h-touch min-w-touch items-center justify-center">
      <View
        className="items-center justify-center rounded-full bg-tint"
        style={{ width: size.moreCircle, height: size.moreCircle }}
      >
        <Icon name="more" size={20} color={theme.foreground} />
      </View>
    </View>
  );
}
