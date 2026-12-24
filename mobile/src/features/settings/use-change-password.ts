import { type Href, usePreventRemove, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

import { useTranslation } from '@/i18n';
import { changePassword, signOut } from '@/lib/auth';
import { showToast } from '@/lib/toast';

import { type ChangeOutcome, changeOutcome, type ChangeProblem } from './change-password-outcome';
import { checkPasswordChange } from './password-check';

type Translate = ReturnType<typeof useTranslation>['t'];
type Router = ReturnType<typeof useRouter>;
type Alerted = Exclude<ChangeOutcome, { kind: 'changed' | 'field' }>;
type Changed = Extract<ChangeOutcome, { kind: 'changed' }>;

/** A busy, lost or unavailable service says so; an ended pass signs out when OK is tapped. */
function showAlert(outcome: Alerted, t: Translate, router: Router) {
  const title = t('password.cantChange');
  if (outcome.kind === 'alert') return Alert.alert(title, t(outcome.text));
  const leave = {
    text: t('newPost.ok'),
    onPress: () => {
      router.replace('/home');
      void signOut();
    },
  };
  // The password is new here, only this phone's sign-in after it did not work.
  if (outcome.kind === 'sign-in-again')
    Alert.alert(t('forgotPassword.changed'), undefined, [leave]);
  else Alert.alert(title, t('saveProblem.signedOut'), [leave]);
}

type LeaveProps = { saving: boolean; changed: Changed | undefined; settings: Href };

/** Holds Back while saving, then leaves for Settings in a later render, once Back is no longer held. */
function useLeaveWhenChanged({ saving, changed, settings }: LeaveProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const allowLeaving = usePreventRemove(saving, () => {});
  useEffect(() => {
    if (!changed) return;
    allowLeaving();
    router.dismissTo(settings);
    showToast(t('password.changed'));
    if (changed.note) Alert.alert(t('password.changed'), t(changed.note));
  }, [changed, allowLeaving, router, settings, t]);
}

/**
 * The Change password form's state and Save. The passwords live only in this state and are cleared
 * when the change went through; Back is held while Cognito answers, so the answer is never missed.
 */
export function useChangePassword(settings: Href) {
  const { t } = useTranslation();
  const router = useRouter();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [problem, setProblem] = useState<ChangeProblem>();
  const [saving, setSaving] = useState(false);
  const [changed, setChanged] = useState<Changed>();
  useLeaveWhenChanged({ saving, changed, settings });

  const save = async () => {
    const found = checkPasswordChange({ current, next, repeat });
    setProblem(found);
    if (found) return;
    setSaving(true);
    const outcome = changeOutcome(
      await changePassword(current, next).catch(() => 'unavailable' as const),
    );
    setSaving(false);
    if (outcome.kind === 'field') return setProblem(outcome.problem);
    if (outcome.kind !== 'changed') return showAlert(outcome, t, router);
    setCurrent('');
    setNext('');
    setRepeat('');
    setChanged(outcome);
  };

  const changeCurrent = (text: string) => {
    setCurrent(text);
    if (problem === 'wrongCurrent') setProblem(undefined);
  };

  return {
    values: { current, next, repeat },
    setters: { current: changeCurrent, next: setNext, repeat: setRepeat },
    problem,
    saving,
    save,
  };
}
