import { runOnce } from './run-once';

describe('runOnce', () => {
  it('drops a second call while the first is on its way (rule R26)', async () => {
    const busy = { current: false };
    let finish: (value: string) => void = () => undefined;
    const task = jest.fn(() => new Promise<string>((resolve) => (finish = resolve)));

    const first = runOnce(busy, task);
    await expect(runOnce(busy, task)).resolves.toBeUndefined();
    expect(task).toHaveBeenCalledTimes(1);

    finish('removed');
    await expect(first).resolves.toBe('removed');
  });

  it('lets the next call in once the first has ended', async () => {
    const busy = { current: false };
    await runOnce(busy, () => Promise.resolve('removed'));
    await expect(runOnce(busy, () => Promise.resolve('again'))).resolves.toBe('again');
  });

  it('lets the next call in even when the first one throws', async () => {
    const busy = { current: false };
    await expect(runOnce(busy, () => Promise.reject(new Error('offline')))).rejects.toThrow(
      'offline',
    );
    expect(busy.current).toBe(false);
  });
});
