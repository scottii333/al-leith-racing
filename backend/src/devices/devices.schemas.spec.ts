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

  it('keeps one spelling of an Apple address and leaves a Google one alone', () => {
    const spelled = (platform: string, pushToken: string) =>
      registerDeviceSchema.parse({ platform, pushToken }).pushToken;
    expect(spelled('ios', apple.toUpperCase())).toBe(apple);
    expect(spelled('android', google)).toBe(google);
    expect(
      unregisterDeviceSchema.parse({ pushToken: apple.toUpperCase() })
        .pushToken,
    ).toBe(apple);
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
