import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { useWindowDimensions } from 'react-native';

import { useAppCovered } from '@/features/launch/app-lock';
import { turnSideways } from '@/hooks/use-orientation-lock';

/** Long enough for the phone's own turn; after this the game shows even if the phone did not turn. */
const TURN_MS = 900;

/**
 * Turns the phone sideways while the game is open, and upright again when it closes or the unlock
 * screen covers it. True once the turn is over, so the game is never seen mid-turn.
 */
export function useSideways(): boolean {
  const { width, height } = useWindowDimensions();
  const covered = useAppCovered();
  const wanted = useIsFocused() && !covered;
  const [waited, setWaited] = useState(false);

  useEffect(() => {
    if (!wanted) return undefined;
    void turnSideways(true);
    const timer = setTimeout(() => setWaited(true), TURN_MS);
    return () => {
      clearTimeout(timer);
      setWaited(false);
      void turnSideways(false);
    };
  }, [wanted]);

  return wanted && (width > height || waited);
}
