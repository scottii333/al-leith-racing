import type { ServerHorse } from '@/lib/api/horses';
import type { StableHorse } from '@/lib/data/stable-horses';

/** What the horse page shows for a link's key. */
export type HorseView =
  { show: 'page'; horse: ServerHorse } | { show: 'not-found' | 'shimmer' | 'problem' | 'quiet' };

type HorseAsk = {
  /** The horses our server lets this person see, or nothing while they load. */
  horses: readonly ServerHorse[] | undefined;
  /** The key from the link, which nobody checked yet. */
  key: string | undefined;
  slow: boolean;
  failed: boolean;
};

/**
 * Looks for the horse only among those our server sent, so for a trainer another trainer's horse,
 * or a made-up key, is "not found" (rule R3). The shimmer keeps its minimum time (decision 0064).
 */
export function horseView({ horses, key, slow, failed }: HorseAsk): HorseView {
  if (slow) return { show: 'shimmer' };
  if (horses !== undefined) {
    const horse = horses.find((own) => own.key === key);
    return horse ? { show: 'page', horse } : { show: 'not-found' };
  }
  return { show: failed ? 'problem' : 'quiet' };
}

/** What the horse page draws: a horse, "not found", or the wait and its problem. */
export type HorsePageChoice<Horse> =
  | { show: 'horse'; horse: Horse }
  | { show: 'not-found' }
  | { show: 'shimmer' | 'problem' | 'quiet' };

/**
 * Our server's horse first. Only owners and the admin pass a `listed` horse (the Trainers tab's
 * sample horses), and it shows only once our server has said it does not know the key or could not answer.
 */
export function horsePageChoice<Horse>(
  view: HorseView,
  serverHorse: Horse | undefined,
  listed: StableHorse | undefined,
): HorsePageChoice<Horse | StableHorse> {
  if (serverHorse) return { show: 'horse', horse: serverHorse };
  if (listed && (view.show === 'not-found' || view.show === 'problem')) {
    return { show: 'horse', horse: listed };
  }
  if (view.show === 'not-found') return { show: 'not-found' };
  return { show: view.show === 'page' ? 'quiet' : view.show };
}
