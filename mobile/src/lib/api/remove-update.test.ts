import type { ApiAnswer } from '@/lib/api/client';

import { removeUpdate } from './remove-update';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const answering = (answer: ApiAnswer) => jest.fn(() => Promise.resolve(answer));

describe('removeUpdate', () => {
  it('asks our server to remove that update', async () => {
    const call = answering({ ok: true, data: null });
    await expect(removeUpdate('u1', call)).resolves.toBe('removed');
    expect(call).toHaveBeenCalledWith('/updates/u1', { remove: true });
  });

  it('keeps an odd id inside the path', async () => {
    const call = answering({ ok: true, data: null });
    await removeUpdate('a/b?c', call);
    expect(call).toHaveBeenCalledWith('/updates/a%2Fb%3Fc', { remove: true });
  });

  it('takes an update that is already gone as removed', async () => {
    await expect(removeUpdate('u1', answering({ ok: false, problem: 'not-found' }))).resolves.toBe(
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
    await expect(removeUpdate('u1', answering({ ok: false, problem }))).resolves.toBe(result);
  });
});
