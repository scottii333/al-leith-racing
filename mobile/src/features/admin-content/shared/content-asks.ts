import { Alert } from 'react-native';

import type { MessageKey, useTranslation } from '@/i18n';
import type { ContentProblem } from '@/lib/api/admin-content-write';

import type { HideKind } from './content-kind';
import { contentProblemWords } from './content-problem';

type Translate = ReturnType<typeof useTranslation>['t'];

/** The words of an ask for hiding or bringing back: its question, what it means, and the button that says yes. */
export type AskWords = { title: string; text: string; confirm: string };

/** Which item is being hidden or brought back, and the words to say it in. A win has no name, so its question leaves it out. */
export type VisibilityAsk = {
  action: 'hide' | 'restore';
  kind: HideKind;
  name: string;
  t: Translate;
};

/** The ask before hiding or restoring one item. */
export function askWords({ action, kind, name, t }: VisibilityAsk): AskWords {
  return {
    title: t(`adminContent.${action}.${kind}.title`, { name }),
    text: t(`adminContent.${action}.${kind}.text`),
    confirm: t(`adminContent.${action}.${kind}.confirm`),
  };
}

/** Asks first, with the phone's own alert, then runs `onConfirm`; Cancel does nothing. */
export function askVisibility(ask: VisibilityAsk, onConfirm: () => void) {
  const { action, t } = ask;
  const words = askWords(ask);
  Alert.alert(words.title, words.text, [
    { text: t('admin.cancel'), style: 'cancel' },
    {
      text: words.confirm,
      style: action === 'hide' ? 'destructive' : 'default',
      onPress: onConfirm,
    },
  ]);
}

/** Asks before leaving a form that has changes; "Keep editing" stays, Discard leaves. */
export function askDiscard(t: Translate, onDiscard: () => void) {
  Alert.alert(t('adminContent.discard.title'), t('adminContent.discard.text'), [
    { text: t('adminContent.discard.keep'), style: 'cancel' },
    { text: t('adminContent.discard.confirm'), style: 'destructive', onPress: onDiscard },
  ]);
}

/** The title and words of the alert when a hide or restore did not go through. */
export function visibilityFailure(
  { action, kind, name, t }: VisibilityAsk,
  problem: ContentProblem,
): { title: string; text: string } {
  // A horse that a shown win uses is a rule, not a failure, so its alert names the horse.
  const refused = action === 'hide' && kind === 'horse' && problem === 'horse_in_use';
  const title: MessageKey = refused
    ? 'adminContent.hide.horse.refused'
    : `adminContent.${action}.${kind}.failed`;
  return { title: t(title, { name }), text: t(contentProblemWords(problem, kind)) };
}

/** Says why a hide or restore did not go through, in an alert with one OK. */
export function showVisibilityFailure(ask: VisibilityAsk, problem: ContentProblem) {
  const words = visibilityFailure(ask, problem);
  Alert.alert(words.title, words.text, [{ text: ask.t('admin.ok') }]);
}
