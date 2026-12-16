import { View } from 'react-native';

import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';

/** One card fills most of a phone's screen, so two are enough. */
const CARDS = 2;
const AVATAR = 36;

type PostCardPlaceholdersProps = {
  width: number;
  edge: number;
  /** One on an update's own page; enough to fill the screen in the feed. */
  cards?: number;
};

/** Update card shapes while the feed loads for the first time (decision 0064): who, the video, the horse. */
export function PostCardPlaceholders({ width, edge, cards = CARDS }: PostCardPlaceholdersProps) {
  const videoHeight = Math.round(width * 0.92);
  return (
    <Skeleton>
      <View className="gap-lg">
        {Array.from({ length: cards }, (_, card) => (
          <View key={card} className="gap-sm">
            <View
              className="min-h-touch flex-row items-center gap-compact"
              style={{ paddingHorizontal: edge }}
            >
              <View
                className="overflow-hidden rounded-full"
                style={{ width: AVATAR, height: AVATAR }}
              >
                <SkeletonBlock className="h-full w-full" />
              </View>
              <View className="flex-1 gap-xs">
                <SkeletonBlock className="h-md w-1/2 rounded-sm" />
                <SkeletonBlock className="h-compact w-1/3 rounded-sm" />
              </View>
            </View>
            <View style={{ width, height: videoHeight }}>
              <SkeletonBlock className="h-full w-full" />
            </View>
            <View style={{ paddingHorizontal: edge }}>
              <SkeletonBlock className="h-md w-1/3 rounded-sm" />
            </View>
          </View>
        ))}
      </View>
    </Skeleton>
  );
}
