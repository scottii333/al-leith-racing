import { runPull } from './use-pull-refresh';

describe('runPull', () => {
  it('shows the spinner while it reloads, then lets it go', async () => {
    const calls: boolean[] = [];
    let finish: () => void = () => undefined;
    const reload = () => new Promise<void>((resolve) => (finish = resolve));

    const running = runPull(reload, (pulled) => calls.push(pulled));
    expect(calls).toEqual([true]);

    finish();
    await running;
    expect(calls).toEqual([true, false]);
  });

  it('lets the spinner go when the reload fails', async () => {
    const calls: boolean[] = [];
    const reload = () => Promise.reject(new Error('offline'));

    await expect(runPull(reload, (pulled) => calls.push(pulled))).rejects.toThrow('offline');
    expect(calls).toEqual([true, false]);
  });
});
