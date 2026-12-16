import { Alert } from 'react-native';

import type { useTranslation } from '@/i18n';
import { inviteMember, type InviteDetails, type InviteResult } from '@/lib/api/invite-member';

import { tidyName, type InviteForm } from './member-input';

type T = ReturnType<typeof useTranslation>['t'];

/** The form as our API takes it. Call only after `checkInvite` found no problem. */
export function detailsOf(form: InviteForm): InviteDetails {
  return { role: form.role, fullName: tidyName(form.name), email: form.email.trim() };
}

/** Which words explain a failed invite. */
export function failureKey(result: Exclude<InviteResult, 'sent'>) {
  const keys = {
    taken: 'admin.inviteSheet.errors.taken',
    'signed-out': 'admin.serverErrors.signedOut',
    refused: 'admin.inviteSheet.errors.refused',
    network: 'admin.serverErrors.network',
    unavailable: 'admin.serverErrors.unavailable',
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

type Invite = (details: InviteDetails) => Promise<InviteResult>;

/** Asks first, sends, then says how it went; `done` runs only after a sent invite. */
export async function sendInvite(
  t: T,
  form: InviteForm,
  done: () => void,
  invite: Invite = inviteMember,
): Promise<void> {
  const details = detailsOf(form);
  if (!(await confirmSend(t, details))) return;
  const result = await invite(details);
  if (result === 'sent') {
    Alert.alert(
      t('admin.inviteSheet.sent', { email: details.email }),
      t('admin.inviteSheet.sentNote'),
      [{ text: t('admin.ok'), onPress: done }],
    );
    return;
  }
  Alert.alert(t(failureKey(result)), undefined, [{ text: t('admin.ok') }]);
}
