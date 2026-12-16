import { View, useWindowDimensions } from 'react-native';

import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';
import { size } from '@/constants/theme';

/** About the height of one notification row, to fill the visible screen with placeholders. */
const ROW_HEIGHT = 64;

/** One row's shape: the round picture, then two lines of words. */
function NoticeShape() {
  return (
    <View className="min-h-touch flex-row items-center gap-compact py-compact">
      <View style={{ width: size.avatar, height: size.avatar }}>
        <SkeletonBlock className="h-full w-full rounded-full" />
      </View>
      <View className="flex-1 gap-xs">
        <SkeletonBlock className="h-compact w-3/4 rounded-sm" />
        <SkeletonBlock className="h-compact w-1/2 rounded-sm" />
      </View>
    </View>
  );
}

/** Notification shapes filling the screen while the list loads for the first time (decision 0064). */
export function NoticePlaceholders() {
  const { height } = useWindowDimensions();
  const rows = Math.ceil(height / ROW_HEIGHT);
  return (
    <Skeleton>
      <View className="pt-md">
        {Array.from({ length: rows }, (_, index) => (
          <NoticeShape key={index} />
        ))}
      </View>
    </Skeleton>
  );
}
