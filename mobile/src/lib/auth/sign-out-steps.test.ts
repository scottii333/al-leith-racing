import {
  afterSignOut,
  runAfterSignOut,
  runBeforeSignOut,
  setBeforeSignOut,
} from './sign-out-steps';

afterEach(() => setBeforeSignOut(undefined));

describe('runBeforeSignOut', () => {
  it('does nothing when no step is set', async () => {
    await expect(runBeforeSignOut()).resolves.toBeUndefined();
  });

  it('runs the step and waits for it', async () => {
    const done: string[] = [];
    setBeforeSignOut(async () => {
      await Promise.resolve();
      done.push('forgot');
    });

    await runBeforeSignOut();

    expect(done).toEqual(['forgot']);
  });

  it('lets a failing step go, so sign out still happens', async () => {
    setBeforeSignOut(async () => {
      throw new Error('offline');
    });

    await expect(runBeforeSignOut()).resolves.toBeUndefined();
  });

  it('stops waiting for a step that is too slow', async () => {
    setBeforeSignOut(() => new Promise(() => undefined));

    await expect(runBeforeSignOut(20)).resolves.toBeUndefined();
  });
});

describe('runAfterSignOut', () => {
  it('runs every step, and none that was taken away', () => {
    const forgetPhone = jest.fn();
    const forgetPhotos = jest.fn();
    const stopPhone = afterSignOut(forgetPhone);
    const stopPhotos = afterSignOut(forgetPhotos);
    runAfterSignOut();
    stopPhone();
    runAfterSignOut();
    stopPhotos();
    runAfterSignOut();

    expect(forgetPhone).toHaveBeenCalledTimes(1);
    expect(forgetPhotos).toHaveBeenCalledTimes(2);
  });
});
