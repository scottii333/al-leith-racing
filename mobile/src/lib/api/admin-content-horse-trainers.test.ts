import {
  loadHorseTrainers,
  readHorseTrainer,
  trainerNamesOf,
} from '@/lib/api/admin-content-horse-trainers';
import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const HORSE = '0193a1f2-7d00-7000-8000-00000000a001';
const OTHER = '0193a1f2-7d00-7000-8000-00000000a002';
const row = (n: number, fullName: string, hidden: boolean, horseIds: string[]) => ({
  id: `0193a1f2-6c1e-7a3b-8d11-2f6b7c9e0a4${n}`,
  fullName,
  hidden,
  horseIds,
  country: 'uk',
});

const serverSays = (answer: ApiAnswer) =>
  jest.fn((_path: string, _request?: ApiRequest) => Promise.resolve(answer));

describe('readHorseTrainer', () => {
  it('reads the name and the horses', () => {
    expect(readHorseTrainer(row(1, 'Karl Burke', false, [HORSE, 'bad']))?.horseIds).toEqual([
      HORSE,
    ]);
  });

  it('leaves out a row that is not a trainer', () => {
    expect(readHorseTrainer({ id: 'x' })).toBeUndefined();
    expect(
      readHorseTrainer({ ...row(1, 'Karl Burke', false, []), horseIds: 'no' }),
    ).toBeUndefined();
  });
});

describe('loadHorseTrainers', () => {
  it('asks for the trainers and drops a bad row', async () => {
    const call = serverSays({ ok: true, data: { items: [row(1, 'Karl Burke', false, []), 7] } });
    await expect(loadHorseTrainers(call)).resolves.toHaveLength(1);
    expect(call).toHaveBeenCalledWith('/admin/content/trainers');
  });

  it('fails with the problem, or as a busy server for a wrong shape', async () => {
    await expect(loadHorseTrainers(serverSays({ ok: false, problem: 'network' }))).rejects.toEqual(
      new ApiFailure('network'),
    );
    await expect(loadHorseTrainers(serverSays({ ok: true, data: {} }))).rejects.toEqual(
      new ApiFailure('unavailable'),
    );
  });
});

describe('trainerNamesOf', () => {
  const trainers = [
    readHorseTrainer(row(1, 'Antonio Cintra', false, [HORSE, OTHER])),
    readHorseTrainer(row(2, 'Doug Watson', false, [OTHER])),
    readHorseTrainer(row(3, 'Karl Burke', true, [HORSE])),
    readHorseTrainer(row(4, 'Mike de Kock', false, [HORSE])),
  ].filter((trainer) => trainer !== undefined);

  it('names the shown trainers of the horse in team order, leaving out a hidden one', () => {
    expect(trainerNamesOf(HORSE, trainers)).toEqual(['Antonio Cintra', 'Mike de Kock']);
  });

  it('gives nobody for a horse no one trains', () => {
    expect(trainerNamesOf('0193a1f2-7d00-7000-8000-00000000a099', trainers)).toEqual([]);
  });
});
