import { type AskedStore, takePushQuestion } from './push-question';

function memory(): AskedStore {
  const seen = new Set<string>();
  return { has: (key) => seen.has(key), save: (key) => void seen.add(key) };
}

describe('takePushQuestion', () => {
  it('asks an iPhone that never answered, once per person', () => {
    const store = memory();
    const phone = { isIphone: true, permission: 'undetermined' as const };

    expect(takePushQuestion('a', phone, store)).toBe(true);
    expect(takePushQuestion('a', phone, store)).toBe(false);
    expect(takePushQuestion('b', phone, store)).toBe(true);
  });

  it('never asks after a yes or a no, or off an iPhone', () => {
    const store = memory();

    expect(takePushQuestion('a', { isIphone: true, permission: 'granted' }, store)).toBe(false);
    expect(takePushQuestion('a', { isIphone: true, permission: 'denied' }, store)).toBe(false);
    expect(takePushQuestion('a', { isIphone: false, permission: 'undetermined' }, store)).toBe(
      false,
    );
  });

  it('does not use up the question when it was not asked', () => {
    const store = memory();

    takePushQuestion('a', { isIphone: true, permission: 'granted' }, store);

    expect(takePushQuestion('a', { isIphone: true, permission: 'undetermined' }, store)).toBe(true);
  });
});
