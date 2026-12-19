import { ErrorText } from '@/components/ui/error-text';
import { SAVE_PROBLEM_WORDS } from '@/components/ui/save-problem-text';
import { useTranslation } from '@/i18n';

import type { PostProblem } from './use-post-update';

/** Says why posting stopped, read aloud when it appears. Nothing when there is no problem. */
export function PostProblemText({ problem }: { problem: PostProblem | undefined }) {
  const { t } = useTranslation();
  if (!problem) return null;
  return (
    <ErrorText
      text={problem === 'upload-failed' ? t('newPost.postFailed') : t(SAVE_PROBLEM_WORDS[problem])}
    />
  );
}
