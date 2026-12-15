import { Alert } from 'react-native';

import type { useTranslation } from '@/i18n';
import { inviteMember, type InviteDetails, type InviteResult } from '@/lib/api/invite-member';

import { tidyName, type InviteForm } from './member-input';

type T = ReturnType<typeof useTranslation>['t'];

/** The form as our API takes it. Call only after `checkInvite` found no problem. */
export function detailsOf(form: InviteForm): InviteDetails {
  const fullName = tidyName(form.name);
  const email = form.email.trim();
  if (form.role === 'owner') return { role: 'owner', fullName, email };
  // A trainer invite with no trainer must never go out quietly as an owner invite.
  if (!form.trainer) throw new Error('A trainer invite needs a trainer; run checkInvite first.');
  return { role: 'trainer', trainer: form.trainer, fullName, email };
}

/** Which words explain a failed invite; a trainer's 409 may be the email or the trainer. */
export function failureKey(result: Exclude<InviteResult, 'sent'>, role: InviteDetails['role']) {
  if (result === 'taken') return role === 'trainer' ? 'takenTrainer' : 'taken';
  const keys = {
    'trainer-unknown': 'trainerUnknown',
    'signed-out': 'signedOut',
    refused: 'refused',
    network: 'network',
    unavailable: 'unavailable',
  } as const;
  return keys[result];
}

/** A typo would invite a stranger with a member's access, so the admin sees the email once more. */
function confirmSend(t: T, details: InviteDetails): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      t('admin.inviteSheet.confirm', { email: details.email }),
      t('admin.inviteSheet.confirmNote', {
        name: details.fullName,
        role: t(`members.roles.${details.role}`),
      }),
      [
        { text: t('admin.cancel'), style: 'cancel', onPress: () => resolve(false) },
        { text: t('admin.inviteSheet.send'), onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

/** Asks first, sends, then says how it went; `done` runs only after a sent invite. */
export async function sendInvite(t: T, form: InviteForm, done: () => void): Promise<void> {
  const details = detailsOf(form);
  if (!(await confirmSend(t, details))) return;
  const result = await inviteMember(details);
  if (result === 'sent') {
    Alert.alert(
      t('admin.inviteSheet.sent', { email: details.email }),
      t('admin.inviteSheet.sentNote'),
      [{ text: t('admin.ok'), onPress: done }],
    );
    return;
  }
  Alert.alert(t(`admin.inviteSheet.errors.${failureKey(result, details.role)}`), undefined, [
    { text: t('admin.ok') },
  ]);
}
