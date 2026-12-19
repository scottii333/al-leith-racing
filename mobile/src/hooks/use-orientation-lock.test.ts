import * as ScreenOrientation from 'expo-screen-orientation';

import { allowRotationForVideo } from './use-orientation-lock';

jest.mock('expo-screen-orientation', () => ({
  OrientationLock: { PORTRAIT_UP: 'PORTRAIT_UP' },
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
