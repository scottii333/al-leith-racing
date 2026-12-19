import { View } from 'react-native';

import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';
import { size } from '@/constants/theme';

/** How many card shapes stand in for the list, as the canvas draws them. */
const CARDS = 4;

/** Four separate card shapes with no day title, while the admin record loads for the first time (decision 0064). */
export function RecordPlaceholders() {
  return (
    <Skeleton>
      <View className="gap-inset pt-md">
        {Array.from({ length: CARDS }, (_, index) => (
          <View key={index} style={{ height: size.recordShape }}>
            <SkeletonBlock className="h-full w-full rounded-card" />
          </View>
        ))}
      </View>
    </Skeleton>
  );
}
