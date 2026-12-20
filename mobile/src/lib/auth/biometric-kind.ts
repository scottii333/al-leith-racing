/** Which face or fingerprint the phone has, so the app can use its own name (decision 0107). */
export type BiometricKind = 'face-id' | 'touch-id' | 'fingerprint' | 'face' | 'fingerprint-or-face';

/** The phone's fallback while the real answer loads: Apple's name on iPhone, both ways on Android. */
export const defaultBiometricKind = (os: string): BiometricKind =>
  os === 'ios' ? 'face-id' : 'fingerprint-or-face';

// The package's own AuthenticationType numbers; the package itself is loaded only on use, below.
const FINGERPRINT = 1;
const FACE = 2;

/** Apple names its two ways; Android has no single name, so plain words fit the hardware. */
export function biometricKindFor(types: readonly number[], os: string): BiometricKind {
  const finger = types.includes(FINGERPRINT);
  const face = types.includes(FACE);
  if (os === 'ios') {
    if (face && !finger) return 'face-id';
    if (finger && !face) return 'touch-id';
  } else {
    if (face && !finger) return 'face';
    if (finger && !face) return 'fingerprint';
  }
  return 'fingerprint-or-face';
}

let known: BiometricKind | undefined;

/** The phone's hardware never changes while the app runs, so it is asked once. */
export async function readBiometricKind(os: string): Promise<BiometricKind> {
  if (known) return known;
  try {
    // Loaded here, so a build made before this package was added keeps working with the old words.
    const local =
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require('expo-local-authentication') as typeof import('expo-local-authentication');
    known = biometricKindFor(await local.supportedAuthenticationTypesAsync(), os);
  } catch {
    return defaultBiometricKind(os);
  }
  return known;
}

/** What is already known, with no wait; nothing before the first answer. */
export const knownBiometricKind = (): BiometricKind | undefined => known;
