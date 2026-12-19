import type { ApiAnswer } from '@/lib/api/client';

import { removeHorse } from './remove-horse';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const answering = (answer: ApiAnswer) => jest.fn(() => Promise.resolve(answer));

describe('removeHorse', () => {
  it('asks our server to remove that horse', async () => {
    const call = answering({ ok: true, data: null });
    await expect(removeHorse('h1', call)).resolves.toBe('removed');
    expect(call).toHaveBeenCalledWith('/horses/h1', { remove: true });
  });

  it('keeps an odd id inside the path', async () => {
    const call = answering({ ok: true, data: null });
    await removeHorse('a/b?c', call);
    expect(call).toHaveBeenCalledWith('/horses/a%2Fb%3Fc', { remove: true });
  });

  it('takes a horse that is already gone as removed', async () => {
    await expect(removeHorse('h1', answering({ ok: false, problem: 'not-found' }))).resolves.toBe(
      'removed',
    );
  });

  it.each([
    ['signed-out', 'signed-out'],
    ['network', 'network'],
    ['no-pass', 'network'],
    ['unavailable', 'unavailable'],
    ['refused', 'refused'],
    ['conflict', 'refused'],
  ] as const)('explains a %s answer as %s', async (problem, result) => {
    await expect(removeHorse('h1', answering({ ok: false, problem }))).resolves.toBe(result);
  });
});
