import type { LoadState } from '@/lib/api/load-state';
import { accountIdOf } from '@/lib/api/members';
import type { TrainerAccount } from '@/lib/api/trainer-accounts';
import { ownTrainerId, type Session } from '@/lib/session';

/** What a trainer account's profile page shows for a link's key. */
export type AccountProfileChoice =
  | { show: 'profile'; account: TrainerAccount }
  | { show: 'not-found' }
  | { show: 'shimmer' | 'problem' | 'quiet' };

type AccountAsk = {
  /** The key from the link, which nobody checked yet. */
  key: unknown;
  session: Session | undefined;
  /** The signed-in person's own name, for a trainer opening their own profile. */
  ownName: string;
  /** The trainer accounts from our server (owners and the admin only), or nothing while they load. */
  trainers: readonly TrainerAccount[] | undefined;
  /** Where that list stands (decision 0064). */
  trainerState: LoadState;
};

/**
 * Only a trainer account has a profile in the members' area, never a Team page trainer (decision
 * 0063). A trainer sees only their own (rule R3); owners and the admin see any account in the list.
 */
export function accountProfileChoice(ask: AccountAsk): AccountProfileChoice {
  const id = accountIdOf(ask.key);
  if (!id || !ask.session) return { show: 'not-found' };
  const own = ownTrainerId(ask.session);
  if (own !== undefined) {
    return id === own
      ? { show: 'profile', account: { id, name: ask.ownName, photoUrl: ask.session.photoUrl } }
      : { show: 'not-found' };
  }
  const account = ask.trainers?.find((trainer) => trainer.id === id);
  if (account) return { show: 'profile', account };
  return ask.trainerState === 'ready' ? { show: 'not-found' } : { show: ask.trainerState };
}
