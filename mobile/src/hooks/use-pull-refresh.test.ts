import { reloadTogether, runPull } from './use-pull-refresh';

describe('runPull', () => {
  it('shows the spinner while it reloads, then lets it go', async () => {
    const calls: boolean[] = [];
    let finish: () => void = () => undefined;
    const reload = () => new Promise<void>((resolve) => (finish = resolve));

    const running = runPull(reload, (pulled) => calls.push(pulled), 0);
    expect(calls).toEqual([true]);

    finish();
    await running;
    expect(calls).toEqual([true, false]);
  });

  it('lets the spinner go when the reload fails', async () => {
    const calls: boolean[] = [];
    const reload = () => Promise.reject(new Error('offline'));

    await expect(runPull(reload, (pulled) => calls.push(pulled), 0)).resolves.toBeUndefined();
    expect(calls).toEqual([true, false]);
  });
});

describe('runPull when the reload throws at once', () => {
  it('still lets the spinner go and throws nothing', async () => {
    const calls: boolean[] = [];
    const reload = () => {
      throw new Error('broken');
    };

    await expect(runPull(reload, (pulled) => calls.push(pulled), 0)).resolves.toBeUndefined();
    expect(calls).toEqual([true, false]);
  });
});

describe('runPull spinner time', () => {
  it('keeps the spinner for the minimum time even when the answer is instant', async () => {
    const calls: boolean[] = [];
    const running = runPull(
      () => Promise.resolve(),
      (pulled) => calls.push(pulled),
      50,
    );

    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(calls).toEqual([true]);

    await running;
    expect(calls).toEqual([true, false]);
  });
});

describe('reloadTogether', () => {
  it('asks every list again and ends when the slowest has answered', async () => {
    const asked: string[] = [];
    const reloads = ['horses', 'wins'].map((name) => async () => void asked.push(name));

    await reloadTogether(reloads)();
    expect(asked).toEqual(['horses', 'wins']);
  });

  it('still ends, and does not fail, when one list cannot be asked', async () => {
    const reloads = [() => Promise.reject(new Error('offline')), () => Promise.resolve()];

    await expect(reloadTogether(reloads)()).resolves.toBeDefined();
  });
});
