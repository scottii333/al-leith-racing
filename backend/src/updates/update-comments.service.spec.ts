import type { AuthorizationService } from '@nestjs/authorization';
import type { Member } from '../auth/member.js';
import type { PhotoFiles } from '../photos/photo-files.js';
import type { UpdateCommentsRepository } from './update-comments.repository.js';
import { UpdateCommentsService } from './update-comments.service.js';
import type { UpdatesService } from './updates.service.js';

const owner: Member = {
  id: 'p3',
  fullName: 'Owner',
  role: 'owner',
  isReview: false,
};
const REFUSED = {
  status: 400,
  response: expect.objectContaining({
    errorCode: 'words_not_allowed',
    fields: ['body'],
  }),
};

function setUp(repository: Record<string, unknown> = {}) {
  const comments = {
    find: vi.fn().mockResolvedValue({ id: 'c1', profileId: owner.id }),
    findByClientId: vi.fn().mockResolvedValue(undefined),
    create: vi.fn().mockResolvedValue({ id: 'c1', updateId: 'u1' }),
    edit: vi.fn().mockResolvedValue(true),
    ...repository,
  };
  const service = new UpdateCommentsService(
    comments as unknown as UpdateCommentsRepository,
    { findVisible: vi.fn() } as unknown as UpdatesService,
    { authorize: vi.fn() } as unknown as AuthorizationService,
    { url: vi.fn().mockResolvedValue(null) } as unknown as PhotoFiles,
  );
  return { service, comments };
}

describe('UpdateCommentsService: the word filter (decision 0116)', () => {
  it('refuses a comment, a reply and an edit with a blocked word, and saves nothing', async () => {
    const { service, comments } = setUp();
    const rude = 'What a shitty ride';
    await expect(service.create(owner, 'u1', rude)).rejects.toMatchObject(
      REFUSED,
    );
    await expect(service.create(owner, 'u1', rude, 'c1')).rejects.toMatchObject(
      REFUSED,
    );
    await expect(service.edit(owner, 'u1', 'c1', rude)).rejects.toMatchObject(
      REFUSED,
    );
    expect(comments.create).not.toHaveBeenCalled();
    expect(comments.edit).not.toHaveBeenCalled();
  });

  it('saves ordinary words as before', async () => {
    const { service, comments } = setUp();
    await service.create(owner, 'u1', 'The filly from Scunthorpe');
    await service.edit(owner, 'u1', 'c1', 'The mare from Sussex');
    expect(comments.create).toHaveBeenCalledOnce();
    expect(comments.edit).toHaveBeenCalledOnce();
  });

  it('still answers the first comment when it is sent again, even if the list has grown since', async () => {
    const { service, comments } = setUp({
      findByClientId: vi.fn().mockResolvedValue({ id: 'c1', updateId: 'u1' }),
    });
    const again = await service.create(owner, 'u1', 'Shit', undefined, 'one');
    expect(again.id).toBe('c1');
    expect(comments.findByClientId).toHaveBeenCalledExactlyOnceWith(
      'p3',
      'one',
    );
    expect(comments.create).not.toHaveBeenCalled();
  });

  it('refuses a send id that belongs to a comment on another update', async () => {
    const { service, comments } = setUp({
      findByClientId: vi.fn().mockResolvedValue({ id: 'c1', updateId: 'u2' }),
    });
    await expect(
      service.create(owner, 'u1', 'Looks well', undefined, 'one'),
    ).rejects.toMatchObject({ status: 409 });
    expect(comments.create).not.toHaveBeenCalled();
  });

  it('answers "not found" before looking at the words', async () => {
    const { service } = setUp({ find: vi.fn().mockResolvedValue(undefined) });
    await expect(service.edit(owner, 'u1', 'c1', 'fuck')).rejects.toMatchObject(
      { status: 404 },
    );
  });
});
