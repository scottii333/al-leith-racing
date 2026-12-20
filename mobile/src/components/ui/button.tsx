import { ActivityIndicator, Pressable, Text } from 'react-native';

import { usePressOnce } from '@/hooks/use-press-once';
import { useTheme } from '@/hooks/use-theme';

type ButtonProps = {
  title: string;
  /** May return a promise: the button then shows a spinner and ignores taps until it ends. */
  onPress?: () => unknown;
  /**
   * `primary` is the one main action on a screen; `secondary` is an outline only; `danger` is red, for
   * a final deletion; `onPhoto` is light on a dark photo.
   */
  variant?: 'primary' | 'secondary' | 'danger' | 'onPhoto';
  /** Shows a spinner and ignores taps. Screen readers still hear the title. */
  loading?: boolean;
  disabled?: boolean;
  testID?: string;
};

const LOOK = {
  primary: { box: 'border-primary bg-primary', text: 'text-on-primary', spinner: 'on-primary' },
  secondary: { box: 'border-primary bg-transparent', text: 'text-primary', spinner: 'primary' },
  danger: { box: 'border-error bg-error', text: 'text-on-primary', spinner: 'on-primary' },
  // The same light button in both themes, because the photo's fade under it is dark in both.
  onPhoto: {
    box: 'border-hero-button bg-hero-button',
    text: 'text-hero-button-text',
    spinner: 'hero-button-text',
  },
} as const;

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  testID,
}: ButtonProps) {
  const theme = useTheme();
  const look = LOOK[variant];
  const { busy, press } = usePressOnce(onPress);
  const spinning = loading || busy;
  const blocked = disabled || spinning;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: blocked, busy: spinning }}
      disabled={blocked}
      onPress={press}
      className={`min-h-control items-center justify-center rounded-full border px-lg active:opacity-70 ${look.box} ${disabled ? 'opacity-40' : 'opacity-100'}`}
    >
      {spinning ? (
        <ActivityIndicator color={theme[look.spinner]} />
      ) : (
        <Text className={`text-button ${look.text}`}>{title}</Text>
      )}
    </Pressable>
  );
}
