import { ForbiddenException } from '@nestjs/common';
import type { AuthorizationService } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';
import { HorseWinPolicy } from './horse-wins.policy.js';
import type { HorseWinsRepository } from './horse-wins.repository.js';
import { HorseWinsService } from './horse-wins.service.js';

const trainer: Member = {
  id: 'p1',
  fullName: 'Trainer',
  role: 'trainer',
  isReview: false,
};
const owner: Member = {
  id: 'p3',
  fullName: 'Owner',
  role: 'owner',
  isReview: false,
};
const input = {
  raceName: 'Test race',
  racecourse: 'Meydan',
  country: 'AE' as const,
  raceDate: '2026-12-18',
};
const win = { id: 'w1', horseAddedBy: trainer.id, raceName: 'Test race' };

// The repository answers as the real queries do; the permission rule is the real one.
function setUp(repository: Record<string, unknown> = {}) {
  const wins = {
    findHorse: vi.fn().mockResolvedValue({ id: 'h1', addedBy: trainer.id }),
    find: vi.fn().mockResolvedValue(win),
    create: vi.fn().mockResolvedValue({ id: 'w1' }),
    update: vi.fn().mockResolvedValue('updated'),
    hide: vi.fn().mockResolvedValue(true),
    restore: vi.fn().mockResolvedValue('restored'),
    ...repository,
  };
  const policy = new HorseWinPolicy();
  const authorization = {
    authorize: vi.fn((_policy, _action, member: Member, target) => {
      if (!policy.write(member, target)) throw new ForbiddenException();
      return Promise.resolve();
    }),
  };
  const service = new HorseWinsService(
    wins as unknown as HorseWinsRepository,
    authorization as unknown as AuthorizationService,
  );
  return { service, wins, authorization };
}

describe('HorseWinsService (decision 0088)', () => {
  it('adds a win for the trainer who added the horse, with their own account, and never shows the permission detail', async () => {
    const { service, wins } = setUp();
    const saved = await service.create(trainer, 'h1', input);
    expect(wins.create).toHaveBeenCalledExactlyOnceWith('p1', 'h1', input);
    expect(saved).not.toHaveProperty('horseAddedBy');
  });

  it('answers 404 before any permission check when the horse cannot be seen, and 403 to someone who sees it but did not add it', async () => {
    const hidden = setUp({ findHorse: vi.fn().mockResolvedValue(undefined) });
    await expect(
      hidden.service.create(trainer, 'h1', input),
    ).rejects.toMatchObject({ status: 404 });
    expect(hidden.authorization.authorize).not.toHaveBeenCalled();
    const { service, wins } = setUp();
    await expect(service.create(owner, 'h1', input)).rejects.toMatchObject({
      status: 403,
    });
    expect(wins.create).not.toHaveBeenCalled();
  });

  it('answers 409 for the same race twice or a horse at its limit, and 404 if the horse went away meanwhile', async () => {
    for (const [result, status] of [
      ['same-race', 409],
      ['too-many', 409],
      ['horse-not-found', 404],
    ] as const) {
      const { service } = setUp({ create: vi.fn().mockResolvedValue(result) });
      await expect(service.create(trainer, 'h1', input)).rejects.toMatchObject({
        status,
      });
    }
  });

  it('refuses a blocked word in any box on adding and editing, and saves nothing (decision 0116)', async () => {
    const { service, wins } = setUp();
    const rude = {
      ...input,
      jockey: 'Test wanker',
      report: 'A shitty start, then he won',
    };
    for (const save of [
      () => service.create(trainer, 'h1', rude),
      () => service.update(trainer, 'w1', rude),
    ])
      await expect(save()).rejects.toMatchObject({
        status: 400,
        response: expect.objectContaining({
          errorCode: 'words_not_allowed',
          fields: ['jockey', 'report'],
        }),
      });
    expect(wins.create).not.toHaveBeenCalled();
    expect(wins.update).not.toHaveBeenCalled();
  });

  it('edits and removes only for the trainer who added the horse, 404 for a win nobody can see', async () => {
    const { service, wins } = setUp();
    await service.update(trainer, 'w1', input);
    await service.remove(trainer, 'w1');
    expect(wins.update).toHaveBeenCalledExactlyOnceWith('p1', 'w1', input);
    expect(wins.hide).toHaveBeenCalledExactlyOnceWith('p1', 'w1');
    await expect(service.update(owner, 'w1', input)).rejects.toMatchObject({
      status: 403,
    });
    await expect(service.remove(owner, 'w1')).rejects.toMatchObject({
      status: 403,
    });
    const gone = setUp({ find: vi.fn().mockResolvedValue(undefined) });
    await expect(
      gone.service.update(trainer, 'w1', input),
    ).rejects.toMatchObject({ status: 404 });
    await expect(gone.service.remove(trainer, 'w1')).rejects.toMatchObject({
      status: 404,
    });
  });

  it('answers 409 when an edit makes the same race twice, and when bringing a win back would', async () => {
    const edit = setUp({ update: vi.fn().mockResolvedValue('same-race') });
    await expect(
      edit.service.update(trainer, 'w1', input),
    ).rejects.toMatchObject({ status: 409 });
    for (const result of ['same-race', 'too-many']) {
      const { service } = setUp({
        restore: vi.fn().mockResolvedValue(result),
      });
      await expect(service.restore(owner, 'w1')).rejects.toMatchObject({
        status: 409,
      });
    }
    const missing = setUp({ restore: vi.fn().mockResolvedValue('not-found') });
    await expect(missing.service.restore(owner, 'w1')).rejects.toMatchObject({
      status: 404,
    });
  });
});
