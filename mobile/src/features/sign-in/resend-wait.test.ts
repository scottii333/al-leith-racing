import { formatWait, RESEND_WAIT_SECONDS, secondsLeft } from './resend-wait';

const SENT = 1_000_000;

describe('secondsLeft', () => {
  it('has no wait before any code was sent', () => {
    expect(secondsLeft(undefined, SENT)).toBe(0);
  });

  it('waits the full 60 seconds right after a code is sent', () => {
    expect(RESEND_WAIT_SECONDS).toBe(60);
    expect(secondsLeft(SENT, SENT)).toBe(60);
  });

  it('counts down in whole seconds, rounding up so 0:00 means ready', () => {
    expect(secondsLeft(SENT, SENT + 18_000)).toBe(42);
    expect(secondsLeft(SENT, SENT + 59_001)).toBe(1);
    expect(secondsLeft(SENT, SENT + 60_000)).toBe(0);
  });

  it('counts time spent outside the app', () => {
    expect(secondsLeft(SENT, SENT + 30_000)).toBe(30);
    expect(secondsLeft(SENT, SENT + 10 * 60_000)).toBe(0);
  });

  it('never shows more than one full wait when the phone clock goes back', () => {
    expect(secondsLeft(SENT, SENT - 5 * 60_000)).toBe(60);
  });
});

describe('formatWait', () => {
  it('shows minutes and two-digit seconds', () => {
    expect(formatWait(60)).toBe('1:00');
    expect(formatWait(42)).toBe('0:42');
    expect(formatWait(5)).toBe('0:05');
  });
});
