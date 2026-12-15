import type { ApiAnswer, ApiProblem, ApiRequest } from '@/lib/api/client';
import { inviteMember } from '@/lib/api/invite-member';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const TRAINER_ID = '3f0c7c1e-8f53-4d5e-9a4b-2f4f1d6e7a10';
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
  trainer: 'burke',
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

  it("links a trainer by the server's id for their place on the team (R2)", async () => {
    const call = server({ '/trainers/burke': yes({ id: TRAINER_ID }), '/members': yes() });
    await expect(inviteMember(trainer, call)).resolves.toBe('sent');
    expect(call).toHaveBeenLastCalledWith('/members', {
      post: {
        role: 'trainer',
        fullName: 'Karl Burke',
        email: 'appdev+trainer@example.com',
        trainerId: TRAINER_ID,
      },
    });
  });

  it('sends nothing when the server does not know the trainer', async () => {
    const call = server({ '/members': yes() });
    await expect(inviteMember(trainer, call)).resolves.toBe('trainer-unknown');
    expect(call).not.toHaveBeenCalledWith('/members', expect.anything());
  });

  it('sends nothing when the trainer answer has no id', async () => {
    const call = server({ '/trainers/burke': yes({}), '/members': yes() });
    await expect(inviteMember(trainer, call)).resolves.toBe('unavailable');
    expect(call).toHaveBeenCalledTimes(1);
  });

  it.each<[ApiProblem, string]>([
    ['conflict', 'taken'],
    ['signed-out', 'signed-out'],
    ['refused', 'refused'],
    ['network', 'network'],
    ['no-pass', 'network'],
    ['unavailable', 'unavailable'],
  ])('turns the problem %s into %s', async (problem, result) => {
    const call = server({ '/members': no(problem) });
    await expect(inviteMember(owner, call)).resolves.toBe(result);
  });

  it('stops at a trainer lookup that cannot reach our API', async () => {
    const call = server({ '/trainers/burke': no('network') });
    await expect(inviteMember(trainer, call)).resolves.toBe('network');
  });
});
