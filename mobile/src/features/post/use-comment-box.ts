import { useState } from 'react';

import type { Comment } from '@/lib/api/comments';

import { toggleOpened, withOpened } from './reply-view';

/** What the box at the bottom of the Comments sheet is doing: a new comment, a reply, or a change. */
export function useCommentBox() {
  const [editing, setEditing] = useState<Comment>();
  const [replyingTo, setReplyingTo] = useState<Comment>();
  // The comments whose replies are showing.
  const [opened, setOpened] = useState<string[]>([]);
  return {
    editing,
    replyingTo,
    opened,
    // The box does one thing at a time: choosing one of these drops the other.
    edit: (comment: Comment) => {
      setReplyingTo(undefined);
      setEditing(comment);
    },
    reply: (comment: Comment) => {
      setEditing(undefined);
      setReplyingTo(comment);
    },
    /** Called when the box is closed or its words are kept; a kept reply opens the comment's replies. */
    done: (repliedTo?: string) => {
      setEditing(undefined);
      setReplyingTo(undefined);
      if (repliedTo) setOpened((now) => withOpened(now, repliedTo));
    },
    toggle: (id: string) => setOpened((now) => toggleOpened(now, id)),
  };
}
