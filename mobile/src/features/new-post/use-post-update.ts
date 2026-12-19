import { Alert } from 'react-native';

import { useTranslation } from '@/i18n';
import { type Draft, usePostUpdateAndRefresh } from '@/lib/post-update';
import { showToast } from '@/lib/toast';

import { problemWords } from './problem-words';

/**
 * Posts the update and, once it is made, closes the page with a toast. A failure says so in an
 * alert and keeps everything the member chose, so Post can simply be tried again.
 */
export function usePostUpdate(onPosted: () => void) {
  const send = usePostUpdateAndRefresh();
  const { t } = useTranslation();

  const post = async (draft: Draft) => {
    const result = await send(draft);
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
