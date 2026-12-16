import { Text, View } from 'react-native';

import { spacing } from '@/constants/theme';

// As tall as one line of caption figures with a little room, so one figure makes a round dot.
const BADGE = spacing.md + spacing.xs;

/**
 * The red number on the bell and on the Updates tab (option A, issues #263 and #296). It sits on the
 * top end corner of its parent; the parent's name carries the number for screen readers.
 */
export function CountBadge({ figures }: { figures: string }) {
  return (
    <View
      accessible={false}
      pointerEvents="none"
      className="absolute items-center justify-center rounded-full bg-badge px-xs"
      style={{ top: -spacing.xs, end: -spacing.xs, minWidth: BADGE, height: BADGE }}
    >
      <Text className="text-caption font-semibold text-on-badge" numberOfLines={1}>
        {figures}
      </Text>
    </View>
  );
}
