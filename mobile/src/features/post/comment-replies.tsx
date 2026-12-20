import { Pressable, Text, View } from 'react-native';

import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';
import { size, spacing } from '@/constants/theme';
import { useTranslation } from '@/i18n';
import { useReplies } from '@/lib/api/comment-replies';
import type { Comment } from '@/lib/api/comments';

import { CommentRow } from './comment-row';
import { repliesToggleWords } from './reply-view';

/** Where a reply starts: under the writer's name, past the comment's photo. */
const INDENT = size.thumb / 2 + spacing.compact;

type CommentRepliesProps = {
  comment: Comment;
  now: number;
  postKey: string;
  open: boolean;
  onToggle: (id: string) => void;
  onEdit: (comment: Comment) => void;
};

/** Under a comment that has replies: "View 3 replies", or its replies and "Hide replies". */
export function CommentReplies({
  comment,
  now,
  postKey,
  open,
  onToggle,
  onEdit,
}: CommentRepliesProps) {
  const { t, language } = useTranslation();
  const server = useReplies(postKey, comment.id, open);
  const words = repliesToggleWords(comment.replyCount, open, language);
  return (
    <View className="gap-md" style={{ marginStart: INDENT }}>
      {open ? (
        <>
          {server.replies.map((reply) => (
            <CommentRow
              key={reply.id}
              reply
              comment={reply}
              now={now}
              postKey={postKey}
              onEdit={onEdit}
            />
          ))}
          {server.waiting || server.loadingMore ? <ReplyShape /> : null}
          {server.failed ? <RepliesProblem onRetry={server.reload} /> : null}
          {server.hasMore && !server.loadingMore ? (
            <TextLink words={t('comments.moreReplies')} onPress={server.loadMore} />
          ) : null}
        </>
      ) : null}
      <TextLink dash words={t(words.key, words.values)} onPress={() => onToggle(comment.id)} />
    </View>
  );
}

/** The shape of one reply while replies load, the same shimmer as the rest of the app (decision 0064). */
function ReplyShape() {
  return (
    <Skeleton>
      <View className="gap-xs">
        <SkeletonBlock className="h-md w-1/2 rounded-sm" />
        <SkeletonBlock className="h-compact w-1/3 rounded-sm" />
      </View>
    </Skeleton>
  );
}

type TextLinkProps = { words: string; onPress: () => void; dash?: boolean };

/** A small blue-grey link, such as "View 3 replies", with a short line before it when `dash` is set. */
function TextLink({ words, onPress, dash }: TextLinkProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      hitSlop={14}
      className="flex-row items-center gap-sm self-start active:opacity-70"
    >
      {dash ? <View className="h-hair w-md bg-muted" /> : null}
      <Text className="text-caption font-semibold text-muted">{words}</Text>
    </Pressable>
  );
}

function RepliesProblem({ onRetry }: { onRetry: () => unknown }) {
  const { t } = useTranslation();
  return (
    <View className="gap-xs">
      <Text className="text-caption text-muted">{t('comments.cantLoadReplies')}</Text>
      <TextLink words={t('loadProblem.retry')} onPress={() => void onRetry()} />
    </View>
  );
}
