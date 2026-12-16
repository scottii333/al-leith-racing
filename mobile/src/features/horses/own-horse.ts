import type { ServerHorse } from '@/lib/api/horses';

/** What the horse page shows for a link's key. */
export type OwnHorseView =
  { show: 'page'; horse: ServerHorse } | { show: 'not-found' | 'shimmer' | 'problem' | 'quiet' };

type OwnHorseAsk = {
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
export function ownHorseView({ horses, key, slow, failed }: OwnHorseAsk): OwnHorseView {
  if (slow) return { show: 'shimmer' };
  if (horses !== undefined) {
    const horse = horses.find((own) => own.key === key);
    return horse ? { show: 'page', horse } : { show: 'not-found' };
  }
  return { show: failed ? 'problem' : 'quiet' };
}
