import { View, useWindowDimensions } from 'react-native';

import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';

/** About the height of one race card with its gap, to fill the visible screen with placeholders. */
const ROW_HEIGHT = 104;

/** One race card's shape: the date tile, then the trainer, horse, race and extras lines. */
function RaceCardShape() {
  return (
    <View className="flex-row items-center gap-compact rounded-card border border-hairline bg-surface p-compact">
      <SkeletonBlock className="h-xxl w-xxl rounded-lg" />
      <View className="flex-1 gap-xs">
        <SkeletonBlock className="h-compact w-1/3 rounded-sm" />
        <SkeletonBlock className="h-md w-1/2 rounded-sm" />
        <SkeletonBlock className="h-compact w-3/4 rounded-sm" />
        <SkeletonBlock className="h-compact w-2/5 rounded-sm" />
      </View>
    </View>
  );
}

/** Race card shapes filling the screen while the races load for the first time (decision 0064). */
export function RaceCardPlaceholders() {
  const { height } = useWindowDimensions();
  const rows = Math.ceil(height / ROW_HEIGHT);
  return (
    <Skeleton>
      <View className="gap-sm">
        {Array.from({ length: rows }, (_, index) => (
          <RaceCardShape key={index} />
        ))}
      </View>
    </Skeleton>
  );
}
