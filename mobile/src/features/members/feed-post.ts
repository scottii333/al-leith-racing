import { useMemo } from 'react';

import type { Feeling } from '@/lib/data/update-feelings';
import { type ServerUpdate, useFeed, useTrainerUpdates } from '@/lib/api/updates';

/** One photo or video of a post; a video has a still to show before it plays and its length when known. */
export type PostMediaItem =
  | { id: string; kind: 'photo'; uri: string }
  | { id: string; kind: 'video'; uri: string; poster?: string; seconds?: number };

/** How many members like an update and whether the signed-in person is one of them, from our server. */
export type PostLikes = { count: number; mine: boolean };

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
  /** The horse's id, which an edit sends back. */
  horseId?: string;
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
    horseId: update.horseId,
    description: update.description,
    feeling: update.feeling,
    media: update.media.map((file) =>
      file.kind === 'photo'
        ? { id: file.id, kind: 'photo', uri: file.url }
        : {
            id: file.id,
            kind: 'video',
            uri: file.url,
            poster: file.posterUrl,
            seconds: file.seconds,
          },
    ),
    likes: { count: update.likeCount, mine: update.likedByMe },
    comments: update.commentCount,
  };
}

/** Only the posts one trainer account made, newest first as given. */
export function postsBy(posts: readonly FeedPost[], authorId: string): FeedPost[] {
  return posts.filter((post) => post.author.id === authorId);
}

/** The trainer accounts that posted these updates, A to Z, for the Filter sheet. */
export function authorsOf(posts: readonly FeedPost[]): PostAuthor[] {
  const authors = new Map(posts.map((post) => [post.author.id, post.author]));
  return [...authors.values()]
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
