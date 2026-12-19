import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { size } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** The round cream drawing of a horse at the start of a row: public horses have no photo (decision 0092). */
export function HorseBadge() {
  const theme = useTheme();
  return (
    <View
      className="items-center justify-center rounded-full border border-hairline bg-tint"
      style={{ width: size.avatar, height: size.avatar }}
    >
      <Icon name="horse" size={22} color={theme.primary} />
    </View>
  );
}
