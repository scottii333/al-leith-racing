import { useTranslation } from '@/i18n';

import { type WinErrors, winErrorWords, type WinTextField } from './win-form';

/** The words under one box, or nothing when it has no problem. */
export function useProblem(errors: WinErrors) {
  const { t } = useTranslation();
  return (field: WinTextField) => {
    const error = errors[field];
    return error ? t(winErrorWords(error)) : undefined;
  };
}
