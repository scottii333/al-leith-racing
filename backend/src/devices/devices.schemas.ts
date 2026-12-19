import { z } from 'zod';

// Apple's address for a phone is hexadecimal; Google's is letters, digits and a few signs. The database check stays the wide 1 to 4096.
const APPLE_TOKEN = /^[0-9a-fA-F]{64,200}$/;
const GOOGLE_TOKEN = /^[A-Za-z0-9_:.-]{20,512}$/;

const pushToken = z.string().trim().min(1).max(512);
const tokenOf = {
  ios: APPLE_TOKEN,
  android: GOOGLE_TOKEN,
} as const;

export const registerDeviceSchema = z
  .object({
    platform: z.enum(['ios', 'android']),
    pushToken,
    language: z.enum(['en', 'ar']).default('en'),
  })
  .refine((device) => tokenOf[device.platform].test(device.pushToken), {
    path: ['pushToken'],
    message: 'Not a push address for this phone',
  });
export type RegisterDevice = z.infer<typeof registerDeviceSchema>;

// Signing out sends no platform, so the address may be either kind.
export const unregisterDeviceSchema = z.object({
  pushToken: pushToken.refine(
    (token) => APPLE_TOKEN.test(token) || GOOGLE_TOKEN.test(token),
    'Not a push address',
  ),
});
export type UnregisterDevice = z.infer<typeof unregisterDeviceSchema>;
