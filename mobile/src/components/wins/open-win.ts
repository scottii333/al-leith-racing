import { useCallback } from 'react';

import { useOpenScreen } from '@/hooks/use-open-screen';
import type { WinKey } from '@/lib/data/wins';

/** Opens a win's race report on top of the tabs. */
export function useOpenWin() {
  const openScreen = useOpenScreen();
  return useCallback(
    (key: WinKey) => openScreen({ pathname: '/win/[key]', params: { key } }),
    [openScreen],
  );
}
