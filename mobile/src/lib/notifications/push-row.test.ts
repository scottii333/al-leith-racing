import { pressPushRow, pushRowFor } from './push-row';

describe('pushRowFor', () => {
  it('asks a phone that never answered', () => {
    expect(pushRowFor('undetermined')).toBe('ask');
  });

  it('points a phone that said no to Settings', () => {
    expect(pushRowFor('denied')).toBe('settings');
  });

  it('shows nothing after a yes, or on a phone that cannot get push', () => {
    expect(pushRowFor('granted')).toBe('none');
    expect(pushRowFor(undefined)).toBe('none');
  });
});

describe('pressPushRow', () => {
  const steps = () => ({ ask: jest.fn(async () => 'x'), openSettings: jest.fn(async () => 'y') });

  it('asks the phone question on "ask"', async () => {
    const s = steps();
    await pressPushRow('ask', s);
    expect(s.ask).toHaveBeenCalledTimes(1);
    expect(s.openSettings).not.toHaveBeenCalled();
  });

  it('opens Settings on "settings"', async () => {
    const s = steps();
    await pressPushRow('settings', s);
    expect(s.openSettings).toHaveBeenCalledTimes(1);
    expect(s.ask).not.toHaveBeenCalled();
  });

  it('does nothing on "none"', async () => {
    const s = steps();
    await pressPushRow('none', s);
    expect(s.ask).not.toHaveBeenCalled();
    expect(s.openSettings).not.toHaveBeenCalled();
  });
});
