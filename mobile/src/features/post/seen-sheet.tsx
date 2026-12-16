import { useState } from 'react';
import { FlatList, Text, View } from 'react-native';

import { InitialsAvatar } from '@/components/ui/initials-avatar';
import { size } from '@/constants/theme';
import { pluralForm } from '@/features/races/race-text';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';
import { useTranslation } from '@/i18n';
import { type UpdateView, useViews } from '@/lib/data/update-views';
import { ownTrainerId, useSession } from '@/lib/session';
import { timeAgo } from '@/lib/time-ago';

import { SheetTitle } from './comments-sheet';
import { SheetNotLoaded, useSheetPost } from './sheet-post';

const AVATAR = size.avatar;

/**
 * Who watched an update and when, newest first, in a sheet. Only the trainer who posted it may
 * open it; anyone else sees nothing (the link can be typed, so the screen checks too).
 */
export function SeenSheet({ postKey }: { postKey: string | undefined }) {
  const { t, language } = useTranslation();
  // On Android the tab bar stays over the sheet, so the last row stays above it.
  const tabBar = useTabBarSpace();
  const session = useSession();
  const sheet = useSheetPost(postKey);
  const { post } = sheet;
  const allViews = useViews(post?.key ?? '');
  // "How long ago" is measured from when the sheet opened.
  const [now] = useState(() => Date.now());
  const allowed = post && session && ownTrainerId(session) === post.author.id;
  const views = allowed ? allViews : [];
  // The title says how many, as in the approved preview ("Seen by 12 members").
  const title =
    views.length === 0
      ? t('seenBy.title')
      : t(`seenBy.count.${pluralForm(views.length, language)}`, { count: String(views.length) });

  return (
    <View className="flex-1 bg-surface">
      <FlatList
        contentInsetAdjustmentBehavior="never"
        className="flex-1"
        ListHeaderComponent={<SheetTitle title={title} />}
        stickyHeaderIndices={[0]}
        data={views}
        keyExtractor={(view) => view.id}
        renderItem={({ item }) => <ViewerRow view={item} now={now} />}
        contentContainerClassName="px-md pb-sm"
        contentContainerStyle={{ paddingBottom: tabBar }}
        ListEmptyComponent={
          post ? (
            <Text className="pt-lg text-center text-body text-muted">{t('seenBy.none')}</Text>
          ) : (
            <SheetNotLoaded sheet={sheet} />
          )
        }
      />
    </View>
  );
}

function ViewerRow({ view, now }: { view: UpdateView; now: number }) {
  const { t } = useTranslation();
  const name = view.name ?? t('members.roles.owner');
  const ago = timeAgo(view.at, now);
  const when = t(`comments.time.${ago.unit}`, { count: String(ago.count) });
  return (
    <View
      accessible
      accessibilityLabel={`${name}, ${when}`}
      className="min-h-touch flex-row items-center gap-compact py-sm"
    >
      <InitialsAvatar name={name} size={AVATAR} textClassName="text-label font-semibold" />
      <Text className="flex-1 text-label font-semibold text-foreground">{name}</Text>
      <Text className="text-caption text-muted">{when}</Text>
    </View>
  );
}
