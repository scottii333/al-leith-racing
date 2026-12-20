import type { ApiAnswer } from '@/lib/api/client';
import { horse, ID, trainer, win } from '@/lib/content/test-answer';

import { loadWinsData, readAdminWin, winOfId } from './admin-content-wins';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const adminWin = {
  ...win,
  hidden: false,
  version: 3,
  updatedAt: '2026-12-20T09:00:00.000Z',
  odds: '9/1',
};
const ok = (data: unknown): ApiAnswer => ({ ok: true, data });

function serverSays(answers: Record<string, ApiAnswer>) {
  return jest.fn((path: string) =>
    Promise.resolve(answers[path] ?? ({ ok: false, problem: 'refused' } as ApiAnswer)),
  );
}

describe('readAdminWin', () => {
  it('reads the public win with its version, odds and whether it is hidden', () => {
    expect(readAdminWin(adminWin)).toMatchObject({
      id: win.id,
      hidden: false,
      version: 3,
      odds: '9/1',
      raceNameEn: 'Prix',
    });
    expect(readAdminWin({ ...adminWin, hidden: true, odds: null })).toMatchObject({
      hidden: true,
      odds: undefined,
    });
  });

  it('gives nothing without a version of 1 or more, or when the win itself cannot be read', () => {
    expect(readAdminWin({ ...adminWin, version: 0 })).toBeUndefined();
    expect(readAdminWin({ ...adminWin, version: '3' })).toBeUndefined();
    expect(readAdminWin({ ...adminWin, raceNameAr: null })).toBeUndefined();
    expect(readAdminWin('nothing')).toBeUndefined();
  });
});

describe('loadWinsData', () => {
  const answers = {
    '/admin/content/wins': ok({ items: [adminWin, { broken: true }], total: 2 }),
    '/admin/content/horses': ok({ items: [{ ...horse, hidden: false }], total: 1 }),
    '/admin/content/trainers': ok({
      items: [{ ...trainer, hidden: true }, { id: 'x' }],
      total: 2,
    }),
  };

  it('asks the three lists and leaves out a row it cannot read', async () => {
    const call = serverSays(answers);
    const data = await loadWinsData(call);
    expect(data.wins.map((one) => one.id)).toEqual([win.id]);
    expect(data.horses).toEqual([{ id: ID(2), name: 'Miss Yechance', hidden: false }]);
    expect(data.trainers).toEqual([{ id: ID(1), name: 'Karl Burke', hidden: true }]);
    expect(call).toHaveBeenCalledTimes(3);
  });

  it('fails when a list is refused or is not a list', async () => {
    await expect(
      loadWinsData(
        serverSays({ ...answers, '/admin/content/horses': { ok: false, problem: 'network' } }),
      ),
    ).rejects.toMatchObject({ problem: 'network' });
    await expect(
      loadWinsData(serverSays({ ...answers, '/admin/content/wins': ok({ total: 1 }) })),
    ).rejects.toMatchObject({ problem: 'unavailable' });
  });
});

describe('winOfId', () => {
  it('finds the win by its id', async () => {
    const data = await loadWinsData(
      serverSays({
        '/admin/content/wins': ok({ items: [adminWin] }),
        '/admin/content/horses': ok({ items: [] }),
        '/admin/content/trainers': ok({ items: [] }),
      }),
    );
    expect(winOfId(data, win.id)?.version).toBe(3);
    expect(winOfId(data, 'other')).toBeUndefined();
    expect(winOfId(undefined, win.id)).toBeUndefined();
  });
});
