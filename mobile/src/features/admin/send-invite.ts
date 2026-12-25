import { Alert } from 'react-native';

import type { useTranslation } from '@/i18n';
import { inviteMember, type InviteDetails, type InviteResult } from '@/lib/api/invite-member';

import { tidyName, type InviteForm } from './member-input';

type T = ReturnType<typeof useTranslation>['t'];

/** The form as our API takes it. Call only after `checkInvite` found no problem. */
export function detailsOf(form: InviteForm): InviteDetails {
  return {
    role: form.role,
    fullName: tidyName(form.name),
    email: form.email.trim(),
    ...(form.isReview && { isReview: true }),
  };
}

/** Which words explain a failed invite. */
export function failureKey(result: Exclude<InviteResult, 'sent' | 'not-review'>) {
  const keys = {
    taken: 'taken',
    'signed-out': 'signedOut',
    refused: 'refused',
    network: 'network',
    unavailable: 'unavailable',
  } as const;
  return keys[result];
}

/** Who joins as what; a review account is named too, as nobody can change that later. */
function confirmNote(t: T, details: InviteDetails): string {
  const note = t('admin.inviteSheet.confirmNote', {
    name: details.fullName,
    role: t(`members.roles.${details.role}`),
  });
  return details.isReview ? `${note}\n\n${t('admin.inviteSheet.confirmReview')}` : note;
}

/** A typo would invite a stranger with a member's access, so the admin sees the email once more. */
function confirmSend(t: T, details: InviteDetails): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      t('admin.inviteSheet.confirm', { email: details.email }),
      confirmNote(t, details),
      [
        { text: t('admin.cancel'), style: 'cancel', onPress: () => resolve(false) },
        { text: t('admin.inviteSheet.send'), onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

type Invite = (details: InviteDetails) => Promise<InviteResult>;

/** What to say about an account that was made: normally "Invite sent", or that it must be deleted. */
function madeWords(t: T, result: 'sent' | 'not-review', email: string): [string, string] {
  return result === 'sent'
    ? [t('admin.inviteSheet.sent', { email }), t('admin.inviteSheet.sentNote')]
    : [t('admin.inviteSheet.notReview'), t('admin.inviteSheet.notReviewNote', { email })];
}

/** Asks first, sends, then says how it went; `done` runs only when an account was made. */
export async function sendInvite(
  t: T,
  form: InviteForm,
  done: () => void,
  invite: Invite = inviteMember,
): Promise<void> {
  const details = detailsOf(form);
  if (!(await confirmSend(t, details))) return;
  const result = await invite(details);
  if (result === 'sent' || result === 'not-review') {
    Alert.alert(...madeWords(t, result, details.email), [{ text: t('admin.ok'), onPress: done }]);
    return;
  }
  Alert.alert(t(`admin.inviteSheet.errors.${failureKey(result)}`), undefined, [
    { text: t('admin.ok') },
  ]);
}
