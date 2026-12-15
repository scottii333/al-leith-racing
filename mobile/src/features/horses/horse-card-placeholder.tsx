import { View } from 'react-native';

import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';

import { useHorseCardLayout } from './horses-list';

/** Enough rows to fill a phone's screen under the header. */
const ROWS = 3;

/** Horse card shapes while a trainer's horses load for the first time (decision 0064). */
export function HorseCardPlaceholders() {
  const { columns, cardHeight } = useHorseCardLayout();
  return (
    <Skeleton>
      <View className="gap-compact">
        {Array.from({ length: ROWS }, (_, row) => (
          <View key={row} className="flex-row gap-compact">
            {Array.from({ length: columns }, (__, column) => (
              <View
                key={column}
                className="flex-1 overflow-hidden rounded-hero"
                style={{ height: cardHeight }}
              >
                <SkeletonBlock className="h-full w-full" />
              </View>
            ))}
          </View>
        ))}
      </View>
    </Skeleton>
  );
}
