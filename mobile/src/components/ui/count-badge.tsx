import { Text, View } from 'react-native';

import { spacing } from '@/constants/theme';

// As tall as one line of caption figures with a little room, so one figure makes a round dot.
const BADGE = spacing.md + spacing.xs;

/**
 * The red number on the bell, the Updates tab (issues #263 and #296) and in a row. It sits on its
 * parent's top end corner, or `inline` in a row, where it grows with larger text.
 */
export function CountBadge({ figures, inline = false }: { figures: string; inline?: boolean }) {
  return (
    <View
      accessible={false}
      pointerEvents="none"
      className={`items-center justify-center rounded-full bg-badge px-xs ${inline ? '' : 'absolute'}`}
      style={
        inline
          ? { minWidth: BADGE, minHeight: BADGE }
          : { top: -spacing.xs, end: -spacing.xs, minWidth: BADGE, height: BADGE }
      }
    >
      <Text className="text-caption font-semibold text-on-badge" numberOfLines={1}>
        {figures}
      </Text>
    </View>
  );
}
