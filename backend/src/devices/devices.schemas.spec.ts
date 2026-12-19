import {
  registerDeviceSchema,
  unregisterDeviceSchema,
} from './devices.schemas.js';

const apple = 'a1'.repeat(32);
const google = 'fcmId123:APA91bExampleTokenWithEnoughLength_-abc';

describe('registerDeviceSchema', () => {
  it('takes Apple hexadecimal and Google tokens on their own platform', () => {
    expect(
      registerDeviceSchema.safeParse({ platform: 'ios', pushToken: apple })
        .success,
    ).toBe(true);
    expect(
      registerDeviceSchema.safeParse({ platform: 'android', pushToken: google })
        .success,
    ).toBe(true);
  });

  it('refuses a token of the other platform, a short one, a long one and junk', () => {
    const bad = (platform: string, pushToken: string) =>
      registerDeviceSchema.safeParse({ platform, pushToken }).success;
    expect(bad('ios', google)).toBe(false);
    expect(bad('ios', 'a1'.repeat(10))).toBe(false);
    expect(bad('android', 'short')).toBe(false);
    expect(bad('android', 'x'.repeat(513))).toBe(false);
    expect(bad('android', `${google} <script>`)).toBe(false);
  });

  it('defaults the language to English', () => {
    const device = registerDeviceSchema.parse({
      platform: 'ios',
      pushToken: apple,
    });
    expect(device.language).toBe('en');
  });
});

describe('unregisterDeviceSchema', () => {
  it('takes either kind and refuses anything else', () => {
    expect(unregisterDeviceSchema.safeParse({ pushToken: apple }).success).toBe(
      true,
    );
    expect(
      unregisterDeviceSchema.safeParse({ pushToken: google }).success,
    ).toBe(true);
    expect(
      unregisterDeviceSchema.safeParse({ pushToken: 'nope' }).success,
    ).toBe(false);
  });
});
