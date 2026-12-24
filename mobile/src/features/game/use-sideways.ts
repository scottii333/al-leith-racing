import { useIsFocused, useNavigation } from 'expo-router';
import { useEffect, useEffectEvent, useState } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

import { useAppCovered } from '@/features/launch/app-lock';
import { turnSideways } from '@/hooks/use-orientation-lock';

/** The game's dark screen has covered the page under it by then. */
const FADE_MS = 300;
/** Long enough for the phone's own turn; after this the app goes on even if the phone did not turn. */
const TURN_MS = 900;
/** The new size arrives when a turn starts; this lets the turn finish out of sight. */
const SETTLE_MS = 400;

/**
 * Turns the phone sideways once while the game is open, and upright once when it closes or the
 * unlock screen covers it. Both turns happen on a dark screen, so nothing is seen turning.
 */
export function useSideways(back: () => void): { shown: boolean; leave: () => void } {
  const navigation = useNavigation();
  const { width, height } = useWindowDimensions();
  const covered = useAppCovered();
  const [leaving, setLeaving] = useState(false);
  const [waited, setWaited] = useState(false);
  const wanted = useIsFocused() && !covered && !leaving;
  const sideways = width > height;

  useEffect(() => {
    const dark = wanted ? FADE_MS : 0;
    const turn = setTimeout(() => turnSideways(wanted, navigation), dark);
    const wait = setTimeout(() => setWaited(true), dark + TURN_MS);
    return () => {
      clearTimeout(turn);
      clearTimeout(wait);
      setWaited(false);
    };
  }, [navigation, wanted]);

  // Android stays sideways when the screen goes without its X; an iPhone turns back by itself.
  useEffect(
    () => () => {
      if (Platform.OS === 'android') turnSideways(false, navigation);
    },
    [navigation],
  );

  const goBack = useEffectEvent(back);
  useEffect(() => {
    if (!leaving) return undefined;
    const timer = setTimeout(goBack, sideways ? TURN_MS : SETTLE_MS);
    return () => clearTimeout(timer);
  }, [leaving, sideways]);

  return { shown: wanted && (sideways || waited), leave: () => setLeaving(true) };
}
