import { editUpdate, isKept, type EditMedia, type KeptMedia } from '@/lib/edit-update';
import type { PickedMedia } from '@/lib/pick-photo';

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
