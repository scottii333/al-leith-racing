import { loadRecordPage, RECORD_PAGE_SIZE, recordQuery } from '@/lib/api/admin-record';
import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const ADMIN = '01900000-0000-7000-8000-0000000000b3';

const answer = (result: ApiAnswer) =>
  jest.fn((_path: string, _request?: ApiRequest) => Promise.resolve(result));

describe('loadRecordPage', () => {
  it('asks for the first page, then the page after the cursor', async () => {
    const call = answer({ ok: true, data: { items: [], next: null } });
    await loadRecordPage(undefined, call);
    expect(call).toHaveBeenLastCalledWith(`/audit-log?limit=${RECORD_PAGE_SIZE}`);
    await loadRecordPage('37', call);
    expect(call).toHaveBeenLastCalledWith(`/audit-log?limit=${RECORD_PAGE_SIZE}&after=37`);
  });

  it('passes on the problem, and treats a wrong shape as a busy server', async () => {
    await expect(
      loadRecordPage(undefined, answer({ ok: false, problem: 'refused' })),
    ).rejects.toEqual(new ApiFailure('refused'));
    await expect(loadRecordPage(undefined, answer({ ok: true, data: 'x' }))).rejects.toEqual(
      new ApiFailure('unavailable'),
    );
  });
});

describe('recordQuery', () => {
  it('asks only for the system admin, under their own id', () => {
    expect(recordQuery({ userId: ADMIN, role: 'system_admin' })).toEqual({
      key: ['admin-record', ADMIN],
      on: true,
    });
    expect(recordQuery({ userId: ADMIN, role: 'owner' }).on).toBe(false);
    expect(recordQuery(undefined).on).toBe(false);
  });
});
