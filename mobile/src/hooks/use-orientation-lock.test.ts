import * as ScreenOrientation from 'expo-screen-orientation';
import { Platform } from 'react-native';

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
  const screen = { setOptions: jest.fn() };
  const phone = Platform.OS;

  beforeEach(() => jest.clearAllMocks());
  afterEach(() => {
    Platform.OS = phone;
  });

  it('asks an iPhone once, through the screen, and never through the lock', () => {
    Platform.OS = 'ios';
    turnSideways(true, screen);
    turnSideways(false, screen);
    expect(screen.setOptions.mock.calls).toEqual([
      [{ orientation: 'landscape' }],
      [{ orientation: 'portrait_up' }],
    ]);
    expect(ScreenOrientation.lockAsync).not.toHaveBeenCalled();
  });

  it('asks an Android phone once, through the lock', () => {
    Platform.OS = 'android';
    turnSideways(true, screen);
    turnSideways(false, screen);
    expect(jest.mocked(ScreenOrientation.lockAsync).mock.calls).toEqual([
      ['LANDSCAPE'],
      ['PORTRAIT_UP'],
    ]);
    expect(screen.setOptions).not.toHaveBeenCalled();
  });

  it('lets the game open when the phone refuses to turn', async () => {
    Platform.OS = 'android';
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    jest.mocked(ScreenOrientation.lockAsync).mockRejectedValueOnce(new Error('refused'));
    turnSideways(true, screen);
    await Promise.resolve();
    await Promise.resolve();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
