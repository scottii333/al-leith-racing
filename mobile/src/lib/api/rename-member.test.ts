import type { ApiAnswer, ApiProblem, ApiRequest } from '@/lib/api/client';
import { listsAfterRename, renameMember } from '@/lib/api/rename-member';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const ID = '0f8c2b1e-3a4d-4e5f-8a6b-7c8d9e0f1a2b';
const yes = (data: unknown = {}): ApiAnswer => ({ ok: true, data });
const no = (problem: ApiProblem): ApiAnswer => ({ ok: false, problem });
const server = (answer: ApiAnswer) =>
  jest.fn((_path: string, _request?: ApiRequest) => Promise.resolve(answer));

describe('renameMember', () => {
  it('sends only the new full name to the account, as a change', async () => {
    const call = server(yes({ id: ID, fullName: 'Karl Burke' }));
    await expect(renameMember(ID, 'Karl Burke', call)).resolves.toBe('saved');
    expect(call).toHaveBeenCalledTimes(1);
    expect(call).toHaveBeenCalledWith(`/members/${ID}/name`, {
      patch: { fullName: 'Karl Burke' },
    });
  });

  it('keeps an odd id inside its own part of the address', async () => {
    const call = server(yes());
    await renameMember('a/../b', 'Karl Burke', call);
    expect(call).toHaveBeenCalledWith('/members/a%2F..%2Fb/name', expect.anything());
  });

  it.each<[ApiProblem, string]>([
    ['not-found', 'not-found'],
    ['refused', 'refused'],
    ['conflict', 'refused'],
    ['signed-out', 'signed-out'],
    ['network', 'network'],
    ['no-pass', 'network'],
    ['unavailable', 'unavailable'],
  ])('turns the problem %s into %s', async (problem, result) => {
    await expect(renameMember(ID, 'Karl Burke', server(no(problem)))).resolves.toBe(result);
  });
});

describe('listsAfterRename', () => {
  it('asks again for every list that shows the name, after any answer', () => {
    for (const result of ['saved', 'not-found', 'network', 'refused'] as const) {
      expect(listsAfterRename(result)).toEqual([
        'members',
        'trainer-accounts',
        'updates',
        'admin-record',
      ]);
    }
  });

  it('asks for nothing after a sign-out, as the lists are wiped then', () => {
    expect(listsAfterRename('signed-out')).toEqual([]);
  });
});
