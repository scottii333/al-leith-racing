import { ActivityIndicator, Pressable, Text } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

type ButtonProps = {
  title: string;
  onPress?: () => void;
  /** `primary` is the one main action on a screen; `secondary` is an outline only. */
  variant?: 'primary' | 'secondary';
  /** Shows a spinner and ignores taps. Screen readers still hear the title. */
  loading?: boolean;
  disabled?: boolean;
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
}: ButtonProps) {
  const theme = useTheme();
  const isPrimary = variant === 'primary';
  const blocked = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: blocked, busy: loading }}
      disabled={blocked}
      onPress={onPress}
      className={`min-h-control items-center justify-center rounded-full border border-primary px-lg active:opacity-70 ${
        isPrimary ? 'bg-primary' : 'bg-transparent'
      } ${disabled ? 'opacity-40' : 'opacity-100'}`}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary ? theme['on-primary'] : theme.primary} />
      ) : (
        <Text className={`text-button ${isPrimary ? 'text-on-primary' : 'text-primary'}`}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}
