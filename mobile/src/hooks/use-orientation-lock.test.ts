import { DeviceType } from 'expo-device';

import { shouldLockToPortrait } from './use-orientation-lock';

describe('shouldLockToPortrait', () => {
  it('keeps phones upright', () => {
    expect(shouldLockToPortrait(DeviceType.PHONE)).toBe(true);
  });

  it('lets tablets rotate', () => {
    expect(shouldLockToPortrait(DeviceType.TABLET)).toBe(false);
  });

  it('lets desktop and TV screens rotate too', () => {
    expect(shouldLockToPortrait(DeviceType.DESKTOP)).toBe(false);
    expect(shouldLockToPortrait(DeviceType.TV)).toBe(false);
  });

  it('keeps upright when the device type is not known, because a phone is the safer guess', () => {
    expect(shouldLockToPortrait(DeviceType.UNKNOWN)).toBe(true);
    expect(shouldLockToPortrait(null)).toBe(true);
  });
});
