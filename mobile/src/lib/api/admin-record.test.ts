import {
  loadRecordCount,
  loadRecordPage,
  RECORD_PAGE_SIZE,
  recordQuery,
} from '@/lib/api/admin-record';
import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const ADMIN = '01900000-0000-7000-8000-0000000000b3';

const answer = (result: ApiAnswer) =>
  jest.fn((_path: string, _request?: ApiRequest) => Promise.resolve(result));

describe('loadRecordPage', () => {
  it('asks for the first page, then the page after the cursor', async () => {
    const call = answer({ ok: true, data: { items: [], next: null } });
    await loadRecordPage({}, call);
    expect(call).toHaveBeenLastCalledWith(`/audit-log?limit=${RECORD_PAGE_SIZE}`);
    await loadRecordPage({ after: '37' }, call);
    expect(call).toHaveBeenLastCalledWith(`/audit-log?limit=${RECORD_PAGE_SIZE}&after=37`);
  });

  it('adds the filter and the time zone of the phone to the question', async () => {
    const call = answer({ ok: true, data: { items: [], next: null } });
    await loadRecordPage(
      { after: '9', filter: { show: 'reports_closed', reported: 'update', month: 12, year: 2026 } },
      call,
      'Asia/Dubai',
    );
    expect(call).toHaveBeenLastCalledWith(
      `/audit-log?limit=${RECORD_PAGE_SIZE}&after=9&show=reports_closed&reported=update&year=2026&month=12&timeZone=Asia%2FDubai`,
    );
  });

  it('asks how many entries match with a page of one', async () => {
    const call = answer({ ok: true, data: { items: [], next: null, count: 6 } });
    expect(await loadRecordCount({ show: 'invites' }, call, 'UTC')).toBe(6);
    expect(call).toHaveBeenLastCalledWith('/audit-log?limit=1&show=invites');
  });

  it('passes on the problem, and treats a wrong shape as a busy server', async () => {
    await expect(loadRecordPage({}, answer({ ok: false, problem: 'refused' }))).rejects.toEqual(
      new ApiFailure('refused'),
    );
    await expect(loadRecordPage({}, answer({ ok: true, data: 'x' }))).rejects.toEqual(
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
