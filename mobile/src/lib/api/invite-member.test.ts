import type { ApiAnswer, ApiProblem, ApiRequest } from '@/lib/api/client';
import { inviteMember, listsAfterInvite, refreshesMembers } from '@/lib/api/invite-member';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const yes = (data: unknown = {}): ApiAnswer => ({ ok: true, data });
const no = (problem: ApiProblem): ApiAnswer => ({ ok: false, problem });

function server(answers: Record<string, ApiAnswer>) {
  return jest.fn((path: string, _request?: ApiRequest) =>
    Promise.resolve(answers[path] ?? no('not-found')),
  );
}

const owner = { role: 'owner', fullName: 'Khadija', email: 'appdev+owner@example.com' } as const;
const trainer = {
  role: 'trainer',
  fullName: 'Karl Burke',
  email: 'appdev+trainer@example.com',
} as const;

describe('inviteMember', () => {
  it('posts an owner invite to our API', async () => {
    const call = server({ '/members': yes({ id: 'p1' }) });
    await expect(inviteMember(owner, call)).resolves.toBe('sent');
    expect(call).toHaveBeenCalledTimes(1);
    expect(call).toHaveBeenCalledWith('/members', {
      post: { role: 'owner', fullName: 'Khadija', email: 'appdev+owner@example.com' },
    });
  });

  it('posts a trainer invite with only who they are, no Team page link (decision 0063)', async () => {
    const call = server({ '/members': yes() });
    await expect(inviteMember(trainer, call)).resolves.toBe('sent');
    expect(call).toHaveBeenCalledTimes(1);
    expect(call).toHaveBeenCalledWith('/members', {
      post: { role: 'trainer', fullName: 'Karl Burke', email: 'appdev+trainer@example.com' },
    });
  });

  it('asks for a review account only when the admin chose it (decision 0125)', async () => {
    const call = server({ '/members': yes({ id: 'p1', isReview: true }) });
    await expect(inviteMember({ ...owner, isReview: true }, call)).resolves.toBe('sent');
    expect(call).toHaveBeenCalledWith('/members', { post: { ...owner, isReview: true } });
  });

  it.each([
    ['says nothing about it', { id: 'p1' }],
    ['says it is not one', { id: 'p1', isReview: false }],
    ['is not plainly yes', { id: 'p1', isReview: 'true' }],
    ['is empty', undefined],
  ])('never says a review account was made when the answer %s', async (_what, data) => {
    const call = server({ '/members': yes(data) });
    await expect(inviteMember({ ...owner, isReview: true }, call)).resolves.toBe('not-review');
    // Without the switch the same answer is a normal invite that went well.
    await expect(inviteMember(owner, server({ '/members': yes(data) }))).resolves.toBe('sent');
  });

  it.each<[ApiProblem, string]>([
    ['conflict', 'taken'],
    ['signed-out', 'signed-out'],
    ['refused', 'refused'],
    ['network', 'network'],
    ['no-pass', 'network'],
    ['unavailable', 'unavailable'],
    ['not-found', 'refused'],
  ])('turns the problem %s into %s', async (problem, result) => {
    const call = server({ '/members': no(problem) });
    await expect(inviteMember(owner, call)).resolves.toBe(result);
  });
});

describe('refreshesMembers', () => {
  it.each(['sent', 'not-review', 'taken', 'network', 'unavailable'] as const)(
    'asks for the Members list again after %s, as the account may now be kept',
    (result) => {
      expect(refreshesMembers(result)).toBe(true);
    },
  );

  it.each(['signed-out', 'refused'] as const)('leaves the list after %s', (result) => {
    expect(refreshesMembers(result)).toBe(false);
  });
});

describe('listsAfterInvite', () => {
  it('asks for the Members list and the trainer accounts again, so a new trainer shows in Trainers', () => {
    expect(listsAfterInvite('sent')).toEqual(['members', 'trainer-accounts', 'admin-record']);
    expect(listsAfterInvite('network')).toEqual(['members', 'trainer-accounts', 'admin-record']);
  });

  it('asks for nothing when the invite surely made no account', () => {
    expect(listsAfterInvite('refused')).toEqual([]);
    expect(listsAfterInvite('signed-out')).toEqual([]);
  });
});
