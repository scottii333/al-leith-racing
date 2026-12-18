import { View } from 'react-native';

import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';
import { size } from '@/constants/theme';

/** How many line shapes stand in for the list: about one phone screen of entries. */
const ROWS = 5;

/** One entry's shape: the tile, two lines of words, and the time. */
function EntryShape() {
  return (
    <View className="min-h-touch flex-row items-start gap-compact px-md py-compact">
      <View style={{ width: size.touch, height: size.touch }}>
        <SkeletonBlock className="h-full w-full rounded-md" />
      </View>
      <View className="flex-1 gap-xs pt-xs">
        <SkeletonBlock className="h-md w-3/4 rounded-sm" />
        <SkeletonBlock className="h-compact w-1/2 rounded-sm" />
      </View>
      <SkeletonBlock className="h-compact w-xl rounded-sm" />
    </View>
  );
}

/** Entry shapes under a day's title while the admin record loads for the first time (decision 0064). */
export function RecordPlaceholders() {
  return (
    <Skeleton>
      <View className="gap-sm">
        <View className="px-xs pt-sm">
          <SkeletonBlock className="h-compact w-1/4 rounded-sm" />
        </View>
        <View className="overflow-hidden rounded-card border border-hairline bg-surface">
          {Array.from({ length: ROWS }, (_, index) => (
            <EntryShape key={index} />
          ))}
        </View>
      </View>
    </Skeleton>
  );
}
