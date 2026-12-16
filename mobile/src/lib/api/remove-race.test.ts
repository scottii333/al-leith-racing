import type { ApiAnswer } from '@/lib/api/client';

import { removeRace } from './remove-race';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const answering = (answer: ApiAnswer) => jest.fn(() => Promise.resolve(answer));

describe('removeRace', () => {
  it('asks our server to remove that race', async () => {
    const call = answering({ ok: true, data: null });
    await expect(removeRace('r1', call)).resolves.toBe('removed');
    expect(call).toHaveBeenCalledWith('/race-entries/r1', { remove: true });
  });

  it('keeps an odd id inside the path', async () => {
    const call = answering({ ok: true, data: null });
    await removeRace('a/b?c', call);
    expect(call).toHaveBeenCalledWith('/race-entries/a%2Fb%3Fc', { remove: true });
  });

  it('takes a race that is already gone as removed', async () => {
    await expect(removeRace('r1', answering({ ok: false, problem: 'not-found' }))).resolves.toBe(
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
    await expect(removeRace('r1', answering({ ok: false, problem }))).resolves.toBe(result);
  });
});
