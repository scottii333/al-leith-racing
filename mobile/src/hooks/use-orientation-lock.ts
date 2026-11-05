import * as Device from 'expo-device';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useEffect } from 'react';
import { Platform } from 'react-native';

const FREE_TO_ROTATE = [Device.DeviceType.TABLET, Device.DeviceType.DESKTOP, Device.DeviceType.TV];

/** Phones stay upright. Only devices known to be big (tablets and larger) may rotate. */
export function shouldLockToPortrait(deviceType: Device.DeviceType | null): boolean {
  return deviceType === null || !FREE_TO_ROTATE.includes(deviceType);
}

/** Keeps phones in portrait and lets tablets turn to any direction. */
export function useOrientationLock() {
  useEffect(() => {
    if (Platform.OS === 'web' || !shouldLockToPortrait(Device.deviceType)) return;
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch((error) => {
      console.warn('Could not lock the screen to portrait', error);
    });
  }, []);
}
