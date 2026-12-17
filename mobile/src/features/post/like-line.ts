import type { PostLikes } from '@/features/members/feed-post';
import type { Person } from '@/lib/person';

/**
 * What the likes line under an update says: the person's own name with how many others, or only how
 * many. The feed carries only the count; the Likes sheet asks our server for every name.
 */
export type LikeLine =
  { kind: 'mine'; me: Person; others: number } | { kind: 'count'; count: number };

/** The likes line for this person, or nothing while nobody likes the post. */
export function likeLine({ count, mine }: PostLikes, me: Person | undefined): LikeLine | undefined {
  if (mine && me) return { kind: 'mine', me, others: Math.max(0, count - 1) };
  const others = Math.max(0, mine ? count - 1 : count);
  return others > 0 ? { kind: 'count', count: others } : undefined;
}
