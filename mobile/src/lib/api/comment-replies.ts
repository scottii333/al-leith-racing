import { useInfiniteQuery } from '@tanstack/react-query';

import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';
import {
  type Comment,
  type CommentsPage,
  commentsDeadEnd,
  commentsOf,
  commentsQuery,
  readCommentsPage,
} from '@/lib/api/comments';
import { callApi } from '@/lib/api/our-api';
import { uuid } from '@/lib/api/read';
import { type Session, useSession } from '@/lib/session';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/** Replies per page: most comments have a few, and our server's limit is 50. */
export const REPLIES_PER_PAGE = 20;

const repliesPath = (updateId: string, commentId: string) =>
  `/updates/${updateId}/comments/${commentId}/replies`;

/** One page of the replies to a comment, oldest first. A reply is a comment, so it is read the same way. */
export async function loadReplies(
  updateId: string,
  commentId: string,
  after: string | null,
  call: Call = callApi,
): Promise<CommentsPage> {
  if (!uuid(updateId) || !uuid(commentId)) throw new ApiFailure('not-found');
  const cursor = after ? `&after=${encodeURIComponent(after)}` : '';
  const answer = await call(
    `${repliesPath(updateId, commentId)}?limit=${REPLIES_PER_PAGE}${cursor}`,
  );
  if (!answer.ok) throw new ApiFailure(answer.problem);
  const page = readCommentsPage(answer.data);
  // An answer of the wrong shape is our server misbehaving, which may pass like a busy server.
  if (!page) throw new ApiFailure('unavailable');
  return page;
}

/**
 * The saved replies' label of one comment. It starts with the comments' own label, so every send,
 * change or removal that renews the comments renews the replies below them too.
 */
export function repliesQuery(
  session: Session | undefined,
  updateId: string | undefined,
  commentId: string,
) {
  const comments = commentsQuery(session, updateId);
  const comment = uuid(commentId);
  return {
    key: [...comments.key, 'replies', comment] as const,
    updateId: comments.id,
    commentId: comment,
    on: comments.on && comment !== undefined,
  };
}

/** The replies to one comment, one page at a time. Asked only while `open`, so a closed thread costs nothing. */
export function useReplies(updateId: string | undefined, commentId: string, open: boolean) {
  const {
    key,
    updateId: update,
    commentId: parent,
    on,
  } = repliesQuery(useSession(), updateId, commentId);
  const query = useInfiniteQuery({
    queryKey: key,
    queryFn: ({ pageParam }) => loadReplies(update ?? '', parent ?? '', pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next,
    enabled: on && open,
  });
  const replies: Comment[] | undefined = commentsOf(query.data);
  return {
    replies: commentsDeadEnd(query.error) ? [] : (replies ?? []),
    /** True while the first page is on its way and nothing is saved yet. */
    waiting: query.data === undefined && query.fetchStatus === 'fetching',
    failed: query.isError && !commentsDeadEnd(query.error),
    reload: async () => {
      await query.refetch();
    },
    hasMore: query.hasNextPage,
    loadingMore: query.isFetchingNextPage,
    loadMore: () => {
      if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
    },
  };
}
