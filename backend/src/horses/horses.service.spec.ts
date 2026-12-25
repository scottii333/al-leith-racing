import { ForbiddenException } from '@nestjs/common';
import type { AuthorizationService } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';
import type { HorseRemovalRepository } from './horse-removal.repository.js';
import type { PhotoFiles } from '../photos/photo-files.js';
import { HorsePolicy } from './horses.policy.js';
import type { HorseRow, HorsesRepository } from './horses.repository.js';
import { HorsesService } from './horses.service.js';

const trainer: Member = {
  id: 'p1',
  fullName: 'Trainer',
  role: 'trainer',
  isReview: false,
};
const otherTrainer: Member = { ...trainer, id: 'p2' };
const owner: Member = {
  id: 'p3',
  fullName: 'Owner',
  role: 'owner',
  isReview: false,
};
const admin: Member = {
  id: 'p4',
  fullName: 'Admin',
  role: 'system_admin',
  isReview: false,
};
const horse = { id: 'h1', addedBy: trainer.id } as HorseRow;

// The horse is "found" only for those who may see it, as the real query does; the permission rule is the real one.
function setUp(visibleTo: Member[] = [trainer, owner, admin]) {
  const horses = {
    findById: vi.fn((member: Member) =>
      Promise.resolve(visibleTo.includes(member) ? horse : undefined),
    ),
    create: vi.fn().mockResolvedValue(horse),
    update: vi.fn().mockResolvedValue(horse),
    trainersOf: vi.fn().mockResolvedValue([]),
  };
  const removal = {
    hide: vi.fn().mockResolvedValue(true),
    restore: vi.fn().mockResolvedValue('restored'),
  };
  const policy = new HorsePolicy();
  const authorization = {
    authorize: vi.fn((_policy, action: 'remove', member: Member, target) => {
      if (!policy[action](member, target)) throw new ForbiddenException();
      return Promise.resolve();
    }),
  };
  const service = new HorsesService(
    horses as unknown as HorsesRepository,
    removal as unknown as HorseRemovalRepository,
    authorization as unknown as AuthorizationService,
    { url: vi.fn().mockResolvedValue(null) } as unknown as PhotoFiles,
  );
  return { service, horses, removal, authorization };
}

describe('HorsesService: the word filter (decision 0116)', () => {
  it('refuses a blocked word in any box on adding and editing, and saves nothing', async () => {
    const { service, horses } = setUp();
    const rude = { name: 'Shitty Star', sire: 'Test Sire', dam: 'Old Slut' };
    for (const save of [
      () => service.create(trainer, rude),
      () => service.update(trainer, 'h1', rude),
    ])
      await expect(save()).rejects.toMatchObject({
        status: 400,
        response: expect.objectContaining({
          errorCode: 'words_not_allowed',
          fields: ['name', 'dam'],
        }),
      });
    expect(horses.create).not.toHaveBeenCalled();
    expect(horses.update).not.toHaveBeenCalled();
  });

  it('saves ordinary names, and answers 404 and 403 before looking at the words', async () => {
    const { service, horses } = setUp([trainer, owner]);
    await service.create(trainer, { name: 'Test Star', sire: null });
    await service.update(trainer, 'h1', { name: 'Test Star' });
    expect(horses.create).toHaveBeenCalledOnce();
    expect(horses.update).toHaveBeenCalledOnce();
    for (const [member, status] of [
      [otherTrainer, 404],
      [owner, 403],
    ] as const)
      await expect(
        service.update(member, 'h1', { name: 'Shitty Star' }),
      ).rejects.toMatchObject({ status });
  });
});

describe('HorsesService.remove (decision 0077)', () => {
  it('removes the horse for the trainer who added it, naming that trainer, and answers nothing', async () => {
    const { service, removal } = setUp();
    await expect(service.remove(trainer, 'h1')).resolves.toBeUndefined();
    expect(removal.hide).toHaveBeenCalledExactlyOnceWith('p1', 'h1');
  });

  it('answers 404 to a trainer who cannot see the horse, before it checks any permission', async () => {
    const { service, removal, authorization } = setUp();
    await expect(service.remove(otherTrainer, 'h1')).rejects.toMatchObject({
      status: 404,
    });
    expect(authorization.authorize).not.toHaveBeenCalled();
    expect(removal.hide).not.toHaveBeenCalled();
  });

  it('answers 404 for a horse that is not there or already removed, to everyone', async () => {
    const { service, removal } = setUp([]);
    for (const member of [trainer, owner, admin])
      await expect(service.remove(member, 'h1')).rejects.toMatchObject({
        status: 404,
      });
    expect(removal.hide).not.toHaveBeenCalled();
  });

  it('answers 403 to owners and the system admin, and removes nothing', async () => {
    const { service, removal } = setUp();
    for (const member of [owner, admin])
      await expect(service.remove(member, 'h1')).rejects.toMatchObject({
        status: 403,
      });
    expect(removal.hide).not.toHaveBeenCalled();
  });

  it('answers 403 to another trainer of the horse who did not add it, and to a trainer made an owner', async () => {
    const { service, removal } = setUp([otherTrainer, owner]);
    await expect(service.remove(otherTrainer, 'h1')).rejects.toMatchObject({
      status: 403,
    });
    // The account that added it, but no longer a trainer.
    const formerTrainer: Member = { ...owner, id: trainer.id };
    const same = setUp([formerTrainer]);
    await expect(
      same.service.remove(formerTrainer, 'h1'),
    ).rejects.toMatchObject({ status: 403 });
    expect(removal.hide).not.toHaveBeenCalled();
    expect(same.removal.hide).not.toHaveBeenCalled();
  });

  it('answers 404 when the horse was removed between the check and the change', async () => {
    const { service, removal } = setUp();
    removal.hide.mockResolvedValue(false);
    await expect(service.remove(trainer, 'h1')).rejects.toMatchObject({
      status: 404,
    });
  });
});

describe('HorsesService.restore (decision 0077)', () => {
  it('brings the horse back for the system admin, naming that admin', async () => {
    const { service, removal } = setUp();
    await expect(service.restore(admin, 'h1')).resolves.toBeUndefined();
    expect(removal.restore).toHaveBeenCalledExactlyOnceWith('p4', 'h1');
  });

  it('answers 404 for a horse that is not removed or does not exist', async () => {
    const { service, removal } = setUp();
    removal.restore.mockResolvedValue('not-found');
    await expect(service.restore(admin, 'h1')).rejects.toMatchObject({
      status: 404,
    });
  });

  it('answers 409 when the same name was added again, so the old horse stays removed', async () => {
    const { service, removal } = setUp();
    removal.restore.mockResolvedValue('same-name');
    await expect(service.restore(admin, 'h1')).rejects.toMatchObject({
      status: 409,
      response: expect.objectContaining({
        message: 'A horse with this name is already in the stable',
      }),
    });
  });
});
