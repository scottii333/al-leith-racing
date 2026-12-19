import { adminContentQuery, loadContentCounts } from '@/lib/api/admin-content-counts';
import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const ADMIN = '01900000-0000-7000-8000-0000000000b3';

const STABLE = {
  horsesTotal: 103,
  stables: 14,
  countries: 4,
  winsTotal: 29,
  uae: { wins: 16, runs: 82, placings: 19, prizeAed: 2280470 },
  europe: { franceWins: 8, ukWins: 5, placings: 28 },
  asOf: '2026-12-12',
  version: 3,
  updatedAt: '2026-12-20T09:14:02.511Z',
};

const yes = (data: unknown): ApiAnswer => ({ ok: true, data });

/** A fake server that answers each address from a table, and records what was asked. */
function fakeServer(answers: Record<string, ApiAnswer>) {
  return jest.fn((path: string, _request?: ApiRequest) =>
    Promise.resolve(answers[path] ?? ({ ok: false, problem: 'not-found' } as ApiAnswer)),
  );
}

const WORKING = {
  '/admin/content/trainers': yes({ items: [], total: 14 }),
  '/admin/content/horses': yes({ items: [], total: 55 }),
  '/admin/content/wins': yes({ items: [], total: 22 }),
  '/admin/content/stable-facts': yes(STABLE),
};

describe('loadContentCounts', () => {
  it('reads the three totals and counts the eleven stable numbers', async () => {
    const call = fakeServer(WORKING);
    await expect(loadContentCounts(call)).resolves.toEqual({
      trainers: 14,
      horses: 55,
      wins: 22,
      stable: 11,
    });
    expect(call.mock.calls.map(([path]) => path).sort()).toEqual(Object.keys(WORKING).sort());
  });

  it('fails the whole page when one answer is a problem, and passes the problem on', async () => {
    const call = fakeServer({
      ...WORKING,
      '/admin/content/wins': { ok: false, problem: 'network' },
    });
    await expect(loadContentCounts(call)).rejects.toEqual(new ApiFailure('network'));
  });

  it('treats an answer of the wrong shape as a busy server', async () => {
    for (const path of Object.keys(WORKING)) {
      const call = fakeServer({ ...WORKING, [path]: yes({ total: 'many', note: 'x' }) });
      await expect(loadContentCounts(call)).rejects.toEqual(new ApiFailure('unavailable'));
    }
    const negative = fakeServer({ ...WORKING, '/admin/content/horses': yes({ total: -1 }) });
    await expect(loadContentCounts(negative)).rejects.toEqual(new ApiFailure('unavailable'));
  });

  it('does not count the version as a stable number', async () => {
    const call = fakeServer({ ...WORKING, '/admin/content/stable-facts': yes({ version: 9 }) });
    await expect(loadContentCounts(call)).rejects.toEqual(new ApiFailure('unavailable'));
  });
});

describe('adminContentQuery', () => {
  it('asks only for the system admin, under their own id', () => {
    expect(adminContentQuery({ userId: ADMIN, role: 'system_admin' })).toEqual({
      key: ['admin-content', ADMIN],
      on: true,
    });
    expect(adminContentQuery({ userId: ADMIN, role: 'trainer' }).on).toBe(false);
    expect(adminContentQuery(undefined).on).toBe(false);
  });
});
