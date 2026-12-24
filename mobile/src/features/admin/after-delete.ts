import type { DeleteAccountAnswer } from '@/lib/auth';

type Steps = {
  /** Closes the pages and says "Account deleted". */
  leave: () => void;
  /** Takes the person out of the lists saved on this phone. */
  forget: () => void;
  /** Asks our server again for everything on screen. */
  reload: () => void;
};

/** After these the account may be gone although nobody could say so, so the lists are asked again. */
const MAY_BE_GONE: readonly DeleteAccountAnswer[] = ['network', 'unavailable'];

/**
 * What the page does after the answer: only a deletion leaves. It leaves before the lists change, so
 * the account's page never flashes "not found".
 */
export function afterDelete(answer: DeleteAccountAnswer, { leave, forget, reload }: Steps): void {
  if (answer === 'deleted') {
    leave();
    forget();
    reload();
  } else if (MAY_BE_GONE.includes(answer)) reload();
}
