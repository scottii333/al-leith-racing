import { View } from 'react-native';

import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';

/** One win row's shape: the race, then the place and the facts. */
function WinRowShape() {
  return (
    <View className="gap-xs rounded-card border border-hairline bg-surface p-md">
      <SkeletonBlock className="h-md w-2/3 rounded-sm" />
      <SkeletonBlock className="h-compact w-1/2 rounded-sm" />
      <SkeletonBlock className="h-compact w-2/5 rounded-sm" />
    </View>
  );
}

/** A few row shapes while the Record loads for the first time (decision 0064). */
export function WinRowPlaceholders() {
  return (
    <Skeleton>
      <View className="gap-sm">
        {[0, 1, 2].map((index) => (
          <WinRowShape key={index} />
        ))}
      </View>
    </Skeleton>
  );
}
