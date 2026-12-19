import { type InfiniteData, useInfiniteQuery, useQueryClient } from '@tanstack/react-query';

import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';
import { loadEveryPage } from '@/lib/api/load-every-page';
import { ACCOUNT_ROLES, accountIdOf } from '@/lib/api/members';
import { callApi } from '@/lib/api/our-api';
import { oneOf, record, text, uuid, wholeNumber } from '@/lib/api/read';
import { photoLink } from '@/lib/photo-url';
import { saveProblemFor, type SaveProblem } from '@/lib/api/save-problem';
import { feedQuery } from '@/lib/api/updates';
import type { Person } from '@/lib/person';
import { type Session, useSession } from '@/lib/session';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/** One comment under an update, from our server: who wrote it, the words, and when. */
export type Comment = {
  id: string;
  author: Person;
  text: string;
  at: number;
  /** True once the writer changed the words. */
  edited: boolean;
  /** How many replies it has: always 0 on a reply, because a reply cannot be answered. */
  replyCount: number;
};

/** One page of comments, oldest first, and where the next page starts, or null on the last page. */
export type CommentsPage = { comments: Comment[]; next: string | null };

/** The longest comment a member may write, the same limit our server checks (rule R6). */
export const COMMENT_MAX = 500;

/** Comments per page: enough to fill a sheet, and well under our server's limit of 50. */
export const COMMENTS_PER_PAGE = 30;

/**
 * The comment text to send, or nothing when it is empty after trimming. Cut to the limit, never in
 * the middle of an emoji, so no broken half character is saved.
 */
export function cleanComment(words: string): string | undefined {
  const cut = words.trim().slice(0, COMMENT_MAX);
  const last = cut.charCodeAt(cut.length - 1);
  const whole = last >= 0xd800 && last <= 0xdbff ? cut.slice(0, -1) : cut;
  return whole.trim() || undefined;
}

const commentsPath = (updateId: string) => `/updates/${updateId}/comments`;

/** One comment of the answer, or nothing when its shape is wrong, so one bad row never blanks the list. */
export function readComment(value: unknown): Comment | undefined {
  const row = record(value) ?? {};
  const author = record(row.author) ?? {};
  const id = uuid(row.id);
  const authorId = accountIdOf(author.id);
  const name = text(author.fullName);
  const words = text(row.body);
  const at = Date.parse(text(row.createdAt) ?? '');
  if (!id || !authorId || !name || !words || Number.isNaN(at)) return undefined;
  return {
    id,
    // An older server sends no role: then it stays unknown and the comment behaves as before.
    author: {
      id: authorId,
      name,
      role: oneOf(ACCOUNT_ROLES, author.role),
      photoUrl: photoLink(author.photoUrl),
    },
    text: words,
    at,
    edited: text(row.editedAt) !== undefined,
    replyCount: Math.max(0, wholeNumber(row.replyCount) ?? 0),
  };
}

/** A page of the answer, or nothing when it is not a list with its next cursor. */
export function readCommentsPage(data: unknown): CommentsPage | undefined {
  const page = record(data);
  if (!page || !Array.isArray(page.items)) return undefined;
  const next = page.next === null ? null : uuid(page.next);
  if (next === undefined) return undefined;
  return { comments: page.items.map(readComment).filter((one) => one !== undefined), next };
}

/** The comments of one update, one page at a time. Anyone who may see the update may read them (R6). */
export async function loadComments(
  updateId: string,
  after: string | null,
  call: Call = callApi,
): Promise<CommentsPage> {
  if (!uuid(updateId)) throw new ApiFailure('not-found');
  const cursor = after ? `&after=${encodeURIComponent(after)}` : '';
  const answer = await call(`${commentsPath(updateId)}?limit=${COMMENTS_PER_PAGE}${cursor}`);
  if (!answer.ok) throw new ApiFailure(answer.problem);
  const page = readCommentsPage(answer.data);
  // An answer of the wrong shape is our server misbehaving, which may pass like a busy server.
  if (!page) throw new ApiFailure('unavailable');
  return page;
}

/** How sending a comment ended: kept, the update is gone, or why our server did not keep it. */
export type SendResult = 'sent' | 'not-found' | SaveProblem;

/** The comment this one answers, and its send id: both optional, both checked before they are sent. */
type SendIds = { parentId?: string; clientId?: string };

/**
 * Sends a comment to our server, or a reply when `parentId` names the comment it answers. An empty
 * one, or an id our server would refuse, is never sent; the same `clientId` is saved once.
 */
export async function sendComment(
  updateId: string,
  words: string,
  call: Call = callApi,
  ids: SendIds = {},
): Promise<SendResult> {
  const body = cleanComment(words);
  const bad = Object.values(ids).some((id) => id !== undefined && !uuid(id));
  if (!body || !uuid(updateId) || bad) return 'refused';
  const answer = await call(commentsPath(updateId), { post: { body, ...ids } });
  if (answer.ok) return 'sent';
  return answer.problem === 'not-found' ? 'not-found' : saveProblemFor(answer.problem);
}

const commentPath = (updateId: string, id: string) => `${commentsPath(updateId)}/${id}`;

/** True when this person wrote the comment: only the writer changes the words, never the admin (#287). */
export const mayEditComment = (session: Session | undefined, comment: Comment) =>
  session !== undefined && comment.author.id === session.userId;

