import type { AuthorizationService } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';
import { uaeToday } from '../common/uae-date.js';
import type { RaceEntriesRepository } from './race-entries.repository.js';
import { RaceEntriesService } from './race-entries.service.js';

const trainer: Member = {
  id: 'p1',
  fullName: 'Trainer',
  role: 'trainer',
  isReview: false,
};
const input = {
  horseId: 'h1',
  raceName: 'Test Stakes',
  racecourse: 'Meydan',
  raceDate: uaeToday(),
  raceClass: undefined,
};

function setUp() {
  const entries = {
    find: vi.fn().mockResolvedValue({ raceDate: uaeToday() }),
    create: vi.fn().mockResolvedValue({ id: 'r1' }),
    update: vi.fn().mockResolvedValue({ id: 'r1' }),
  };
  const service = new RaceEntriesService(
    entries as unknown as RaceEntriesRepository,
    { authorize: vi.fn() } as unknown as AuthorizationService,
  );
  return { service, entries };
}

describe('RaceEntriesService: the word filter (decision 0116)', () => {
  it('refuses a blocked word in any box on adding and editing, and saves nothing', async () => {
    const { service, entries } = setUp();
    const rude = { ...input, raceName: 'Shitty Stakes', raceClass: 'Bitch' };
    for (const save of [
      () => service.create(trainer, rude),
      () => service.update(trainer, 'r1', rude),
    ])
      await expect(save()).rejects.toMatchObject({
        status: 400,
        response: expect.objectContaining({
          errorCode: 'words_not_allowed',
          fields: ['raceName', 'raceClass'],
        }),
      });
    expect(entries.create).not.toHaveBeenCalled();
    expect(entries.update).not.toHaveBeenCalled();
  });

  it('saves ordinary names on adding and editing', async () => {
    const { service, entries } = setUp();
    await service.create(trainer, input);
    await service.update(trainer, 'r1', input);
    expect(entries.create).toHaveBeenCalledOnce();
    expect(entries.update).toHaveBeenCalledOnce();
  });

  it('answers "not found" before looking at the words', async () => {
    const { service, entries } = setUp();
    entries.find.mockResolvedValue(undefined);
    await expect(
      service.update(trainer, 'r1', { ...input, raceName: 'Shitty Stakes' }),
    ).rejects.toMatchObject({ status: 404 });
  });
});
