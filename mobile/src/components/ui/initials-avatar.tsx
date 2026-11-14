import { Text, type TextStyle, View, type ViewStyle } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { initials } from '@/lib/initials';

type InitialsAvatarProps = {
  /** The full name; only its first letters are shown. */
  name: string;
  /** The width; "100%" fills a card. */
  size: number | '100%';
  /** Taller than wide for portrait cards. Square by default. */
  height?: number;
  /** How round the corners are. A circle by default (a card that fills its width needs it). */
  corner?: number;
  /** The letters' size and weight as style classes, for example "text-caption font-semibold". */
  textClassName: string;
  textStyle?: TextStyle;
  className?: string;
  style?: ViewStyle;
};

/**
 * A person's initials on navy (light mode) or cream (dark mode), in place of a missing photo.
 * The two colours come from the theme in code, because the colour classes left the letters invisible in dark mode on Android.
 */
export function InitialsAvatar(props: InitialsAvatarProps) {
  const { name, size, textClassName, textStyle } = props;
  const height = props.height ?? size;
  const corner = props.corner ?? (typeof size === 'number' ? size / 2 : 0);
  const theme = useTheme();
  return (
    <View
      className={`items-center justify-center ${props.className ?? ''}`}
      style={[
        { width: size, height, borderRadius: corner, backgroundColor: theme.primary },
        props.style,
      ]}
    >
      <Text className={textClassName} style={[{ color: theme['on-primary'] }, textStyle]}>
        {initials(name)}
      </Text>
    </View>
  );
}
