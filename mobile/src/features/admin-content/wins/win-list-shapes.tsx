import { View } from 'react-native';

import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';

/** The canvas draws a tall card and a short one, each under a small title bar. */
const CARDS = [240, 80] as const;

/** The shapes of the Wins list while it loads for the first time (decision 0064). */
export function WinListShapes() {
  return (
    <Skeleton>
      <View className="gap-lg pt-xl">
        {CARDS.map((height) => (
          <View key={height} className="gap-xs">
            <View className="px-xs">
              <SkeletonBlock className="w-24 h-compact rounded-full" />
            </View>
            <View style={{ height }}>
              <SkeletonBlock className="h-full w-full rounded-card" />
            </View>
          </View>
        ))}
      </View>
    </Skeleton>
  );
}
