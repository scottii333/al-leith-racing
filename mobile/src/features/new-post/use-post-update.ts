import { useRef } from 'react';
import { Alert } from 'react-native';

import { useTranslation } from '@/i18n';
import { type Draft, usePostUpdateAndRefresh } from '@/lib/post-update';
import { newClientId } from '@/lib/new-id';
import { showToast } from '@/lib/toast';

import { problemWords } from './problem-words';

/**
 * Posts the update and, once it is made, closes the page with a toast. A failure keeps everything
 * the member chose; a retry of the same choice keeps one send id, so it is not made twice.
 */
export function usePostUpdate(onPosted: () => void) {
  const send = usePostUpdateAndRefresh();
  const { t } = useTranslation();
  const attempt = useRef<{ id: string; draft: string }>(undefined);

  const post = async (draft: Draft) => {
    const same = JSON.stringify(draft);
    if (attempt.current?.draft !== same) attempt.current = { id: newClientId(), draft: same };
    const result = await send({ ...draft, clientId: attempt.current.id });
    if (typeof result === 'string') {
      const words = problemWords(result);
      Alert.alert(t('newPost.postFailed'), words ? t(words) : undefined, [
        { text: t('newPost.ok') },
      ]);
      return;
    }
    showToast(t('newPost.posted'));
    onPosted();
  };

  return { post };
}
