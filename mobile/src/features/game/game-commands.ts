import type { EdgeInsets } from 'react-native-safe-area-context';

/** Android's Back takes one step back in the game; before the game has started, it closes it. */
export const STEP_BACK = `if (window.alrGame) window.alrGame.back(); else window.ReactNativeWebView.postMessage('{"type":"close"}'); true;`;

/** Pauses the race and its sound while the app is not in front. */
export function awayCommand(away: boolean): string {
  return `window.alrGame?.away(${away}); true;`;
}

/** Tells the game how much room the camera notch and the phone's own bar take. */
export function roomCommand({ top, right, bottom, left }: EdgeInsets): string {
  const sizes = [top, right, bottom, left].map((side) => Math.max(0, Math.round(side)));
  return `window.alrGame?.room(${sizes.join(', ')}); true;`;
}
