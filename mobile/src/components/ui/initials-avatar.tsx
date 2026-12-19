import { Text, type TextStyle, View, type ViewStyle } from 'react-native';

import { AvatarPhoto } from '@/components/ui/avatar-photo';
import { Icon } from '@/components/ui/icon';
import { useTheme } from '@/hooks/use-theme';
import { useWorkingPhoto } from '@/hooks/use-working-photo';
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
  /** The person's photo link; without one (or when it fails to load) the letters show. */
  photoUrl?: string;
};

/**
 * A person's initials (or a person sign for names without capitals) on navy or cream, in place of a missing photo.
 * The two colours come from the theme in code, because the colour classes left the letters invisible in dark mode on Android.
 */
export function InitialsAvatar(props: InitialsAvatarProps) {
  const { name, size, textClassName, textStyle } = props;
  const height = props.height ?? size;
  const corner = props.corner ?? (typeof size === 'number' ? size / 2 : 0);
  const theme = useTheme();
  const photo = useWorkingPhoto(props.photoUrl);
  const letters = initials(name);
  // Arabic names have no capital letters, so they show a person sign instead of an empty circle.
  const iconSize = typeof size === 'number' ? Math.round(size * 0.5) : 32;
  if (photo.url) {
    return (
      <View className={props.className} style={[{ width: size, height }, props.style]}>
        <AvatarPhoto
          url={photo.url}
          width={size}
          height={height}
          corner={corner}
          onError={photo.onError}
        />
      </View>
    );
  }
  return (
    // The name is always written next to the avatar, so the letters are not read aloud twice.
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={`items-center justify-center ${props.className ?? ''}`}
      style={[
        { width: size, height, borderRadius: corner, backgroundColor: theme.primary },
        props.style,
      ]}
    >
      {letters ? (
        <Text className={textClassName} style={[{ color: theme['on-primary'] }, textStyle]}>
          {letters}
        </Text>
      ) : (
        <Icon name="user" size={iconSize} color={theme['on-primary']} />
      )}
    </View>
  );
}
