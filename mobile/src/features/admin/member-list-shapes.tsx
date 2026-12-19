import { View } from 'react-native';

import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';
import { size, spacing } from '@/constants/theme';

/** The canvas draws three groups: System admin, Owners and Trainers. */
const GROUPS = 3;
/** One card shape is 72 high on the canvas, a little under a real row. */
const CARD_HEIGHT = size.avatar + spacing.md;

/** A small title bar with one separate card under it, as the canvas draws one group of accounts. */
function GroupShape() {
  return (
    <View>
      <View className="px-xs">
        <View style={{ width: size.thumbLarge }}>
          <SkeletonBlock className="h-compact w-full rounded-full" />
        </View>
      </View>
      <View style={{ height: CARD_HEIGHT }}>
        <SkeletonBlock className="h-full w-full rounded-card" />
      </View>
    </View>
  );
}

/** The shapes of the Members list while it loads for the first time (decision 0064). */
export function MemberListShapes() {
  return (
    <Skeleton>
      <View className="gap-xl pt-xs">
        {Array.from({ length: GROUPS }, (_, index) => (
          <GroupShape key={index} />
        ))}
      </View>
    </Skeleton>
  );
}
