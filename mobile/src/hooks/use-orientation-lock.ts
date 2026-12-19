import * as ScreenOrientation from 'expo-screen-orientation';
import { useEffect } from 'react';

/** Keeps the phone upright (decision 0082). */
export function useOrientationLock() {
  useEffect(() => {
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch((error) => {
      console.warn('Could not lock the screen to portrait', error);
    });
  }, []);
}

/**
 * A full-screen video may turn sideways on a phone (decision 0030). Call with true when it opens
 * and false when it closes: phones then go back upright.
 */
export function allowRotationForVideo(allow: boolean) {
  const change = allow
    ? ScreenOrientation.unlockAsync()
    : ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
  change.catch((error) => console.warn('Could not change the screen rotation', error));
}
