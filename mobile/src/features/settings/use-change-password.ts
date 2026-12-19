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
type Alerted = Extract<ChangeOutcome, { kind: 'alert' | 'signed-out' }>;

/** A busy, lost or unavailable service says so; an ended pass signs out when OK is tapped. */
function showAlert(outcome: Alerted, t: Translate, router: Router) {
  const title = t('password.cantChange');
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

type LeaveProps = { saving: boolean; changed: boolean; settings: Href };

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
  const [changed, setChanged] = useState(false);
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
    if (outcome.kind === 'field') setProblem(outcome.problem);
    if (outcome.kind === 'alert' || outcome.kind === 'signed-out') showAlert(outcome, t, router);
    if (outcome.kind === 'changed') {
      setCurrent('');
      setNext('');
      setRepeat('');
      setChanged(true);
    }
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
