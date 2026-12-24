import type { AuthorizationService } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';
import type { PhotoFiles } from '../photos/photo-files.js';
import type { UploadLinks } from '../photos/upload-links.js';
import type { MediaStorage } from '../storage/media-storage.js';
import type { UpdatesRepository } from './updates.repository.js';
import { UpdatesService } from './updates.service.js';
import type { VideoLinks } from './video-links.js';

const trainer: Member = {
  id: 'p1',
  fullName: 'Trainer',
  role: 'trainer',
  isReview: false,
};
const input = {
  description: 'What a shitty morning',
  media: [{ key: 'updates/p1/a.jpg' }],
};

// The storage has no methods on purpose: a refused post must stop before it is asked anything.
function setUp(first?: { id: string }) {
  const updates = {
    findByClientId: vi.fn().mockResolvedValue(first),
    find: vi.fn().mockResolvedValue({ id: 'u1' }),
    readyMedia: vi.fn().mockResolvedValue([]),
    create: vi.fn(),
  };
  const service = new UpdatesService(
    updates as unknown as UpdatesRepository,
    {} as AuthorizationService,
    {} as VideoLinks,
    {} as MediaStorage,
    { url: vi.fn().mockResolvedValue(null) } as unknown as PhotoFiles,
    {} as UploadLinks,
  );
  return { service, updates };
}

describe('UpdatesService: the word filter (decision 0116)', () => {
  it('refuses a new update with a blocked word, and saves nothing', async () => {
    const { service, updates } = setUp();
    await expect(service.create(trainer, input)).rejects.toMatchObject({
      status: 400,
      response: expect.objectContaining({
        errorCode: 'words_not_allowed',
        fields: ['description'],
      }),
    });
    expect(updates.create).not.toHaveBeenCalled();
  });

  it('still answers the first post when it is sent again, even if the list has grown since', async () => {
    const { service, updates } = setUp({ id: 'u1' });
    const again = await service.create(trainer, { ...input, clientId: 'one' });
    expect(again.id).toBe('u1');
    expect(updates.create).not.toHaveBeenCalled();
  });
});
