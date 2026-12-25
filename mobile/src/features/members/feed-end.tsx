import { ActivityIndicator, View } from 'react-native';

import { LoadProblem } from '@/components/ui/load-problem';
import { useTranslation } from '@/i18n';

type FeedEndProps = {
  end: 'loading' | 'problem' | undefined;
  onRetry: () => Promise<void>;
  width: number;
  edge: number;
};

/** What stands under the last update: a spinner, "Could not load more" with Try again, or nothing at the very end. */
export function FeedEnd({ end, onRetry, width, edge }: FeedEndProps) {
  const { t } = useTranslation();
  if (end === 'loading') {
    return (
      <View className="py-lg">
        <ActivityIndicator />
      </View>
    );
  }
  if (end !== 'problem') return null;
  return (
    <View className="self-center pt-lg" style={{ width, paddingHorizontal: edge }}>
      <LoadProblem title={t('members.feed.cantLoadMore')} onRetry={onRetry} />
    </View>
  );
}
