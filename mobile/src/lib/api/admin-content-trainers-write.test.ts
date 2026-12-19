import type { ContentWrite } from '@/lib/api/admin-content-write';
import type { ApiRequest } from '@/lib/api/client';
import { savedTrainer, trainerBody, trainerWrites } from '@/lib/api/admin-content-trainers-write';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));
jest.mock('@/lib/content/use-content', () => ({ CONTENT_KEY: ['content'] }));

const ID = '0193a1f2-6c1e-7a3b-8d11-2f6b7c9e0a41';
const FIELDS = { fullName: 'Karl Burke', fullNameAr: 'كارل بيرك', country: 'uk' } as const;

function fakeWrite() {
  return jest.fn((_path: string, _request: ApiRequest): Promise<ContentWrite> =>
    Promise.resolve({ ok: true, data: null }),
  );
}

describe('trainerBody', () => {
  it('sends an empty optional box as null, and nothing that is not a box', () => {
    expect(trainerBody(FIELDS)).toEqual({
      fullName: 'Karl Burke',
      fullNameAr: 'كارل بيرك',
      country: 'uk',
      knownFor: null,
      bioEn: null,
      bioAr: null,
      photoAltEn: null,
      photoAltAr: null,
    });
  });
});

describe('trainerWrites', () => {
  it('creates with a post and edits with a patch that carries the version', async () => {
    const write = fakeWrite();
    const writes = trainerWrites(write);
    await writes.create(FIELDS);
    await writes.edit(ID, { ...FIELDS, knownFor: 'Miss Yechance' }, 3);
    expect(write.mock.calls[0]).toEqual(['/admin/content/trainers', { post: trainerBody(FIELDS) }]);
    expect(write.mock.calls[1]).toEqual([
      `/admin/content/trainers/${ID}`,
      { patch: { ...trainerBody({ ...FIELDS, knownFor: 'Miss Yechance' }), expectedVersion: 3 } },
    ]);
  });

  it('puts the horses in order with the version, and the order of one country', async () => {
    const write = fakeWrite();
    const writes = trainerWrites(write);
    await writes.setHorses(ID, ['b', 'a'], 4);
    await writes.reorder('france', ['x', 'y']);
    expect(write.mock.calls[0]).toEqual([
      `/admin/content/trainers/${ID}/horses`,
      { put: { horseIds: ['b', 'a'], expectedVersion: 4 } },
    ]);
    expect(write.mock.calls[1]).toEqual([
      '/admin/content/trainers/order',
      { put: { country: 'france', ids: ['x', 'y'] } },
    ]);
  });

  it('hides with a delete and brings back with a post', async () => {
    const write = fakeWrite();
    const writes = trainerWrites(write);
    await writes.hide(ID);
    await writes.restore(ID);
    expect(write.mock.calls[0]).toEqual([`/admin/content/trainers/${ID}`, { remove: true }]);
    expect(write.mock.calls[1]).toEqual([`/admin/content/trainers/${ID}/restore`, { post: {} }]);
  });

  it('encodes an id into the address', async () => {
    const write = fakeWrite();
    await trainerWrites(write).hide('a/b');
    expect(write).toHaveBeenCalledWith('/admin/content/trainers/a%2Fb', { remove: true });
  });
});

describe('savedTrainer', () => {
  it('reads the trainer out of a good answer and nothing out of a refusal or an empty answer', () => {
    const data = {
      id: ID,
      fullName: 'Karl Burke',
      fullNameAr: 'كارل بيرك',
      country: 'uk',
      horseIds: [],
      hidden: false,
      version: 2,
    };
    expect(savedTrainer({ ok: true, data })?.version).toBe(2);
    expect(savedTrainer({ ok: true, data: null })).toBeUndefined();
    expect(savedTrainer({ ok: false, problem: 'conflict' })).toBeUndefined();
  });
});
