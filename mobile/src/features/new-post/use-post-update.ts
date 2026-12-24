import { usePreventRemove } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert } from 'react-native';

import { askLeave } from '@/hooks/ask-leave';
import { usePageOpen } from '@/hooks/use-close-page';
import { useTranslation } from '@/i18n';
import { type Draft, usePostUpdateAndRefresh } from '@/lib/post-update';
import { newClientId } from '@/lib/new-id';
import { showToast } from '@/lib/toast';

import { problemWords } from './problem-words';

/**
 * Posts the update and closes the page with a toast; a failure keeps what the member chose, and a
 * retry keeps one send id. Back while the files go up asks first, and a Leave lets the upload finish.
 */
export function usePostUpdate(onPosted: () => void) {
  const send = usePostUpdateAndRefresh();
  const { t } = useTranslation();
  const attempt = useRef<{ id: string; draft: string }>(undefined);
  const [sending, setSending] = useState(false);
  const stillOpen = usePageOpen();
  const allowLeaving = usePreventRemove(sending, ({ repeat }) =>
    askLeave(t, 'newPost.leaveTitle', () => {
      // The update may have been posted while the question was up; Back would then close another page.
      if (!stillOpen()) return;
      setSending(false);
      repeat();
    }),
  );

  const sendDraft = async (draft: Draft) => {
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
    // After a Leave the page is already gone, and closing it again does nothing.
    allowLeaving();
    onPosted();
  };

  const post = async (draft: Draft) => {
    setSending(true);
    try {
      await sendDraft(draft);
    } finally {
      setSending(false);
    }
  };

  return { post };
}
