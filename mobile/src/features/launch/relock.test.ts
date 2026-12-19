// Face ID asked again when the app comes back after a while in the background (decision 0013).
import { awayLongEnough, createRelockWatcher, RELOCK_AFTER_MS } from './relock';

function setup({ faceId = true, session = true, locked = false } = {}) {
  let clock = 1_000_000;
  const cover = jest.fn();
  const faceIdIsOn = jest.fn(() => Promise.resolve(faceId));
  const onChange = createRelockWatcher({
    now: () => clock,
    faceIdIsOn,
    hasSession: () => session,
    isLocked: () => locked,
    cover,
  });
  return {
    cover,
    faceIdIsOn,
    onChange,
    wait: (ms: number) => {
      clock += ms;
    },
  };
}

describe('awayLongEnough', () => {
  it('waits for the limit, and counts a clock set back as long enough', () => {
    expect(awayLongEnough(RELOCK_AFTER_MS - 1)).toBe(false);
    expect(awayLongEnough(RELOCK_AFTER_MS)).toBe(true);
    expect(awayLongEnough(-5)).toBe(true);
  });
});

describe('the lock after a while away', () => {
  it('covers the app when it returns after the limit with Face ID on', async () => {
    const run = setup();
    await run.onChange('background');
    run.wait(RELOCK_AFTER_MS);
    await run.onChange('active');
    expect(run.cover).toHaveBeenCalledTimes(1);
  });

  it('leaves the app open after a short stay in the background', async () => {
    const run = setup();
    await run.onChange('background');
    run.wait(RELOCK_AFTER_MS - 1);
    await run.onChange('active');
    expect(run.cover).not.toHaveBeenCalled();
  });

  it('ignores the Face ID prompt and the app switcher, which only make the app inactive', async () => {
    const run = setup();
    await run.onChange('inactive');
    run.wait(RELOCK_AFTER_MS * 5);
    await run.onChange('active');
    expect(run.cover).not.toHaveBeenCalled();
  });

  it('counts from the first moment in the background, even if inactive comes between', async () => {
    const run = setup();
    await run.onChange('inactive');
    await run.onChange('background');
    run.wait(RELOCK_AFTER_MS);
    await run.onChange('inactive');
    await run.onChange('active');
    expect(run.cover).toHaveBeenCalledTimes(1);
  });

  it('asks again only once per return', async () => {
    const run = setup();
    await run.onChange('background');
    run.wait(RELOCK_AFTER_MS);
    await run.onChange('active');
    await run.onChange('active');
    expect(run.cover).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['Face ID is off', { faceId: false }],
    ['nobody is signed in', { session: false }],
    ['the app is already locked', { locked: true }],
  ])('does nothing when %s', async (_, options) => {
    const run = setup(options);
    await run.onChange('background');
    run.wait(RELOCK_AFTER_MS * 2);
    await run.onChange('active');
    expect(run.cover).not.toHaveBeenCalled();
  });

  it('does not cover the app when the switch cannot be read, so nobody is locked out by a fault', async () => {
    const run = setup();
    run.faceIdIsOn.mockRejectedValue(new Error('storage busy'));
    await run.onChange('background');
    run.wait(RELOCK_AFTER_MS);
    await run.onChange('active');
    expect(run.cover).not.toHaveBeenCalled();
  });
});
