import { Pressable, Text } from 'react-native';

type PillButtonProps = {
  title: string;
  onPress: () => void;
  /** `danger` is the red edge of Remove. */
  tone?: 'primary' | 'danger';
  disabled?: boolean;
};

const LOOK = {
  primary: { box: 'border-primary', text: 'text-primary' },
  danger: { box: 'border-error', text: 'text-error' },
} as const;

/** A small words-only pill with a coloured edge, the twin of the Add pill: Reorder, Change, Remove, Try again. */
export function PillButton({
  title,
  onPress,
  tone = 'primary',
  disabled = false,
}: PillButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-touch justify-center rounded-full border bg-surface px-md active:opacity-70 ${LOOK[tone].box} ${disabled ? 'opacity-40' : ''}`}
    >
      <Text className={`text-label font-semibold ${LOOK[tone].text}`}>{title}</Text>
    </Pressable>
  );
}
