import { View } from 'react-native';

import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';
import { size } from '@/constants/theme';

/** How many row shapes stand in for the list: about one phone screen of accounts. */
const ROWS = 6;

/** One account row's shape: the round initials, then the name and role lines. */
function MemberRowShape() {
  return (
    <View className="min-h-touch flex-row items-center gap-compact px-md py-compact">
      <View style={{ width: size.avatar, height: size.avatar }}>
        <SkeletonBlock className="h-full w-full rounded-full" />
      </View>
      <View className="flex-1 gap-xs">
        <SkeletonBlock className="h-md w-1/2 rounded-sm" />
        <SkeletonBlock className="h-compact w-1/3 rounded-sm" />
      </View>
    </View>
  );
}

/** Account row shapes while the Members list loads for the first time (decision 0064). */
export function MemberPlaceholders() {
  return (
    <Skeleton>
      <View className="overflow-hidden rounded-card border border-hairline bg-surface">
        {Array.from({ length: ROWS }, (_, index) => (
          <MemberRowShape key={index} />
        ))}
      </View>
    </Skeleton>
  );
}