/** True when this person may remove the comment: the writer, or the system admin (decision 2). */
export const mayRemoveComment = (session: Session | undefined, comment: Comment) =>
  mayEditComment(session, comment) || session?.role === 'system_admin';

/** Changes the words of a comment. Empty words, or an id our server would refuse, are never sent. */
export async function editComment(
  updateId: string,
  id: string,
  words: string,
  call: Call = callApi,
): Promise<SendResult> {
  const body = cleanComment(words);
  if (!body || !uuid(updateId) || !uuid(id)) return 'refused';
  const answer = await call(commentPath(updateId, id), { patch: { body } });
  if (answer.ok) return 'sent';
  return answer.problem === 'not-found' ? 'not-found' : saveProblemFor(answer.problem);
}

/** How removing ended. Gone counts as done: someone removed it first, and it is off the list either way. */
export type RemoveResult = 'removed' | SaveProblem;

/** Removes a comment: the writer's own, or any for the system admin. It is hidden, not erased (decision 2). */
export async function removeComment(
  updateId: string,
  id: string,
  call: Call = callApi,
): Promise<RemoveResult> {
  if (!uuid(updateId) || !uuid(id)) return 'refused';
  const answer = await call(commentPath(updateId, id), { remove: true });
  if (answer.ok || answer.problem === 'not-found') return 'removed';
  return saveProblemFor(answer.problem);
}

/** The label every saved comments list of one person starts with, so a send can renew them. */
const commentsListsKey = (person: string | undefined) => ['update-comments', person] as const;

/** The saved comments' label for one update, under the person who asks, and whether it may be asked at all. */
export function commentsQuery(session: Session | undefined, updateId: string | undefined) {
  const id = uuid(updateId);
  return {
    key: [...commentsListsKey(session?.userId), id] as const,
    id,
    on: id !== undefined && session !== undefined,
  };
}

/** Every comment of the pages loaded so far, in order, with none twice if a page shifted. */
export function commentsOf(data: InfiniteData<CommentsPage> | undefined): Comment[] | undefined {
  if (!data) return undefined;
  return data.pages
    .flatMap((page) => page.comments)
    .filter((comment, at, all) => all.findIndex((one) => one.id === comment.id) === at);
}

/** Why asking again cannot help: the update is gone, or our server refuses this person. */
export function commentsDeadEnd(error: unknown): 'gone' | 'refused' | undefined {
  if (!(error instanceof ApiFailure)) return undefined;
  if (error.problem === 'not-found') return 'gone';
  return error.problem === 'refused' ? 'refused' : undefined;
}

/** The comments of an update, oldest first, with the next page loaded when the list nears its end. */
export function useComments(updateId: string | undefined) {
  const { key, id, on } = commentsQuery(useSession(), updateId);
  const query = useInfiniteQuery({
    queryKey: key,
    queryFn: ({ pageParam }) => loadComments(id ?? '', pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next,
    enabled: on,
  });
  return {
    comments: commentsOf(query.data),
    /** What the list shows: nothing once the update is gone or refused. */
    listed: commentsDeadEnd(query.error) ? [] : (commentsOf(query.data) ?? []),
    /** True while the first page is on its way and nothing is saved yet. */
    waiting: query.data === undefined && query.fetchStatus === 'fetching',
    failed: query.isError,
    deadEnd: commentsDeadEnd(query.error),
    reload: async () => {
      if (on) await query.refetch();
    },
    loadMore: () => {
      if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
    },
    loadingMore: query.isFetchingNextPage,
    /** Loads every page; the newest comment is on the last one. */
    loadAll: () => loadEveryPage(() => query.fetchNextPage()),
  };
}

/**
 * Sends a comment, or a reply to the comment `parentId`, then asks again for this update's comments,
 * every replies list under them and the updates' comment counts.
 */
export function useSendComment(updateId: string | undefined) {
  const client = useQueryClient();
  const session = useSession();
  const { key, id } = commentsQuery(session, updateId);
  const feed = feedQuery(session);
  return async (words: string, ids?: SendIds): Promise<SendResult> => {
    const result = await sendComment(id ?? '', words, callApi, ids);
    if (result === 'sent') {
      await client.invalidateQueries({ queryKey: key });
      void client.invalidateQueries({ queryKey: feed.key });
    }
    return result;
  };
}

/** Changes a comment or a reply, then asks again for this update's comments and replies. */
export function useEditComment(updateId: string | undefined) {
  const client = useQueryClient();
  const { key, id: update } = commentsQuery(useSession(), updateId);
  return async (id: string, words: string): Promise<SendResult> => {
    const result = await editComment(update ?? '', id, words);
    if (result === 'sent' || result === 'not-found')
      await client.invalidateQueries({ queryKey: key });
    return result;
  };
}

/** Removes a comment or a reply (a comment takes its replies along), then asks again for the lists and the counts. */
export function useRemoveComment(updateId: string | undefined) {
  const client = useQueryClient();
  const session = useSession();
  const { key, id: update } = commentsQuery(session, updateId);
  const feed = feedQuery(session);
  return async (id: string): Promise<RemoveResult> => {
    const result = await removeComment(update ?? '', id);
    if (result === 'removed') {
      await client.invalidateQueries({ queryKey: key });
      void client.invalidateQueries({ queryKey: feed.key });
    }
    return result;
  };
}
