import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';
import {
  likersDeadEnd,
  likersOf,
  likersQuery,
  LIKERS_PER_PAGE,
  loadLikers,
  readLiker,
  readLikersPage,
} from '@/lib/api/likers';
import type { Session } from '@/lib/session';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const UPDATE = '01900000-0000-7000-8000-0000000000a1';
const KHADIJA = '01900000-0000-7000-8000-0000000000b1';
const KARL = '01900000-0000-7000-8000-0000000000b2';
const CURSOR = `2026-12-16T09:30:00.123Z_${KHADIJA}`;

const khadija = { id: KHADIJA, fullName: 'Khadija', role: 'owner' };
const karl = { id: KARL, fullName: 'Karl Burke', role: 'trainer' };

const answer = (result: ApiAnswer) =>
  jest.fn((_path: string, _request?: ApiRequest) => Promise.resolve(result));

const session: Session = { userId: KARL, role: 'trainer', fullName: 'Karl Burke' };

describe('readLiker', () => {
  it('keeps the id, name and role, and never more', () => {
    expect(readLiker({ ...khadija, email: 'k@example.com' })).toEqual({
      id: KHADIJA,
      name: 'Khadija',
      role: 'owner',
    });
  });

  it('drops a row with a bad id, no name or an unknown role', () => {
    expect(readLiker({ ...khadija, id: 'khadija' })).toBeUndefined();
    expect(readLiker({ ...khadija, fullName: '' })).toBeUndefined();
    expect(readLiker({ ...khadija, role: 'user' })).toBeUndefined();
    expect(readLiker(null)).toBeUndefined();
  });
});

describe('readLikersPage', () => {
  it('reads the rows and the next cursor, dropping only the bad rows', () => {
    expect(readLikersPage({ items: [khadija, { id: 1 }, karl], next: CURSOR })).toEqual({
      likers: [
        { id: KHADIJA, name: 'Khadija', role: 'owner' },
        { id: KARL, name: 'Karl Burke', role: 'trainer' },
      ],
      next: CURSOR,
    });
    expect(readLikersPage({ items: [], next: null })).toEqual({ likers: [], next: null });
  });

  it('refuses an answer that is not a page', () => {
    expect(readLikersPage([khadija])).toBeUndefined();
    expect(readLikersPage({ items: [khadija] })).toBeUndefined();
    expect(readLikersPage({ items: 'none', next: null })).toBeUndefined();
  });
});

describe('loadLikers', () => {
  it('asks for the first page, then the page after the cursor', async () => {
    const call = answer({ ok: true, data: { items: [khadija], next: null } });
    await loadLikers(UPDATE, null, call);
    expect(call).toHaveBeenLastCalledWith(`/updates/${UPDATE}/likes?limit=${LIKERS_PER_PAGE}`);
    await loadLikers(UPDATE, CURSOR, call);
    expect(call).toHaveBeenLastCalledWith(
      `/updates/${UPDATE}/likes?limit=${LIKERS_PER_PAGE}&after=${encodeURIComponent(CURSOR)}`,
    );
  });

  it('never sends an id our server would refuse', async () => {
    const call = answer({ ok: true, data: null });
    await expect(loadLikers('../members', null, call)).rejects.toEqual(new ApiFailure('not-found'));
    expect(call).not.toHaveBeenCalled();
  });

  it('passes on the problem, and treats a wrong shape as a busy server', async () => {
    await expect(
      loadLikers(UPDATE, null, answer({ ok: false, problem: 'refused' })),
    ).rejects.toEqual(new ApiFailure('refused'));
    await expect(loadLikers(UPDATE, null, answer({ ok: true, data: [] }))).rejects.toEqual(
      new ApiFailure('unavailable'),
    );
  });
});

describe('likersQuery', () => {
  it('saves the list under the person who asks, and asks only when signed in with a real id', () => {
    expect(likersQuery(session, UPDATE)).toEqual({
      key: ['update-likers', KARL, UPDATE],
      id: UPDATE,
      on: true,
    });
    expect(likersQuery(undefined, UPDATE).on).toBe(false);
    expect(likersQuery(session, 'not-an-id').on).toBe(false);
  });
});

describe('likersOf', () => {
  it('joins the pages in order and shows nobody twice', () => {
    const one = { id: KHADIJA, name: 'Khadija', role: 'owner' } as const;
    const two = { id: KARL, name: 'Karl Burke', role: 'trainer' } as const;
    const data = {
      pages: [
        { likers: [one], next: CURSOR },
        { likers: [one, two], next: null },
      ],
      pageParams: [null, CURSOR],
    };
    expect(likersOf(data)).toEqual([one, two]);
    expect(likersOf(undefined)).toBeUndefined();
  });
});

describe('likersDeadEnd', () => {
  it('stops trying for a removed update or a refusal, never for a lost connection', () => {
    expect(likersDeadEnd(new ApiFailure('not-found'))).toBe('gone');
    expect(likersDeadEnd(new ApiFailure('refused'))).toBe('refused');
    expect(likersDeadEnd(new ApiFailure('network'))).toBeUndefined();
    expect(likersDeadEnd(new Error('boom'))).toBeUndefined();
  });
});
