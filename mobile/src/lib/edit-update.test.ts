import { sampleBook, sampleId } from '@/lib/api/samples/sample-book';
import { loadUpdate } from '@/lib/api/updates';
import {
  editUpdate,
  heldMedia,
  isKept,
  someNotLoaded,
  type EditMedia,
  type KeptMedia,
} from '@/lib/edit-update';
import type { PickedMedia } from '@/lib/pick-photo';

import samples from '../../../backend/samples/updates.json';

const kept = (id: string, kind: 'photo' | 'video' = 'photo'): KeptMedia => ({
  id,
  kind,
  uri: `https://cdn.example.com/${id}`,
});
const photo: PickedMedia = {
  uri: 'file:///a.jpg',
  width: 10,
  height: 10,
  kind: 'photo',
  mimeType: 'image/jpeg',
  bytes: 1000,
};
const video: PickedMedia = {
  uri: 'file:///b.mov',
  width: 10,
  height: 10,
  kind: 'video',
  bytes: 5000,
  seconds: 12,
};

function parts(overrides: { upload?: boolean; save?: unknown } = {}) {
  let n = 0;
  const call = jest.fn((path: string) =>
    Promise.resolve(
      path === '/updates/uploads'
        ? {
            ok: true,
            data: {
              key: `updates/t/${++n}.jpg`,
              uploadUrl: `https://bucket.s3.example.com/${n}?signed`,
              headers: { 'Content-Type': 'x' },
            },
          }
        : (overrides.save ?? { ok: true, data: {} }),
    ),
  );
  const upload = jest.fn().mockResolvedValue(overrides.upload ?? true);
  return { call, upload, sizeOf: jest.fn(() => 777) };
}

describe('isKept', () => {
  it('tells a file the update holds from one just chosen', () => {
    expect(isKept(kept('m-1'))).toBe(true);
    expect(isKept(photo)).toBe(false);
  });
});

describe('editUpdate', () => {
  it('sends only the new files, and keeps the order of old and new', async () => {
    const p = parts();
    const media: EditMedia[] = [kept('m-1'), photo, kept('m-2', 'video'), video];
    const result = await editUpdate(
      'u1',
      { media, horseId: 'h1', feeling: 'calm', description: 'Hello' },
      p as never,
    );
    expect(result).toBe('saved');
    expect(p.upload).toHaveBeenCalledTimes(2);
    expect(p.call).toHaveBeenLastCalledWith('/updates/u1', {
      patch: {
        horseId: 'h1',
        feeling: 'calm',
        description: 'Hello',
        media: [
          { id: 'm-1' },
          { key: 'updates/t/1.jpg' },
          { id: 'm-2' },
          { key: 'updates/t/2.jpg', seconds: 12 },
        ],
      },
    });
  });

  it('sends nothing to storage when only old files stay, and takes away what was cleared', async () => {
    const p = parts();
    await editUpdate('u1', { media: [kept('m-1')] }, p as never);
    expect(p.upload).not.toHaveBeenCalled();
    expect(p.call).toHaveBeenCalledTimes(1);
    expect(p.call).toHaveBeenCalledWith('/updates/u1', {
      patch: { horseId: null, feeling: null, description: null, media: [{ id: 'm-1' }] },
    });
  });

  it('changes nothing when a new file did not reach storage', async () => {
    const p = parts({ upload: false });
    expect(await editUpdate('u1', { media: [kept('m-1'), photo] }, p as never)).toBe(
      'upload-failed',
    );
    expect(p.call).toHaveBeenCalledTimes(1);
    expect(p.call).not.toHaveBeenCalledWith('/updates/u1', expect.anything());
  });

  it("stops with our server's problem when it refuses a link", async () => {
    const call = jest.fn().mockResolvedValue({ ok: false, problem: 'refused' });
    const result = await editUpdate('u1', { media: [photo] }, {
      call,
      upload: jest.fn(),
      sizeOf: () => 1,
    } as never);
    expect(result).toBe('refused');
  });

  it.each([
    [{ ok: false, problem: 'network' }, 'network'],
    [{ ok: false, problem: 'unavailable' }, 'unavailable'],
    [{ ok: false, problem: 'not-found' }, 'refused'],
  ])('turns the save answer %j into %s', async (save, expected) => {
    expect(await editUpdate('u1', { media: [kept('m-1')] }, parts({ save }) as never)).toBe(
      expected,
    );
  });
});

describe('someNotLoaded', () => {
  const unloaded: KeptMedia = { id: 'm-9', kind: 'photo' };

  it('is true only while a file with no link is in the row, so the note comes and goes with it', () => {
    expect(someNotLoaded([kept('m-1'), unloaded, photo])).toBe(true);
    expect(someNotLoaded([kept('m-1'), photo])).toBe(false);
    expect(someNotLoaded([])).toBe(false);
  });
});

describe('an edit of an update with a file our server could give no link for', () => {
  const seen = samples['one update'];
  const [clip, picture] = seen.answer.media;
  const words = 'Full Star worked well.';
  const saved = (media: { id: string }[]) => ({
    request: {
      method: 'PATCH',
      path: seen.request.path,
      body: { horseId: sampleId(11), feeling: 'proud', description: words, media },
    },
    status: 200,
    answer: seen.answer,
  });
  const { ask } = sampleBook({
    'the update': {
      ...seen,
      answer: { ...seen.answer, media: [{ ...clip, url: null, posterUrl: null }, picture] },
    },
    'new words': saved([{ id: sampleId(31) }, { id: sampleId(32) }]),
    'new words, and that file taken off': saved([{ id: sampleId(32) }]),
  });

  /** Loads the update as the app does, changes its words and its files, and saves it. */
  const edit = (name: string, change: (media: KeptMedia[]) => KeptMedia[]) =>
    ask(['the update', name], async ({ call }) => {
      const update = await loadUpdate(sampleId(21), call);
      if (!update) throw new Error('The update was not found');
      const { id, horseId, feeling } = update;
      const draft = { media: change(heldMedia(update)), horseId, feeling, description: words };
      return editUpdate(id, draft, { call, upload: jest.fn(), sizeOf: jest.fn() });
    });

  it('keeps that file, in its place, when only the words change', async () => {
    await expect(edit('new words', (media) => media)).resolves.toBe('saved');
  });

  it('takes that file off when the trainer removes it', async () => {
    const withoutIt = (media: KeptMedia[]) => media.filter((file) => file.uri);
    await expect(edit('new words, and that file taken off', withoutIt)).resolves.toBe('saved');
  });
});
