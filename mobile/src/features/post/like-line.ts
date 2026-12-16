import type { PostLikes } from '@/features/members/feed-post';
import type { Person } from '@/lib/person';

/**
 * What the likes line and the Likes sheet say: the person's own name with how many others, or only
 * how many. Our server sends the count, not who the others are, so no other name can be shown.
 */
export type LikeLine =
  { kind: 'mine'; me: Person; others: number } | { kind: 'count'; count: number };

/** The likes line for this person, or nothing while nobody likes the post. */
export function likeLine({ count, mine }: PostLikes, me: Person | undefined): LikeLine | undefined {
  if (mine && me) return { kind: 'mine', me, others: Math.max(0, count - 1) };
  const others = Math.max(0, mine ? count - 1 : count);
  return others > 0 ? { kind: 'count', count: others } : undefined;
}
