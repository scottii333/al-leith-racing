import type { NativeStackNavigationOptions } from 'expo-router';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useEffect } from 'react';
import { Platform } from 'react-native';

const UPRIGHT = ScreenOrientation.OrientationLock.PORTRAIT_UP;

/** Keeps the phone upright (decision 0082). */
export function useOrientationLock() {
  useEffect(() => {
    ScreenOrientation.lockAsync(UPRIGHT).catch((error) => {
      console.warn('Could not lock the screen to portrait', error);
    });
  }, []);
}

/**
 * A full-screen video may turn sideways on a phone (decision 0030). Call with true when it opens
 * and false when it closes: phones then go back upright.
 */
export function allowRotationForVideo(allow: boolean) {
  const change = allow ? ScreenOrientation.unlockAsync() : ScreenOrientation.lockAsync(UPRIGHT);
  change.catch((error) => console.warn('Could not change the screen rotation', error));
}

type TurningScreen = {
  setOptions: (options: Pick<NativeStackNavigationOptions, 'orientation'>) => void;
};

/**
 * The game is played sideways, either way up (decision 0118). The iPhone asks through the screen's
 * own setting, because one lock request turns an iPhone with iOS 27 three times.
 */
export function turnSideways(sideways: boolean, screen: TurningScreen) {
  if (Platform.OS === 'ios') {
    screen.setOptions({ orientation: sideways ? 'landscape' : 'portrait_up' });
    return;
  }
  const lock = sideways ? ScreenOrientation.OrientationLock.LANDSCAPE : UPRIGHT;
  // The game is still playable when the phone refuses to turn.
  ScreenOrientation.lockAsync(lock).catch((error) => {
    console.warn('Could not turn the screen', error);
  });
}
