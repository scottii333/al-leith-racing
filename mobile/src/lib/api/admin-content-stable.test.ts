import {
  loadStableFacts,
  readStableFacts,
  saveStableFacts,
  stableFactsRequest,
  type StableFigures,
} from '@/lib/api/admin-content-stable';
import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));
jest.mock('@/lib/content/use-content', () => ({ CONTENT_KEY: ['content'] }));

const FIGURES: StableFigures = {
  horsesTotal: 103,
  stables: 14,
  countries: 4,
  winsTotal: 29,
  uae: { wins: 16, runs: 82, placings: 19, prizeAed: 2280470 },
  europe: { franceWins: 8, ukWins: 5, placings: 28 },
  asOf: '2026-12-12',
};

const ANSWER = { ...FIGURES, version: 3, updatedAt: '2026-12-20T09:14:02.511Z' };

const serverSays = (answer: ApiAnswer) =>
  jest.fn((_path: string, _request?: ApiRequest) => Promise.resolve(answer));

describe('readStableFacts', () => {
  it('reads the eleven figures, the day and the version', () => {
    expect(readStableFacts(ANSWER)).toEqual({ ...FIGURES, version: 3 });
  });

  it.each([
    ['nothing', undefined],
    ['a missing group', { ...ANSWER, uae: undefined }],
    ['a figure that is text', { ...ANSWER, stables: '14' }],
    ['a figure with a fraction', { ...ANSWER, stables: 1.5 }],
    ['a negative figure', { ...ANSWER, winsTotal: -1 }],
    ['a missing figure', { ...ANSWER, europe: { franceWins: 8, ukWins: 5 } }],
    ['a day that is not a day', { ...ANSWER, asOf: 'yesterday' }],
    ['a version of 0', { ...ANSWER, version: 0 }],
    ['no version', { ...ANSWER, version: undefined }],
  ])('refuses %s', (_name, data) => {
    expect(readStableFacts(data)).toBeUndefined();
  });
});

describe('loadStableFacts', () => {
  it('asks the admin address and reads the answer', async () => {
    const call = serverSays({ ok: true, data: ANSWER });
    await expect(loadStableFacts(call)).resolves.toEqual({ ...FIGURES, version: 3 });
    expect(call).toHaveBeenCalledWith('/admin/content/stable-facts');
  });

  it('fails like a busy server when the answer has the wrong shape', async () => {
    const call = serverSays({ ok: true, data: { horsesTotal: 1 } });
    await expect(loadStableFacts(call)).rejects.toEqual(new ApiFailure('unavailable'));
  });

  it('fails with the problem the server gave', async () => {
    const call = serverSays({ ok: false, problem: 'not-found' });
    await expect(loadStableFacts(call)).rejects.toEqual(new ApiFailure('not-found'));
  });
});

describe('stableFactsRequest and saveStableFacts', () => {
  it('sends the whole set with the version the admin was looking at, and nothing else', () => {
    expect(stableFactsRequest({ ...FIGURES, extra: 1 } as StableFigures, 3)).toEqual({
      put: { ...FIGURES, expectedVersion: 3 },
    });
  });

  it('puts to the stable numbers address and hands back the saved answer', async () => {
    const call = serverSays({ ok: true, data: ANSWER });
    await expect(saveStableFacts(FIGURES, 3, call)).resolves.toEqual({ ok: true, data: ANSWER });
    expect(call).toHaveBeenCalledWith('/admin/content/stable-facts', {
      put: { ...FIGURES, expectedVersion: 3 },
    });
  });

  it('says "someone changed this" on a version conflict and keeps a refusal apart', async () => {
    const conflict = serverSays({ ok: false, problem: 'conflict', code: 'version_conflict' });
    await expect(saveStableFacts(FIGURES, 2, conflict)).resolves.toEqual({
      ok: false,
      problem: 'conflict',
    });
    const refused = serverSays({ ok: false, problem: 'refused' });
    await expect(saveStableFacts(FIGURES, 3, refused)).resolves.toEqual({
      ok: false,
      problem: 'refused',
    });
  });
});
