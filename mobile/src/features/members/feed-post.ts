import { useMemo } from 'react';

import { type ServerUpdate, useFeed, useTrainerUpdates } from '@/lib/api/updates';

/** One video of a post, with a still to show before it plays and its length in seconds when known. */
export type PostMediaItem = { kind: 'video'; uri: string; poster?: string; seconds?: number };

/** How many members like an update and whether the signed-in person is one of them, from our server. */
export type PostLikes = { count: number; mine: boolean };

/** The trainer who posted: their account (decision 0063), never a Team page trainer. */
export type PostAuthor = { id: string; name: string };

/**
 * One update in the members' feed: the trainer who posted it, which of their horses it is about,
 * and its videos. Updates are videos only (decision 0027).
 */
export type FeedPost = {
  /** The update's id on our server. */
  key: string;
  /** When it was posted, as an ISO date and time. */
  createdAt: string;
  author: PostAuthor;
  horse: string;
  /** The videos that can play, in order; none while a new upload is still being prepared. */
  media: PostMediaItem[];
  likes: PostLikes;
};

/** A server update in the shape the post card draws. */
export function toFeedPost(update: ServerUpdate): FeedPost {
  return {
    key: update.id,
    createdAt: update.createdAt,
    author: update.trainer,
    horse: update.horse,
    media: update.videos.map((video) => ({
      kind: 'video',
      uri: video.url,
      poster: video.posterUrl,
      seconds: video.seconds,
    })),
    likes: { count: update.likeCount, mine: update.likedByMe },
  };
}

/**
 * How many people other than the signed-in person like the post. Our server sends the count, not
 * who they are, so only the person's own name can be shown.
 */
export function otherLikes({ count, mine }: PostLikes): number {
  return Math.max(0, mine ? count - 1 : count);
}

/** Only the posts one trainer account made, newest first as given. */
export function postsBy(posts: readonly FeedPost[], authorId: string): FeedPost[] {
  return posts.filter((post) => post.author.id === authorId);
}

/** The trainer accounts that posted these updates, A to Z, for the Filter sheet. */
export function authorsOf(posts: readonly FeedPost[]): PostAuthor[] {
  const names = new Map(posts.map((post) => [post.author.id, post.author.name]));
  return [...names]
    .map(([id, name]) => ({ id, name }))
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
