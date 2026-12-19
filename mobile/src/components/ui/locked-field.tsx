import { Text, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { useTheme } from '@/hooks/use-theme';

type LockedFieldProps = {
  label: string;
  /** What the box holds, such as the horse's name. */
  value: string;
  /** The word a screen reader adds to the label, "locked": it says "Name (locked)". */
  lockedWord: string;
  testID?: string;
};

/**
 * A box that shows a value nobody can change here, such as a horse's name once it is added. It is
 * greyer than a typing box, its words are muted and a small lock sits at the end.
 */
export function LockedField({ label, value, lockedWord, testID }: LockedFieldProps) {
  const theme = useTheme();
  return (
    <View className="gap-xs">
      <Text className="text-label text-foreground">{label}</Text>
      <View
        accessible
        accessibilityLabel={`${label} (${lockedWord})`}
        accessibilityValue={{ text: value }}
        testID={testID}
        className="min-h-control flex-row items-center justify-between gap-sm rounded-lg border border-locked-edge bg-locked px-md"
        style={{ borderCurve: 'continuous' }}
      >
        <Text numberOfLines={1} className="flex-1 text-body text-muted">
          {value}
        </Text>
        <Icon name="lock" size={18} color={theme.muted} />
      </View>
    </View>
  );
}
