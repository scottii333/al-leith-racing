import { Pressable, Text } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { useTheme } from '@/hooks/use-theme';

type AddPillProps = {
  title: string;
  onPress: () => void;
  testID?: string;
  /** Fills the row, 48 high with the words in the middle, as the canvas draws Add win. */
  wide?: boolean;
};

/**
 * A small outlined pill with a plus and words ("+ Add race"), at the top of a trainer's page. Words
 * instead of a plus alone, so it is clear what it adds (approved 2026-11-14).
 */
export function AddPill({ title, onPress, testID, wide = false }: AddPillProps) {
  const theme = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      className={`flex-row items-center gap-xs rounded-full border border-primary bg-surface px-md active:opacity-70 ${wide ? 'min-h-control justify-center' : 'min-h-touch'}`}
    >
      <Icon name="plus" size={wide ? 16 : 14} color={theme.primary} />
      <Text className="text-label font-semibold text-primary">{title}</Text>
    </Pressable>
  );
}
