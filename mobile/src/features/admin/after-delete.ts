import type { DeleteAccountAnswer } from '@/lib/auth';

type Steps = {
  /** Closes the pages and says "Account deleted". */
  leave: () => void;
  /** Asks our server again for everything on screen. */
  reload: () => void;
};

/**
 * What the page does after the answer: only a deletion leaves. It leaves before it reloads, so the
 * account's page never flashes "not found"; a lost answer reloads too, as the account may be gone.
 */
export function afterDelete(answer: DeleteAccountAnswer, { leave, reload }: Steps): void {
  if (answer === 'deleted') leave();
  if (answer === 'deleted' || answer === 'network') reload();
}
