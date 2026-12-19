import { View } from 'react-native';

import { EmptyBlock } from '@/components/ui/empty-block';
import { LoadProblem } from '@/components/ui/load-problem';
import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';
import { size } from '@/constants/theme';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTranslation } from '@/i18n';
import { loadState } from '@/lib/api/load-state';

import { useVisiblePost } from './visible-post';

/** Enough person rows to fill the top of a sheet. */
const ROWS = 3;

/**
 * The update a Likes, Comments or Seen by sheet belongs to. Opened from a link or a notification it
 * may still be loading, so the sheet also learns where that stands (decision 0064).
 */
export function useSheetPost(postKey: string | undefined) {
  const server = useVisiblePost(postKey);
  const slow = useSlowWait(server.waiting);
  const state = loadState({ loaded: server.post !== undefined, slow, failed: server.failed });
  return { post: server.post, state, retry: server.reload };
}

type SheetPost = ReturnType<typeof useSheetPost>;

/** What a sheet's list shows when its update is gone: the empty-screen look, as on the update's own page. */
export function SheetNotFound() {
  const { t } = useTranslation();
  return <EmptyBlock icon="play-circle" text={t('members.post.notFound')} muted />;
}

/** In place of a sheet's list until its update is known: person-row shapes, the problem, or "not found". */
export function SheetNotLoaded({ sheet }: { sheet: SheetPost }) {
  const { t } = useTranslation();
  if (sheet.post === null) return <SheetNotFound />;
  if (sheet.state === 'problem')
    return (
      <View className="pt-lg">
        <LoadProblem title={t('members.post.cantLoad')} onRetry={sheet.retry} />
      </View>
    );
  if (sheet.state !== 'shimmer') return null;
  return <PersonRowsShape />;
}

/** Person-row shapes with the shimmer, for a sheet's list that is still loading (decision 0064). */
export function PersonRowsShape() {
  return (
    <Skeleton>
      <View className="gap-sm pt-sm">
        {Array.from({ length: ROWS }, (_, row) => (
          <View key={row} className="min-h-touch flex-row items-center gap-compact">
            <View
              className="overflow-hidden rounded-full"
              style={{ width: size.avatar, height: size.avatar }}
            >
              <SkeletonBlock className="h-full w-full" />
            </View>
            <SkeletonBlock className="h-md w-1/2 rounded-sm" />
          </View>
        ))}
      </View>
    </Skeleton>
  );
}
