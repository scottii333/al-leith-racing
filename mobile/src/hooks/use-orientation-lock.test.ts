import * as ScreenOrientation from 'expo-screen-orientation';

import { allowRotationForVideo, turnSideways } from './use-orientation-lock';

jest.mock('expo-screen-orientation', () => ({
  OrientationLock: { PORTRAIT_UP: 'PORTRAIT_UP', LANDSCAPE: 'LANDSCAPE' },
  lockAsync: jest.fn(() => Promise.resolve()),
  unlockAsync: jest.fn(() => Promise.resolve()),
}));

describe('allowRotationForVideo', () => {
  it('lets the phone turn sideways while a video is full screen', () => {
    allowRotationForVideo(true);
    expect(ScreenOrientation.unlockAsync).toHaveBeenCalled();
  });

  it('puts the phone upright again when the video closes', () => {
    allowRotationForVideo(false);
    expect(ScreenOrientation.lockAsync).toHaveBeenCalledWith('PORTRAIT_UP');
  });
});

describe('turnSideways', () => {
  it('turns the phone for the game and back for the app', async () => {
    await turnSideways(true);
    expect(ScreenOrientation.lockAsync).toHaveBeenLastCalledWith('LANDSCAPE');
    await turnSideways(false);
    expect(ScreenOrientation.lockAsync).toHaveBeenLastCalledWith('PORTRAIT_UP');
  });

  it('lets the game open when the phone refuses to turn', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    jest.mocked(ScreenOrientation.lockAsync).mockRejectedValueOnce(new Error('refused'));
    await expect(turnSideways(true)).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
