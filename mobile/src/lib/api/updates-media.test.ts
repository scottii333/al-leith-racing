import { readUpdate } from '@/lib/api/updates';

const ID = '01900000-0000-7000-8000-0000000000a1';
const TRAINER = '01900000-0000-7000-8000-00000000000c';
const CLIP = 'https://assets.mixkit.co/clip.mp4';
const STILL = 'https://assets.mixkit.co/clip.jpg';
const row = {
  id: ID,
  createdAt: '2026-12-16T09:30:00.000Z',
  trainer: { id: TRAINER, fullName: 'Karl Burke' },
  horse: { id: 'h-1', slug: 'miss-yechance', name: 'Miss Yechance' },
  likeCount: 2,
  commentCount: 1,
  likedByMe: true,
  seenByMe: true,
  description: 'Morning gallop',
  feeling: 'proud',
  media: [{ id: 'v-1', kind: 'video', position: 0, seconds: 20, url: CLIP, posterUrl: STILL }],
};

describe('readUpdate files, feeling and horse', () => {
  it('keeps an update with no horse, and ignores a feeling we do not know', () => {
    const update = readUpdate({ ...row, horse: null, feeling: 'angry', description: '  ' });
    expect(update).toMatchObject({ id: ID, horse: undefined, feeling: undefined });
    expect(update?.description).toBeUndefined();
  });

  it('reads a photo, and drops a file of a kind we do not know', () => {
    const update = readUpdate({
      ...row,
      media: [
        { id: 'p', kind: 'photo', position: 0, url: `${CLIP}.jpg` },
        { id: 'x', kind: 'audio', position: 1, url: CLIP },
      ],
    });
    expect(update?.media).toEqual([
      { id: 'p', kind: 'photo', url: `${CLIP}.jpg`, posterUrl: undefined, seconds: undefined },
    ]);
  });

  it('keeps a file that cannot be shown, and never a link that is not secure', () => {
    const update = readUpdate({
      ...row,
      media: [
        { id: 'v-1', kind: 'video', position: 0, seconds: 20, url: null, posterUrl: null },
        { id: 'v-2', kind: 'video', position: 1, url: 'http://example.com/clip.mp4' },
        { id: 'v-3', kind: 'video', position: 2, url: CLIP, posterUrl: 'javascript:alert(1)' },
      ],
    });
    expect(update?.media).toEqual([
      { id: 'v-1', kind: 'video', url: undefined, posterUrl: undefined, seconds: 20 },
      { id: 'v-2', kind: 'video', url: undefined, posterUrl: undefined, seconds: undefined },
      { id: 'v-3', kind: 'video', url: CLIP, posterUrl: undefined, seconds: undefined },
    ]);
  });

  it('drops a file with no id, since an edit could not keep it', () => {
    const update = readUpdate({ ...row, media: [{ kind: 'photo', position: 0, url: CLIP }] });
    expect(update?.media).toEqual([]);
  });

  it('reads when it was last edited and the horse id, and nothing for a bad date', () => {
    expect(readUpdate({ ...row, editedAt: '2026-12-17T10:00:00.000Z' })).toMatchObject({
      editedAt: '2026-12-17T10:00:00.000Z',
      horseId: 'h-1',
    });
    expect(readUpdate({ ...row, editedAt: null })?.editedAt).toBeUndefined();
    expect(readUpdate({ ...row, editedAt: 'yesterday' })?.editedAt).toBeUndefined();
    expect(readUpdate({ ...row, horse: null })?.horseId).toBeUndefined();
  });

  it('keeps an update when the answer has no list of files', () => {
    expect(readUpdate({ ...row, media: 'none' })?.media).toEqual([]);
  });

  it('puts the files in their order', () => {
    const update = readUpdate({
      ...row,
      media: [
        { id: 'second', kind: 'video', position: 1, url: `${CLIP}?2` },
        { id: 'first', kind: 'video', position: 0, url: `${CLIP}?1` },
      ],
    });
    expect(update?.media.map((file) => file.url)).toEqual([`${CLIP}?1`, `${CLIP}?2`]);
  });
});
