import type { FeedPost, PostAuthor } from '@/features/members/feed-post';
import type { ServerHorse } from '@/lib/api/horses';
import type { LoadState } from '@/lib/api/load-state';
import { accountIdOf } from '@/lib/api/members';
import { mayView, type Session } from '@/lib/session';

import { findAccount } from './profile-data';

/** What a trainer account's profile page shows for a link's key. */
export type AccountProfileChoice =
  | { show: 'profile'; account: PostAuthor }
  | { show: 'not-found' }
  | { show: 'shimmer' | 'problem' | 'quiet' };

type AccountAsk = {
  /** The key from the link, which nobody checked yet. */
  key: unknown;
  session: Session | undefined;
  /** The feed's updates and the horses, or nothing while each loads. */
  posts: readonly FeedPost[] | undefined;
  horses: readonly ServerHorse[] | undefined;
  /** Where each of the two stands (decision 0064). */
  postState: LoadState;
  horseState: LoadState;
};

/** The wait to show while the account is not found yet: the shimmer first, then a problem. */
function waitOf(states: readonly LoadState[]): AccountProfileChoice {
  if (states.includes('shimmer')) return { show: 'shimmer' };
  return { show: states.includes('problem') ? 'problem' : 'quiet' };
}

/**
 * The account only when this person may see it (rule R3): a trainer gets "not found" for anyone
 * else, even a trainer named on a horse they share. Once both lists are in, an account in neither is "not found".
 */
export function accountProfileChoice(ask: AccountAsk): AccountProfileChoice {
  const id = accountIdOf(ask.key);
  if (!id) return { show: 'not-found' };
  const account = findAccount(id, ask.posts, ask.horses);
  if (account)
    return mayView(ask.session, [account.id])
      ? { show: 'profile', account }
      : { show: 'not-found' };
  const states = [ask.postState, ask.horseState];
  if (states.every((state) => state === 'ready')) return { show: 'not-found' };
  return waitOf(states.filter((state) => state !== 'ready'));
}
