import { createPressGuard, oneAtATime, SETTLE_MS } from './use-press-once';

describe('createPressGuard', () => {
  it('ignores a second quick tap, then accepts taps again after a moment', () => {
    let later = () => undefined as void;
    let waited = 0;
    const guard = createPressGuard(
      () => undefined,
      (done, ms) => {
        later = done;
        waited = ms;
      },
    );
    const save = jest.fn();
    guard(save);
    guard(save);
    expect(save).toHaveBeenCalledTimes(1);
    expect(waited).toBe(SETTLE_MS);
    later();
    guard(save);
    expect(save).toHaveBeenCalledTimes(2);
  });

  it('shows busy while a waiting action runs, and ignores taps until it ends', async () => {
    const busy: boolean[] = [];
    const guard = createPressGuard((value) => busy.push(value), jest.fn());
    let finish = () => undefined as void;
    const send = jest.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    guard(send);
    guard(send);
    expect(send).toHaveBeenCalledTimes(1);
    expect(busy).toEqual([true]);
    finish();
    await Promise.resolve();
    await Promise.resolve();
    expect(busy).toEqual([true, false]);
    guard(send);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it('frees the button when the action throws, so the person can try again', () => {
    const guard = createPressGuard(() => undefined, jest.fn());
    expect(() =>
      guard(() => {
        throw new Error('broken');
      }),
    ).toThrow('broken');
    const save = jest.fn();
    guard(save);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('runs the first step (closing the keyboard) once per accepted tap, never for an ignored one', () => {
    const first = jest.fn();
    const guard = createPressGuard(jest.fn(), () => undefined, first);
    guard(() => undefined);
    guard(() => undefined);
    expect(first).toHaveBeenCalledTimes(1);
  });
});

describe('oneAtATime', () => {
  it('drops a second tap while the first is still running', async () => {
    const once = oneAtATime();
    let finish: (value: string) => void = () => undefined;
    const work = jest.fn(() => new Promise<string>((resolve) => (finish = resolve)));

    const first = once(work);
    const second = once(work);
    finish('sent');

    await expect(first).resolves.toBe('sent');
    await expect(second).resolves.toBeUndefined();
    expect(work).toHaveBeenCalledTimes(1);
  });

  it('lets the next tap through once the work is done, even after a failure', async () => {
    const once = oneAtATime();
    await expect(once(() => Promise.reject(new Error('offline')))).rejects.toThrow('offline');
    await expect(once(() => Promise.resolve('sent'))).resolves.toBe('sent');
  });
});
