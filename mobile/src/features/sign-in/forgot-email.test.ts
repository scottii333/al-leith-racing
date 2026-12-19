import { handOverEmail, takeHandedOverEmail } from './forgot-email';

describe('the email handed from Sign in to Forgot password', () => {
  it('is given once, so a later visit starts empty', () => {
    handOverEmail('khadija@example.com');
    expect(takeHandedOverEmail()).toBe('khadija@example.com');
    expect(takeHandedOverEmail()).toBeUndefined();
  });
});
