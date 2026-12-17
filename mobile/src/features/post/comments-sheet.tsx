import { useState } from 'react';
import { ActivityIndicator, FlatList, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';

import { LoadProblem } from '@/components/ui/load-problem';
import { size, spacing } from '@/constants/theme';
import { useSheetTop } from '@/hooks/use-sheet-top';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { type Comment, useComments } from '@/lib/api/comments';
import { loadState } from '@/lib/api/load-state';
import { timeAgo } from '@/lib/time-ago';

import { CommentBox } from './comment-box';
import { PersonAvatar, usePersonName } from './person-avatar';
import { PersonRowsShape, SheetNotLoaded, useSheetPost } from './sheet-post';

const AVATAR = size.thumb / 2;

/** An update's comments in a sheet, from our server: the list, and a box at the bottom to write one. */
export function CommentsSheet({ postKey }: { postKey: string | undefined }) {
  const { t } = useTranslation();
  const theme = useTheme();
  // A link to an update this person may not see opens a sheet with no box to write in.
  const sheet = useSheetPost(postKey);
  const key = sheet.post?.key ?? '';
  const server = useComments(sheet.post?.key);
  // "How long ago" is measured from when the sheet opened; a comment added since reads "now".
  const [openedAt] = useState(() => Date.now());

  return (
    // The sheet starts below the top of the screen, so the lift is measured from the real place on screen.
    <KeyboardAvoidingView
      behavior="padding"
      automaticOffset
      style={{ flex: 1, backgroundColor: theme.surface }}
    >
      <FlatList
        // In an iPhone sheet the list fills the sheet from the top, so the title is part of the list.
        contentInsetAdjustmentBehavior="never"
        className="flex-1"
        ListHeaderComponent={<SheetTitle title={t('comments.title')} />}
        stickyHeaderIndices={[0]}
        data={server.deadEnd ? [] : (server.comments ?? [])}
        keyExtractor={(comment) => comment.id}
        renderItem={({ item }) => <CommentRow comment={item} now={openedAt} />}
        contentContainerClassName="gap-lg px-md pb-md"
        onEndReached={server.loadMore}
        onEndReachedThreshold={0.5}
        ListFooterComponent={
          server.loadingMore ? (
            <View className="py-md">
              <ActivityIndicator />
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          key ? <CommentsNotShown server={server} /> : <SheetNotLoaded sheet={sheet} />
        }
        keyboardShouldPersistTaps="handled"
      />
      {key && !server.deadEnd ? <CommentBox postKey={key} /> : null}
    </KeyboardAvoidingView>
  );
}

/** In place of the list when it is empty: the shapes, the problem, "not found", or "No comments yet." */
function CommentsNotShown({ server }: { server: ReturnType<typeof useComments> }) {
  const { t } = useTranslation();
  const slow = useSlowWait(server.waiting);
  const state = loadState({ loaded: server.comments !== undefined, slow, failed: server.failed });
  const quiet = 'pt-lg text-center text-body text-muted';
  if (server.deadEnd === 'gone') return <Text className={quiet}>{t('members.post.notFound')}</Text>;
  if (server.deadEnd === 'refused')
    return <Text className={quiet}>{t('saveProblem.refused')}</Text>;
  if (state === 'shimmer') return <PersonRowsShape />;
  if (state === 'problem')
    return (
      <View className="pt-lg">
        <LoadProblem title={t('comments.cantLoad')} onRetry={server.reload} />
      </View>
    );
  return state === 'ready' ? <Text className={quiet}>{t('comments.empty')}</Text> : null;
}

/** The sheet's title, with a short note under it. Also used by the Likes sheet. */
export function SheetTitle({ title, note }: { title: string; note?: string }) {
  const top = useSheetTop(spacing.lg);
  return (
    <View
      className="-mx-md items-center gap-xs border-b border-hairline bg-surface px-md pb-compact pt-lg"
      style={top}
    >
      <Text accessibilityRole="header" className="text-label font-semibold text-foreground">
        {title}
      </Text>
      {note ? <Text className="text-caption text-muted">{note}</Text> : null}
    </View>
  );
}

function CommentRow({ comment, now }: { comment: Comment; now: number }) {
  const { t } = useTranslation();
  const nameOf = usePersonName();
  const ago = timeAgo(comment.at, now);
  // Only a comment added while the sheet is open rises in; animating every row would stutter on long threads.
  const isNew = comment.at > now;
  return (
    <Animated.View
      entering={isNew ? FadeInDown.duration(280) : undefined}
      className="flex-row gap-compact"
    >
      <PersonAvatar person={comment.author} size={AVATAR} />
      <View className="flex-1 gap-hair">
        <Text className="text-caption text-muted">
          <Text className="font-semibold text-foreground">{nameOf(comment.author)}</Text>
          {`  ${t(`comments.time.${ago.unit}`, { count: String(ago.count) })}`}
        </Text>
        <Text selectable className="text-body text-foreground">
          {comment.text}
        </Text>
      </View>
    </Animated.View>
  );
}
