import type { ApiAnswer, ApiProblem, ApiRequest } from '@/lib/api/client';
import { inviteAgain, listsAfterInviteAgain } from '@/lib/api/invite-again';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const ID = '0f8c2b1e-3a4d-4e5f-8a6b-7c8d9e0f1a2b';
const server = (answer: ApiAnswer) =>
  jest.fn((_path: string, _request?: ApiRequest) => Promise.resolve(answer));

describe('inviteAgain', () => {
  it('asks once, by the account id, and sends nothing about the person', async () => {
    const call = server({ ok: true, data: null });
    await expect(inviteAgain(ID, call)).resolves.toBe('sent');
    expect(call).toHaveBeenCalledTimes(1);
    expect(call).toHaveBeenCalledWith(`/members/${ID}/invite`, { post: {} });
  });

  it('keeps an odd id inside its own part of the address', async () => {
    const call = server({ ok: true, data: null });
    await inviteAgain('a/../b', call);
    expect(call).toHaveBeenCalledWith('/members/a%2F..%2Fb/invite', { post: {} });
  });

  it.each<[ApiProblem, string]>([
    ['conflict', 'signed-in'],
    ['not-found', 'not-found'],
    ['refused', 'refused'],
    ['signed-out', 'signed-out'],
    ['network', 'network'],
    ['no-pass', 'network'],
    ['unavailable', 'unavailable'],
  ])('turns the problem %s into %s, never into sent', async (problem, result) => {
    await expect(inviteAgain(ID, server({ ok: false, problem }))).resolves.toBe(result);
  });
});

describe('listsAfterInviteAgain', () => {
  it('asks again for the accounts and the record, also when nothing was sent', () => {
    for (const result of ['sent', 'signed-in', 'not-found', 'network'] as const)
      expect(listsAfterInviteAgain(result)).toEqual(['members', 'admin-record']);
  });

  it('asks for nothing after a sign-out, as the lists are wiped then', () => {
    expect(listsAfterInviteAgain('signed-out')).toEqual([]);
  });
});
