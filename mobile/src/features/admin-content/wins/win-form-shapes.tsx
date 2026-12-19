import { View } from 'react-native';

import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';

/** The canvas draws five boxes, each with a short label bar over it. */
const BOXES = 5;

/** The shapes of the win editor while it loads for the first time (decision 0064). */
export function WinFormShapes() {
  return (
    <Skeleton>
      <View className="gap-lg">
        {Array.from({ length: BOXES }, (_, index) => (
          <View key={index} className="gap-xs">
            <SkeletonBlock className="w-24 h-compact rounded-full" />
            <View className="h-control">
              <SkeletonBlock className="h-full w-full rounded-lg" />
            </View>
          </View>
        ))}
      </View>
    </Skeleton>
  );
}
