import { SymbolView } from 'expo-symbols';
import { Pressable, Text } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

type AddPillProps = { title: string; onPress: () => void; testID?: string };

/**
 * A small outlined pill with a plus and words ("+ Add race"), at the top of a trainer's page. Words
 * instead of a plus alone, so it is clear what it adds (approved 2026-11-14).
 */
export function AddPill({ title, onPress, testID }: AddPillProps) {
  const theme = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      className="min-h-touch flex-row items-center gap-xs rounded-full border border-primary bg-surface px-md active:opacity-70"
    >
      <SymbolView
        name={{ ios: 'plus', android: 'add' }}
        size={14}
        weight="semibold"
        tintColor={theme.primary}
      />
      <Text className="text-label font-semibold text-primary">{title}</Text>
    </Pressable>
  );
}
