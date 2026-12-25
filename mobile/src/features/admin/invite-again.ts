import { Alert } from 'react-native';

import type { MessageKey, useTranslation } from '@/i18n';
import type { InviteAgainProblem, InviteAgainResult } from '@/lib/api/invite-again';
import type { Account } from '@/lib/api/members';
import { showToast } from '@/lib/toast';

type T = ReturnType<typeof useTranslation>['t'];

/** The words for every answer that sent nothing; most are the ones Invite a member uses. */
export const PROBLEM_WORDS: Record<InviteAgainProblem, MessageKey> = {
  'signed-in': 'admin.inviteAgain.signedIn',
  'not-found': 'admin.detail.alreadyGone',
  'signed-out': 'admin.inviteSheet.errors.signedOut',
  refused: 'admin.inviteSheet.errors.refused',
  network: 'admin.inviteSheet.errors.network',
  unavailable: 'admin.inviteSheet.errors.unavailable',
};

/** A new password ends the one in the first email, so the admin is asked first. */
function confirmSend(t: T, { fullName, email }: Account): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      t('admin.inviteAgain.ask', { email: email ?? fullName }),
      t('admin.inviteAgain.text', { name: fullName }),
      [
        { text: t('admin.cancel'), style: 'cancel', onPress: () => resolve(false) },
        { text: t('admin.inviteSheet.send'), onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

/** Asks first, sends the invite again, then says how it went. */
export async function askInviteAgain(
  t: T,
  member: Account,
  send: (id: string) => Promise<InviteAgainResult>,
): Promise<void> {
  if (!(await confirmSend(t, member))) return;
  const result = await send(member.id);
  if (result === 'sent') return showToast(t('admin.inviteAgain.sent'));
  Alert.alert(t(PROBLEM_WORDS[result]), undefined, [{ text: t('admin.ok') }]);
}
