import { z } from 'zod';

const pushToken = z.string().trim().min(1).max(4096);

export const registerDeviceSchema = z.object({
  platform: z.enum(['ios', 'android']),
  pushToken,
  language: z.enum(['en', 'ar']).default('en'),
});
export type RegisterDevice = z.infer<typeof registerDeviceSchema>;

export const unregisterDeviceSchema = z.object({ pushToken });
export type UnregisterDevice = z.infer<typeof unregisterDeviceSchema>;
