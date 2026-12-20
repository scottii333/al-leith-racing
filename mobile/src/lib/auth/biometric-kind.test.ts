import {
  biometricKindFor,
  defaultBiometricKind,
  readBiometricKind,
} from '@/lib/auth/biometric-kind';

const mockTypes = jest.fn<Promise<number[]>, []>();
jest.mock('expo-local-authentication', () => ({
  AuthenticationType: { FINGERPRINT: 1, FACIAL_RECOGNITION: 2, IRIS: 3 },
  supportedAuthenticationTypesAsync: () => mockTypes(),
}));

const FINGERPRINT = 1;
const FACE = 2;
const IRIS = 3;

describe('biometricKindFor', () => {
  it('uses Apple names on iPhone', () => {
    expect(biometricKindFor([FACE], 'ios')).toBe('face-id');
    expect(biometricKindFor([FINGERPRINT], 'ios')).toBe('touch-id');
  });

  it('uses plain words on Android', () => {
    expect(biometricKindFor([FINGERPRINT], 'android')).toBe('fingerprint');
    expect(biometricKindFor([FACE], 'android')).toBe('face');
    expect(biometricKindFor([FINGERPRINT, FACE], 'android')).toBe('fingerprint-or-face');
  });

  it('falls back to the neutral words when the phone says nothing known', () => {
    expect(biometricKindFor([], 'ios')).toBe('fingerprint-or-face');
    expect(biometricKindFor([IRIS], 'android')).toBe('fingerprint-or-face');
    expect(biometricKindFor([FINGERPRINT, FACE], 'ios')).toBe('fingerprint-or-face');
  });
});

describe('defaultBiometricKind', () => {
  it('is Face ID on iPhone and both ways on Android until the phone answers', () => {
    expect(defaultBiometricKind('ios')).toBe('face-id');
    expect(defaultBiometricKind('android')).toBe('fingerprint-or-face');
  });
});

describe('readBiometricKind', () => {
  it('keeps the default when the phone cannot be asked, and asks once when it can', async () => {
    mockTypes.mockRejectedValueOnce(new Error('no module'));
    await expect(readBiometricKind('ios')).resolves.toBe('face-id');
    mockTypes.mockResolvedValue([FINGERPRINT]);
    await expect(readBiometricKind('ios')).resolves.toBe('touch-id');
    await expect(readBiometricKind('ios')).resolves.toBe('touch-id');
    expect(mockTypes).toHaveBeenCalledTimes(2);
  });
});
