import { useMemo } from 'react';

import type { Feeling } from '@/lib/data/update-feelings';
import { type ServerUpdate, useTrainerUpdates } from '@/lib/api/updates';
import { useFeed } from '@/lib/api/updates-feed';

/**
 * One photo or video a post shows; a video has a still before it plays and its length when known.
 * It has no id, so an edit cannot start from this shorter list and lose a file.
 */
export type PostMediaItem =
  | { kind: 'photo'; uri: string }
  | { kind: 'video'; uri: string; poster?: string; seconds?: number };

/** How many members like an update and whether the signed-in person is one of them, from our server. */
type PostLikes = { count: number; mine: boolean };

/** The trainer who posted: their account (decision 0063), never a Team page trainer. */
export type PostAuthor = { id: string; name: string; photoUrl?: string };

/**
 * One update in the members' feed: the trainer who posted it, the horse it is about when there is
 * one, its photos and videos, and the trainer's feeling and words (decision 0085).
 */
export type FeedPost = {
  /** The update's id on our server. */
  key: string;
  /** When it was posted, as an ISO date and time. */
  createdAt: string;
  /** When the trainer last changed it, as an ISO date and time; nothing while it was never edited. */
  editedAt?: string;
  author: PostAuthor;
  horse?: string;
  description?: string;
  feeling?: Feeling;
  /** The photos and videos that can be shown, in order. */
  media: PostMediaItem[];
  likes: PostLikes;
  /** How many comments the update has, from our server. */
  comments: number;
};

/** A server update in the shape the post card draws. */
export function toFeedPost(update: ServerUpdate): FeedPost {
  return {
    key: update.id,
    createdAt: update.createdAt,
    editedAt: update.editedAt,
    author: update.trainer,
    horse: update.horse,
    description: update.description,
    feeling: update.feeling,
    media: update.media.flatMap(({ kind, url, posterUrl, seconds }): PostMediaItem[] => {
      if (!url) return [];
      if (kind === 'photo') return [{ kind, uri: url }];
      return [{ kind, uri: url, poster: posterUrl, seconds }];
    }),
    likes: { count: update.likeCount, mine: update.likedByMe },
    comments: update.commentCount,
  };
}

/** Only the posts one trainer account made, newest first as given. */
export function postsBy(posts: readonly FeedPost[], authorId: string): FeedPost[] {
  return posts.filter((post) => post.author.id === authorId);
}

/**
 * The trainers to tick in the Filter sheet, A to Z: every trainer account, also one whose updates are
 * all older than the ones loaded, and whoever posted while that list is not there.
 */
export function trainersToTick(
  posts: readonly FeedPost[],
  accounts: readonly PostAuthor[] = [],
): PostAuthor[] {
  const authors = posts.map((post) => post.author);
  const trainers = new Map([...authors, ...accounts].map((one) => [one.id, one]));
  return [...trainers.values()]
    .map(({ id, name, photoUrl }) => ({ id, name, photoUrl }))
    .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}

/** The feed from our server as posts, or nothing while it has not loaded. */
export function useFeedPosts() {
  const feed = useFeed();
  const posts = useMemo(() => feed.updates?.map(toFeedPost), [feed.updates]);
  return { ...feed, posts };
}

/** One trainer account's updates from our server as posts, for their profile; nothing while loading. */
export function useTrainerPosts(trainerId: string) {
  const { updates, ...state } = useTrainerUpdates(trainerId);
  const posts = useMemo(() => updates?.map(toFeedPost), [updates]);
  return { ...state, posts };
}
