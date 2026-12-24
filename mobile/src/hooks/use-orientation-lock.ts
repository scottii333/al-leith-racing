import * as ScreenOrientation from 'expo-screen-orientation';
import { useEffect } from 'react';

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

/** The game is played sideways, either way up (decision 0118). It is still playable when the phone refuses to turn. */
export async function turnSideways(sideways: boolean): Promise<void> {
  const lock = sideways ? ScreenOrientation.OrientationLock.LANDSCAPE : UPRIGHT;
  try {
    await ScreenOrientation.lockAsync(lock);
  } catch (error) {
    console.warn('Could not turn the screen', error);
  }
}
