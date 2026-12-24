import type { AuthorizationService } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';
import type { MediaStorage } from '../storage/media-storage.js';
import type { UpdateEditsRepository } from './update-edits.repository.js';
import { UpdateEditsService } from './update-edits.service.js';
import type { UpdatesRepository } from './updates.repository.js';
import type { UpdatesService } from './updates.service.js';

const trainer: Member = {
  id: 'p1',
  fullName: 'Trainer',
  role: 'trainer',
  isReview: false,
};
const whole = { horseId: null, feeling: null, media: [{ id: 'm1' }] };

function setUp() {
  const edits = { edit: vi.fn().mockResolvedValue('saved') };
  const service = new UpdateEditsService(
    {
      findVisible: vi.fn().mockResolvedValue({ trainerId: trainer.id }),
      findOne: vi.fn().mockResolvedValue({ id: 'u1' }),
    } as unknown as UpdatesService,
    {} as UpdatesRepository,
    edits as unknown as UpdateEditsRepository,
    { authorize: vi.fn() } as unknown as AuthorizationService,
    {} as MediaStorage,
  );
  return { service, edits };
}

describe('UpdateEditsService: the word filter (decision 0116)', () => {
  it('refuses an edit with a blocked word, and changes nothing', async () => {
    const { service, edits } = setUp();
    await expect(
      service.edit(trainer, 'u1', { ...whole, description: 'Shit day' }),
    ).rejects.toMatchObject({
      status: 400,
      response: expect.objectContaining({
        errorCode: 'words_not_allowed',
        fields: ['description'],
      }),
    });
    expect(edits.edit).not.toHaveBeenCalled();
  });

  it('saves ordinary words, and an update with no words', async () => {
    const { service, edits } = setUp();
    for (const description of ['Morning gallop', null])
      await service.edit(trainer, 'u1', { ...whole, description });
    expect(edits.edit).toHaveBeenCalledTimes(2);
  });
});
