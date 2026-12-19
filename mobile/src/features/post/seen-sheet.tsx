import { useState } from 'react';
import { FlatList, Text, View } from 'react-native';

import { InitialsAvatar } from '@/components/ui/initials-avatar';
import { LoadProblem } from '@/components/ui/load-problem';
import { size } from '@/constants/theme';
import { pluralForm } from '@/features/races/race-text';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';
import { useTranslation } from '@/i18n';
import { loadState } from '@/lib/api/load-state';
import { useViewers, type Viewer } from '@/lib/api/update-views';
import { timeAgo } from '@/lib/time-ago';

import { SheetTitle } from './comments-sheet';
import { PersonRowsShape, SheetNotLoaded, useSheetPost } from './sheet-post';

const AVATAR = size.avatar;
const NONE: readonly Viewer[] = [];

/**
 * Who watched an update and when, newest first, in a sheet, from our server. Only the trainer who
 * posted it may see it; anyone else sees nothing (the link can be typed, so the screen checks too).
 */
export function SeenSheet({ postKey }: { postKey: string | undefined }) {
  const { t, language } = useTranslation();
  // On Android the tab bar stays over the sheet, so the last row stays above it.
  const tabBar = useTabBarSpace();
  const sheet = useSheetPost(postKey);
  const { post } = sheet;
  const seen = useViewers(post ? { id: post.key, trainerId: post.author.id } : undefined);
  // "How long ago" is measured from when the sheet opened.
  const [now] = useState(() => Date.now());
  // A removed update keeps no list, even one saved earlier.
  const viewers = seen.deadEnd ? NONE : (seen.viewers ?? NONE);
  // The title says how many, as in the approved preview ("Seen by 12 members").
  const title =
    viewers.length === 0
      ? t('seenBy.title')
      : t(`seenBy.count.${pluralForm(viewers.length, language)}`, {
          count: String(viewers.length),
        });

  return (
    <View className="flex-1 bg-surface">
      <FlatList
        contentInsetAdjustmentBehavior="never"
        className="flex-1"
        ListHeaderComponent={<SheetTitle title={title} />}
        stickyHeaderIndices={[0]}
        data={viewers}
        keyExtractor={(viewer) => viewer.id}
        renderItem={({ item }) => <ViewerRow viewer={item} now={now} />}
        contentContainerClassName="px-md pb-sm"
        contentContainerStyle={{ paddingBottom: tabBar }}
        ListEmptyComponent={
          post ? <ViewersNotShown seen={seen} /> : <SheetNotLoaded sheet={sheet} />
        }
      />
    </View>
  );
}

/** In place of the list when it is empty: the shimmer, the problem, nobody yet, or nothing for anyone else. */
function ViewersNotShown({ seen }: { seen: ReturnType<typeof useViewers> }) {
  const { t } = useTranslation();
  const slow = useSlowWait(seen.waiting);
  const state = loadState({ loaded: seen.viewers !== undefined, slow, failed: seen.failed });
  if (!seen.allowed || seen.deadEnd === 'refused') return null;
  if (seen.deadEnd === 'gone')
    return (
      <Text className="pt-lg text-center text-body text-muted">{t('members.post.notFound')}</Text>
    );
  if (state === 'shimmer') return <PersonRowsShape />;
  if (state === 'problem')
    return (
      <View className="pt-lg">
        <LoadProblem title={t('seenBy.cantLoad')} onRetry={seen.reload} />
      </View>
    );
  if (state !== 'ready') return null;
  return <Text className="pt-lg text-center text-body text-muted">{t('seenBy.none')}</Text>;
}

function ViewerRow({ viewer, now }: { viewer: Viewer; now: number }) {
  const { t } = useTranslation();
  const ago = timeAgo(viewer.at, now);
  const when = t(`comments.time.${ago.unit}`, { count: String(ago.count) });
  return (
    <View
      accessible
      accessibilityLabel={`${viewer.name}, ${when}`}
      className="min-h-touch flex-row items-center gap-compact py-sm"
    >
      <InitialsAvatar
        name={viewer.name}
        photoUrl={viewer.photoUrl}
        size={AVATAR}
        textClassName="text-label font-semibold"
      />
      <Text className="flex-1 text-row-name font-semibold text-foreground">{viewer.name}</Text>
      <Text className="text-row-note text-muted">{when}</Text>
    </View>
  );
}
