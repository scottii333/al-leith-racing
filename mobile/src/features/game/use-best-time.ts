import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { bestTime } from '@/features/game/best-time';
import { loadGameMemory } from '@/features/game/game-memory';

/** The best time on this phone, read again each time the page shows, so a race just finished counts. */
export function useBestTime(): string | undefined {
  const [best, setBest] = useState<string>();
  useFocusEffect(useCallback(() => setBest(bestTime(loadGameMemory())), []));
  return best;
}
