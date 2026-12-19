import type { ApiAnswer, ApiRequest } from '@/lib/api/client';
import { ApiFailure } from '@/lib/api/client';
import {
  horseWinsOf,
  horseWinsQuery,
  loadHorseWins,
  readHorseWin,
  readHorseWinsPage,
  WINS_PER_PAGE,
} from '@/lib/api/horse-wins';
import type { Session } from '@/lib/session';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const WIN_ID = '01900000-0000-7000-8000-0000000000c1';
const OTHER_ID = '01900000-0000-7000-8000-0000000000c2';
const HORSE_ID = '01900000-0000-7000-8000-0000000000d1';
const KARL = '01900000-0000-7000-8000-0000000000b2';
const CURSOR = `2026-12-18_${WIN_ID}`;

const row = {
  id: WIN_ID,
  horseId: HORSE_ID,
  raceName: 'Test race',
  racecourse: 'Meydan',
  country: 'AE',
  raceDate: '2026-12-18',
  level: 'G2',
  jockey: null,
  metres: 1600,
  winningTime: '1:36.20',
  margin: null,
  odds: null,
  fieldSize: null,
  surface: 'turf',
  prize: null,
  report: null,
  createdAt: '2026-12-19T10:00:00.000Z',
};

const answer = (result: ApiAnswer) =>
  jest.fn((_path: string, _request?: ApiRequest) => Promise.resolve(result));
const session: Session = { userId: KARL, role: 'trainer', fullName: 'Karl Burke' };

describe('readHorseWin', () => {
  it('keeps the fields the Record shows, and nothing more', () => {
    expect(readHorseWin(row)).toEqual({
      id: WIN_ID,
      horseId: HORSE_ID,
      raceName: 'Test race',
      racecourse: 'Meydan',
      country: 'AE',
      raceDate: '2026-12-18',
      level: 'G2',
      jockey: undefined,
      metres: 1600,
      winningTime: '1:36.20',
      margin: undefined,
      odds: undefined,
      fieldSize: undefined,
      surface: 'turf',
      prize: undefined,
      report: undefined,
    });
  });

  it('drops a row with a bad id, a missing name, an unknown country or a bad day', () => {
    expect(readHorseWin({ ...row, id: 'one' })).toBeUndefined();
    expect(readHorseWin({ ...row, raceName: ' ' })).toBeUndefined();
    expect(readHorseWin({ ...row, country: 'XX' })).toBeUndefined();
    expect(readHorseWin({ ...row, raceDate: '18 Dec' })).toBeUndefined();
    expect(readHorseWin(null)).toBeUndefined();
  });

  it('ignores a level or surface it does not know instead of dropping the win', () => {
    const win = readHorseWin({ ...row, level: 'G9', surface: 'ice' });
    expect(win?.raceName).toBe('Test race');
    expect(win?.level).toBeUndefined();
    expect(win?.surface).toBeUndefined();
  });
});

describe('readHorseWinsPage', () => {
  it('reads the rows and the next cursor, dropping only the bad rows', () => {
    const page = readHorseWinsPage({ items: [row, { id: 1 }], next: CURSOR });
    expect(page?.wins.map((win) => win.id)).toEqual([WIN_ID]);
    expect(page?.next).toBe(CURSOR);
    expect(readHorseWinsPage({ items: [], next: null })).toEqual({ wins: [], next: null });
  });

  it('refuses an answer that is not a page or has a cursor of a wrong shape', () => {
    expect(readHorseWinsPage([row])).toBeUndefined();
    expect(readHorseWinsPage({ items: [row] })).toBeUndefined();
    expect(readHorseWinsPage({ items: [row], next: '../x' })).toBeUndefined();
  });
});

describe('loadHorseWins', () => {
  it('asks for the first page, then the page after the cursor', async () => {
    const call = answer({ ok: true, data: { items: [row], next: null } });
    await loadHorseWins('sample-star', null, call);
    expect(call).toHaveBeenLastCalledWith(`/horses/sample-star/wins?limit=${WINS_PER_PAGE}`);
    await loadHorseWins('sample-star', CURSOR, call);
    expect(call).toHaveBeenLastCalledWith(
      `/horses/sample-star/wins?limit=${WINS_PER_PAGE}&after=${encodeURIComponent(CURSOR)}`,
    );
  });

  it('never sends a key our server would refuse', async () => {
    const call = answer({ ok: true, data: null });
    await expect(loadHorseWins('../members', null, call)).rejects.toEqual(
      new ApiFailure('not-found'),
    );
    expect(call).not.toHaveBeenCalled();
  });

  it('passes on the problem, and treats a wrong shape as a busy server', async () => {
    await expect(
      loadHorseWins('sample-star', null, answer({ ok: false, problem: 'not-found' })),
    ).rejects.toEqual(new ApiFailure('not-found'));
    await expect(
      loadHorseWins('sample-star', null, answer({ ok: true, data: [] })),
    ).rejects.toEqual(new ApiFailure('unavailable'));
  });
});

describe('horseWinsQuery', () => {
  it('saves the Record under the person who asks, and asks only when signed in with a real key', () => {
    expect(horseWinsQuery(session, 'sample-star')).toEqual({
      key: ['horse-wins', KARL, 'sample-star'],
      slug: 'sample-star',
      on: true,
    });
    expect(horseWinsQuery(undefined, 'sample-star').on).toBe(false);
    expect(horseWinsQuery(session, 'Not A Key').on).toBe(false);
    expect(horseWinsQuery(session, undefined).on).toBe(false);
  });
});

describe('horseWinsOf', () => {
  it('joins the pages in order and shows no win twice', () => {
    const one = readHorseWin(row)!;
    const two = readHorseWin({ ...row, id: OTHER_ID })!;
    const data = {
      pages: [
        { wins: [one], next: CURSOR },
        { wins: [one, two], next: null },
      ],
      pageParams: [null, CURSOR],
    };
    expect(horseWinsOf(data)).toEqual([one, two]);
    expect(horseWinsOf(undefined)).toBeUndefined();
  });
});
