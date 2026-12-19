import { Text, View } from 'react-native';

import { size, spacing } from '@/constants/theme';

type RowOutcomeProps = { label: string; closer?: string };

/**
 * What was done on a small cream pill, and under it who closed the report. It lines up with the
 * words above it, past the tile.
 */
export function RowOutcome({ label, closer }: RowOutcomeProps) {
  return (
    <View
      className="mt-sm items-start gap-sm"
      style={{ marginStart: size.touch + spacing.compact }}
    >
      <View className="h-lg justify-center rounded-full bg-tint px-compact">
        <Text className="text-label text-foreground">{label}</Text>
      </View>
      {closer ? <Text className="text-row-note text-muted">{closer}</Text> : null}
    </View>
  );
}
