import {
  createHorseRequest,
  HIDE_HORSE,
  HORSES_PATH,
  isHorseName,
  loadContentHorses,
  readContentHorse,
  readContentHorseList,
  RESTORE_HORSE,
  tidyHorseName,
  updateHorseRequest,
} from '@/lib/api/admin-content-horses';
import { writeContent } from '@/lib/api/admin-content-write';
import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));
jest.mock('@/lib/content/use-content', () => ({ CONTENT_KEY: ['content'] }));

const ID = '0193a1f2-7d00-7000-8000-00000000a001';
const ROW = {
  id: ID,
  slug: 'miss-yechance',
  name: 'Miss Yechance',
  bredIn: 'GB',
  hidden: false,
  version: 3,
  updatedAt: '2026-12-20T09:14:02.511Z',
};

const serverSays = (answer: ApiAnswer) =>
  jest.fn((_path: string, _request?: ApiRequest) => Promise.resolve(answer));

describe('readContentHorse', () => {
  it('reads a horse with its version and whether it is hidden', () => {
    expect(readContentHorse(ROW)).toEqual({
      id: ID,
      name: 'Miss Yechance',
      bredIn: 'GB',
      hidden: false,
      version: 3,
    });
  });

  it('reads a horse with no country, or one we do not know, as not set', () => {
    expect(readContentHorse({ ...ROW, bredIn: null })?.bredIn).toBeUndefined();
    expect(readContentHorse({ ...ROW, bredIn: 'MOON' })?.bredIn).toBeUndefined();
  });

  it.each([
    ['an id that is not one', { ...ROW, id: 'x' }],
    ['no name', { ...ROW, name: ' ' }],
    ['no version', { ...ROW, version: undefined }],
    ['a version of 0', { ...ROW, version: 0 }],
    ['hidden as a word', { ...ROW, hidden: 'no' }],
    ['not an object', 'horse'],
  ])('leaves out a row with %s', (_why, row) => {
    expect(readContentHorse(row)).toBeUndefined();
  });
});

describe('readContentHorseList', () => {
  it('keeps the good rows when one is bad', () => {
    const list = readContentHorseList({
      items: [ROW, { id: 1 }, { ...ROW, id: ID.replace('1', '2') }],
    });
    expect(list).toHaveLength(2);
  });

  it('gives nothing when the answer is not a list', () => {
    expect(readContentHorseList({ total: 3 })).toBeUndefined();
    expect(readContentHorseList(null)).toBeUndefined();
  });
});

describe('loadContentHorses', () => {
  it('asks the admin address and reads the list', async () => {
    const call = serverSays({ ok: true, data: { items: [ROW], total: 1 } });
    await expect(loadContentHorses(call)).resolves.toHaveLength(1);
    expect(call).toHaveBeenCalledWith(HORSES_PATH);
  });

  it('passes the problem on, and treats a wrong shape as a busy server', async () => {
    await expect(loadContentHorses(serverSays({ ok: false, problem: 'network' }))).rejects.toEqual(
      new ApiFailure('network'),
    );
    await expect(loadContentHorses(serverSays({ ok: true, data: 'no' }))).rejects.toEqual(
      new ApiFailure('unavailable'),
    );
  });
});

describe('the name rule', () => {
  it('tidies spaces', () => {
    expect(tidyHorseName('  Al   Aseel ')).toBe('Al Aseel');
  });

  it.each(['Al Aseel', "O'Brien", 'St. Nicholas', 'Zéphyr-Bleu'])('takes %s', (name) => {
    expect(isHorseName(name)).toBe(true);
  });

  it.each(['', '   ', 'الأصيل', 'Horse 2', 'A'.repeat(31), 'Dash\u202eEvil'])(
    'refuses %j',
    (name) => {
      expect(isHorseName(name)).toBe(false);
    },
  );
});

describe('the requests', () => {
  it('adds a horse with a tidy name and sends an unset country as null', () => {
    expect(createHorseRequest({ name: ' Al  Aseel ', bredIn: undefined })).toEqual({
      post: { name: 'Al Aseel', bredIn: null },
    });
    expect(createHorseRequest({ name: 'Vercors', bredIn: 'IRE' })).toEqual({
      post: { name: 'Vercors', bredIn: 'IRE' },
    });
  });

  it('saves an edit with the version the horse was opened at', () => {
    expect(updateHorseRequest({ name: 'Vercors', bredIn: undefined }, 3)).toEqual({
      patch: { name: 'Vercors', bredIn: null, expectedVersion: 3 },
    });
  });

  it('hides with a DELETE and brings back with a POST', () => {
    expect(HIDE_HORSE).toEqual({ remove: true });
    expect(RESTORE_HORSE).toEqual({ post: {} });
  });
});

describe('sending a change', () => {
  it('says someone changed it first on a version conflict', async () => {
    const call = serverSays({ ok: false, problem: 'conflict', code: 'version_conflict' });
    await expect(
      writeContent(
        `${HORSES_PATH}/${ID}`,
        updateHorseRequest({ name: 'Vercors', bredIn: 'IRE' }, 2),
        call,
      ),
    ).resolves.toEqual({ ok: false, problem: 'conflict' });
  });

  it('says a name is taken, and that a horse a shown win uses cannot be hidden', async () => {
    const taken = serverSays({ ok: false, problem: 'conflict', code: 'name_taken' });
    await expect(
      writeContent(HORSES_PATH, createHorseRequest({ name: 'Vercors', bredIn: undefined }), taken),
    ).resolves.toEqual({
      ok: false,
      problem: 'name_taken',
    });
    const inUse = serverSays({ ok: false, problem: 'conflict', code: 'horse_in_use' });
    await expect(writeContent(`${HORSES_PATH}/${ID}`, HIDE_HORSE, inUse)).resolves.toEqual({
      ok: false,
      problem: 'horse_in_use',
    });
  });
});
