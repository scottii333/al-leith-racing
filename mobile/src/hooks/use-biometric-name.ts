import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { useTranslation } from '@/i18n';
import {
  type BiometricKind,
  defaultBiometricKind,
  knownBiometricKind,
  readBiometricKind,
} from '@/lib/auth/biometric-kind';

const NAME_KEY = {
  'face-id': 'biometric.faceId',
  'touch-id': 'biometric.touchId',
  fingerprint: 'biometric.fingerprint',
  face: 'biometric.face',
  'fingerprint-or-face': 'biometric.fingerprintOrFace',
} as const satisfies Record<BiometricKind, `biometric.${string}`>;

/** The word for this phone's way of unlocking ("Face ID", "Touch ID", "fingerprint"...), and the kind behind it. */
export function useBiometricName(): { name: string; kind: BiometricKind } {
  const { t } = useTranslation();
  const [kind, setKind] = useState<BiometricKind>(
    () => knownBiometricKind() ?? defaultBiometricKind(Platform.OS),
  );

  useEffect(() => {
    let current = true;
    void readBiometricKind(Platform.OS).then((value) => current && setKind(value));
    return () => {
      current = false;
    };
  }, []);

  return { name: t(NAME_KEY[kind]), kind };
}
