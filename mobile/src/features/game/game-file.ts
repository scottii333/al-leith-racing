import { Asset } from 'expo-asset';

import racePage from '@/assets/game/race-game.html';

/** Where the game's one file sits on this phone. It ships with the app, so no internet is needed. */
export async function gameFile(): Promise<string> {
  const page = Asset.fromModule(racePage);
  // Android keeps shipped files packed away; the web view can only open an unpacked copy.
  await page.downloadAsync();
  if (!page.localUri) throw new Error('The game is not on this phone');
  return page.localUri;
}
