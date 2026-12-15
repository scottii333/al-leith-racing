import { ActivityIndicator, Pressable, Text } from 'react-native';

import { usePressOnce } from '@/hooks/use-press-once';
import { useTheme } from '@/hooks/use-theme';

type ButtonProps = {
  title: string;
  /** May return a promise: the button then shows a spinner and ignores taps until it ends. */
  onPress?: () => unknown;
  /** `primary` is the one main action on a screen; `secondary` is an outline only. */
  variant?: 'primary' | 'secondary';
  /** Shows a spinner and ignores taps. Screen readers still hear the title. */
  loading?: boolean;
  disabled?: boolean;
  testID?: string;
};

const LOOK = {
  primary: { box: 'bg-primary', text: 'text-on-primary', spinner: 'on-primary' },
  secondary: { box: 'bg-transparent', text: 'text-primary', spinner: 'primary' },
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
      className={`min-h-control items-center justify-center rounded-full border border-primary px-lg active:opacity-70 ${look.box} ${disabled ? 'opacity-40' : 'opacity-100'}`}
    >
      {spinning ? (
        <ActivityIndicator color={theme[look.spinner]} />
      ) : (
        <Text className={`text-button ${look.text}`}>{title}</Text>
      )}
    </Pressable>
  );
}
