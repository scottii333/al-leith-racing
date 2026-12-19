import {
  loadContentTrainers,
  readTrainer,
  readTrainerList,
  TRAINER_COUNTRIES,
} from '@/lib/api/admin-content-trainers';
import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const ID = '0193a1f2-6c1e-7a3b-8d11-2f6b7c9e0a41';
const HORSE = '0193a1f2-7d00-7000-8000-00000000a001';

const row = (extra: Record<string, unknown> = {}) => ({
  id: ID,
  slug: 'karl-burke',
  fullName: 'Karl Burke',
  fullNameAr: 'كارل بيرك',
  country: 'uk',
  knownFor: 'Miss Yechance',
  bioEn: 'Trains Miss Yechance.',
  bioAr: 'يدرب ميس يتشانس.',
  photoUrl: 'https://media.example/content/trainers/x.jpg?X-Amz-Signature=1',
  photoAltEn: 'Karl Burke in a flat cap',
  photoAltAr: 'كارل بيرك بقبعة',
  position: 1,
  horseIds: [HORSE],
  hidden: false,
  version: 3,
  updatedAt: '2026-12-20T09:14:02.511Z',
  ...extra,
});

describe('readTrainer', () => {
  it('reads a whole trainer', () => {
    expect(readTrainer(row())).toEqual({
      id: ID,
      fullName: 'Karl Burke',
      fullNameAr: 'كارل بيرك',
      country: 'uk',
      knownFor: 'Miss Yechance',
      bioEn: 'Trains Miss Yechance.',
      bioAr: 'يدرب ميس يتشانس.',
      photoUrl: 'https://media.example/content/trainers/x.jpg?X-Amz-Signature=1',
      photoAltEn: 'Karl Burke in a flat cap',
      photoAltAr: 'كارل بيرك بقبعة',
      horseIds: [HORSE],
      hidden: false,
      version: 3,
    });
  });

  it('leaves out empty optional boxes, an insecure photo link and horse ids that are not ids', () => {
    const trainer = readTrainer(
      row({
        knownFor: null,
        bioEn: null,
        photoUrl: 'http://plain.example/x.jpg',
        horseIds: [HORSE, 'x', 5],
      }),
    );
    expect(trainer).toMatchObject({ horseIds: [HORSE], hidden: false });
    expect(trainer?.knownFor).toBeUndefined();
    expect(trainer?.bioEn).toBeUndefined();
    expect(trainer?.photoUrl).toBeUndefined();
  });

  it.each([
    ['no id', { id: 'nope' }],
    ['no name', { fullName: ' ' }],
    ['no Arabic name', { fullNameAr: null }],
    ['an unknown country', { country: 'morocco' }],
    ['no version', { version: 0 }],
    ['a version that is not a whole number', { version: 1.5 }],
    ['hidden that is not true or false', { hidden: 'no' }],
    ['horseIds that is not a list', { horseIds: 'x' }],
  ])('drops a row with %s', (_name, extra) => {
    expect(readTrainer(row(extra))).toBeUndefined();
  });

  it('knows exactly the three countries of the Team page', () => {
    expect(TRAINER_COUNTRIES).toEqual(['uae', 'france', 'uk']);
  });
});

describe('readTrainerList', () => {
  it('keeps the order and drops only the bad rows', () => {
    const list = readTrainerList({
      items: [row(), row({ id: 'bad' }), row({ id: HORSE })],
      total: 3,
    });
    expect(list?.map((trainer) => trainer.id)).toEqual([ID, HORSE]);
  });

  it('is nothing when the answer is not a list', () => {
    expect(readTrainerList({ total: 1 })).toBeUndefined();
    expect(readTrainerList(null)).toBeUndefined();
  });
});

describe('loadContentTrainers', () => {
  const server = (answer: ApiAnswer) =>
    jest.fn((_path: string, _request?: ApiRequest) => Promise.resolve(answer));

  it('asks the admin list and reads it', async () => {
    const call = server({ ok: true, data: { items: [row()], total: 1 } });
    await expect(loadContentTrainers(call)).resolves.toHaveLength(1);
    expect(call).toHaveBeenCalledWith('/admin/content/trainers');
  });

  it('passes a problem on and treats a wrong shape as a busy server', async () => {
    await expect(loadContentTrainers(server({ ok: false, problem: 'network' }))).rejects.toEqual(
      new ApiFailure('network'),
    );
    await expect(loadContentTrainers(server({ ok: true, data: 'x' }))).rejects.toEqual(
      new ApiFailure('unavailable'),
    );
  });
});
