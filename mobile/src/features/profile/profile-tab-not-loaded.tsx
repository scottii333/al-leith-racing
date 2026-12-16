import { View } from 'react-native';

import { LoadProblem } from '@/components/ui/load-problem';
import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';
import { spacing } from '@/constants/theme';
import { useSafePadding } from '@/hooks/use-safe-padding';
import type { Loadable } from '@/lib/api/load-state';

type TabNotLoadedProps = {
  load: Loadable;
  /** What could not load, such as "Could not load horses". */
  title: string;
};

/** A profile tab before its things load: two tile shapes, or the problem with Try again (decision 0064). */
export function TabNotLoaded({ load, title }: TabNotLoadedProps) {
  const { paddingLeft, paddingRight } = useSafePadding({ side: spacing.md });
  if (load.state === 'problem') {
    return (
      <View style={{ paddingLeft, paddingRight }}>
        <LoadProblem title={title} onRetry={load.retry} />
      </View>
    );
  }
  if (load.state !== 'shimmer') return null;
  return (
    <Skeleton>
      <View className="flex-row gap-compact" style={{ paddingLeft, paddingRight }}>
        <SkeletonBlock className="aspect-square flex-1 rounded-card" />
        <SkeletonBlock className="aspect-square flex-1 rounded-card" />
      </View>
    </Skeleton>
  );
}
