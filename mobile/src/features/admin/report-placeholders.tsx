import { View } from 'react-native';

import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';

/** How many cards stand in for the list, and how tall each is (the board's 110 points). */
const CARDS = 3;
const CARD_HEIGHT = 110;

/** Report card shapes while the Reports list loads for the first time (decision 0064). */
export function ReportPlaceholders() {
  return (
    <Skeleton>
      <View className="gap-inset pt-xl">
        {Array.from({ length: CARDS }, (_, index) => (
          <View key={index} style={{ height: CARD_HEIGHT }}>
            <SkeletonBlock className="h-full w-full rounded-card" />
          </View>
        ))}
      </View>
    </Skeleton>
  );
}
