import { View } from 'react-native';

import type { Comment } from '@/lib/api/comments';

import { CommentReplies } from './comment-replies';
import { CommentRow } from './comment-row';

type CommentThreadProps = {
  comment: Comment;
  now: number;
  postKey: string;
  /** True while this comment's replies are showing. */
  open: boolean;
  onToggle: (id: string) => void;
  onEdit: (comment: Comment) => void;
  /** Absent when there is no box to write in, so the Reply link is left out. */
  onReply?: (comment: Comment) => void;
};

/** A comment, then its replies one level down: one level only, because a reply cannot be answered. */
export function CommentThread({
  comment,
  now,
  postKey,
  open,
  onToggle,
  onEdit,
  onReply,
}: CommentThreadProps) {
  return (
    <View className="gap-md">
      <CommentRow comment={comment} now={now} postKey={postKey} onEdit={onEdit} onReply={onReply} />
      {comment.replyCount > 0 ? (
        <CommentReplies
          comment={comment}
          now={now}
          postKey={postKey}
          open={open}
          onToggle={onToggle}
          onEdit={onEdit}
        />
      ) : null}
    </View>
  );
}
