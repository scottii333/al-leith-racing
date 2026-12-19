import { useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Text, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';

import { LoadProblem } from '@/components/ui/load-problem';
import { spacing } from '@/constants/theme';
import { useSheetTop } from '@/hooks/use-sheet-top';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { useComments } from '@/lib/api/comments';
import { loadState } from '@/lib/api/load-state';

import { CommentBox } from './comment-box';
import { CommentThread } from './comment-thread';
import { NoComments } from './no-comments';
import { PersonRowsShape, SheetNotFound, SheetNotLoaded, useSheetPost } from './sheet-post';
import { boxKey, showsReplies } from './reply-view';
import { useCommentBox } from './use-comment-box';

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
  // What the box is doing: a new comment, a reply to one, or the words of one being changed.
  const box = useCommentBox();
  const boxShown = key !== '' && !server.deadEnd;
  const list = useRef<FlatList>(null);
  // Comments run oldest first, so a new one is at the end: load the rest, then scroll down to it.
  const showNewest = async () => {
    await server.loadAll();
    setTimeout(() => list.current?.scrollToEnd({ animated: true }), 100);
  };

  return (
    // The sheet starts below the top of the screen, so the lift is measured from the real place on screen.
    <KeyboardAvoidingView
      behavior="padding"
      automaticOffset
      style={{ flex: 1, backgroundColor: theme.surface }}
    >
      <FlatList
        ref={list}
        // In an iPhone sheet the list fills the sheet from the top, so the title is part of the list.
        contentInsetAdjustmentBehavior="never"
        className="flex-1"
        ListHeaderComponent={<SheetTitle title={t('comments.title')} />}
        stickyHeaderIndices={[0]}
        data={server.listed}
        keyExtractor={(comment) => comment.id}
        extraData={box.opened}
        renderItem={({ item }) => (
          <CommentThread
            comment={item}
            now={openedAt}
            postKey={key}
            open={showsReplies(box.opened, item.id, item.replyCount)}
            onToggle={box.toggle}
            onEdit={box.edit}
            onReply={boxShown ? box.reply : undefined}
          />
        )}
        contentContainerClassName="grow gap-lg px-md pb-md"
        onEndReached={server.loadMore}
        onEndReachedThreshold={0.5}
        ListFooterComponent={server.loadingMore ? <MoreLoading /> : undefined}
        ListEmptyComponent={
          key ? <CommentsNotShown server={server} /> : <SheetNotLoaded sheet={sheet} />
        }
        keyboardShouldPersistTaps="handled"
      />
      {boxShown ? (
        <CommentBox
          key={boxKey(box.editing, box.replyingTo)}
          postKey={key}
          editing={box.editing}
          replyingTo={box.replyingTo}
          onDone={box.done}
          onAdded={() => void showNewest()}
        />
      ) : null}
    </KeyboardAvoidingView>
  );
}

function MoreLoading() {
  return (
    <View className="py-md">
      <ActivityIndicator />
    </View>
  );
}

/** In place of the list when it is empty: the shapes, the problem, "not found", or "No comments yet." */
function CommentsNotShown({ server }: { server: ReturnType<typeof useComments> }) {
  const { t } = useTranslation();
  const slow = useSlowWait(server.waiting);
  const state = loadState({ loaded: server.comments !== undefined, slow, failed: server.failed });
  const quiet = 'pt-lg text-center text-body text-muted';
  if (server.deadEnd === 'gone') return <SheetNotFound />;
  if (server.deadEnd === 'refused')
    return <Text className={quiet}>{t('saveProblem.refused')}</Text>;
  if (state === 'shimmer') return <PersonRowsShape />;
  if (state === 'problem')
    return (
      <View className="pt-lg">
        <LoadProblem title={t('comments.cantLoad')} onRetry={server.reload} />
      </View>
    );
  return state === 'ready' ? <NoComments /> : null;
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
