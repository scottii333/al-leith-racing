import { usePreventRemove, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { useTranslation } from '@/i18n';
import { type DeleteAccountAnswer, signOut } from '@/lib/auth';

import { type DeleteOutcome, deleteOutcome, type DeleteProblem } from './delete-account-outcome';

type Translate = ReturnType<typeof useTranslation>['t'];
type Router = ReturnType<typeof useRouter>;

/** Says why nothing was deleted; an ended sign-in leaves for the public Home when OK is tapped. */
function showAlert(
  outcome: Extract<DeleteOutcome, { kind: 'alert' | 'signed-out' }>,
  t: Translate,
  router: Router,
) {
  const title = t('deleteAccount.cantDelete');
  if (outcome.kind === 'alert') return Alert.alert(title, t(outcome.text));
  Alert.alert(title, t('saveProblem.signedOut'), [
    {
      text: t('newPost.ok'),
      onPress: () => {
        router.replace('/home');
        void signOut();
      },
    },
  ]);
}

/**
 * Deletes with the password typed. `letGo` ends the hold on Back at once, for a page that closes
 * itself before this answers.
 */
type Send = (password: string, letGo: () => void) => Promise<DeleteAccountAnswer>;

/**
 * The state and button of a Delete account form, the person's own or a member's. The password lives
 * only in this state, and Back is held while our server answers.
 */
export function useDeleteForm(send: Send) {
  const { t } = useTranslation();
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<DeleteProblem>();
  const [deleting, setDeleting] = useState(false);
  const endHold = usePreventRemove(deleting, () => {});
  const letGo = () => {
    setDeleting(false);
    endHold();
  };

  const confirm = async () => {
    if (!password) return setProblem('missing');
    setProblem(undefined);
    setDeleting(true);
    const answer = await send(password, letGo).catch(() => 'unavailable' as const);
    setDeleting(false);
    const outcome = deleteOutcome(answer);
    if (outcome.kind === 'field') setProblem(outcome.problem);
    if (outcome.kind === 'alert' || outcome.kind === 'signed-out') showAlert(outcome, t, router);
    if (outcome.kind === 'deleted') setPassword('');
  };

  const change = (text: string) => {
    setPassword(text);
    if (problem) setProblem(undefined);
  };

  return { password, change, problem, deleting, confirm };
}

export type DeleteForm = ReturnType<typeof useDeleteForm>;
