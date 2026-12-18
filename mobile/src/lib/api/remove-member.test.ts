import type { ApiAnswer, ApiProblem, ApiRequest } from '@/lib/api/client';
import { listsAfterRemoval, removeMember } from '@/lib/api/remove-member';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const ID = '0f8c2b1e-3a4d-4e5f-8a6b-7c8d9e0f1a2b';
const yes = (data: unknown = {}): ApiAnswer => ({ ok: true, data });
const no = (problem: ApiProblem): ApiAnswer => ({ ok: false, problem });
const server = (answer: ApiAnswer) =>
  jest.fn((_path: string, _request?: ApiRequest) => Promise.resolve(answer));

describe('removeMember', () => {
  it('asks to remove the account by its id, once, and sends nothing else', async () => {
    const call = server(yes());
    await expect(removeMember(ID, call)).resolves.toBe('removed');
    expect(call).toHaveBeenCalledTimes(1);
    expect(call).toHaveBeenCalledWith(`/members/${ID}`, { remove: true });
  });

  it('keeps an odd id inside its own part of the address', async () => {
    const call = server(yes());
    await removeMember('a/../b', call);
    expect(call).toHaveBeenCalledWith('/members/a%2F..%2Fb', { remove: true });
  });

  it.each<[ApiProblem, string]>([
    ['not-found', 'not-found'],
    ['refused', 'refused'],
    ['conflict', 'refused'],
    ['signed-out', 'signed-out'],
    ['network', 'network'],
    ['no-pass', 'network'],
    ['unavailable', 'unavailable'],
  ])('turns the problem %s into %s, never into removed', async (problem, result) => {
    await expect(removeMember(ID, server(no(problem)))).resolves.toBe(result);
  });
});

describe('listsAfterRemoval', () => {
  it('asks again for every list the account is in, after any answer', () => {
    for (const result of ['removed', 'not-found', 'network', 'refused'] as const) {
      expect(listsAfterRemoval(result)).toEqual([
        'members',
        'trainer-accounts',
        'reports',
        'admin-record',
      ]);
    }
  });

  it('asks for nothing after a sign-out, as the lists are wiped then', () => {
    expect(listsAfterRemoval('signed-out')).toEqual([]);
  });
});
