import { View } from 'react-native';

import { LoadProblem } from '@/components/ui/load-problem';
import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';
import { spacing } from '@/constants/theme';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTranslation } from '@/i18n';
import type { Loadable } from '@/lib/api/load-state';

/** The Horses tab of a profile before its horses load: two tile shapes, or the problem with Try again (decision 0064). */
export function HorsesNotLoaded({ load }: { load: Loadable }) {
  const { t } = useTranslation();
  const { paddingLeft, paddingRight } = useSafePadding({ side: spacing.md });
  if (load.state === 'problem') {
    return (
      <View style={{ paddingLeft, paddingRight }}>
        <LoadProblem title={t('horses.cantLoad')} onRetry={load.retry} />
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
