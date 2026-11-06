import { useRouter } from 'expo-router';
import { useCallback } from 'react';

import type { WinKey } from '@/lib/data/wins';

/** Opens a win's race report on top of the tabs. */
export function useOpenWin() {
  const router = useRouter();
  return useCallback(
    (key: WinKey) => router.push({ pathname: '/win/[key]', params: { key } }),
    [router],
  );
}
