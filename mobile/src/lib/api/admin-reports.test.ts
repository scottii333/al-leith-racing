import {
  closeReport,
  listsAfterClose,
  loadOpenReportCount,
  loadReportsPage,
  REPORTS_PAGE_SIZE,
  reportsQuery,
} from '@/lib/api/admin-reports';
import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const REPORT = '01900000-0000-7000-8000-0000000000d1';
const ADMIN = '01900000-0000-7000-8000-0000000000b3';

const answer = (result: ApiAnswer) =>
  jest.fn((_path: string, _request?: ApiRequest) => Promise.resolve(result));

describe('loadReportsPage', () => {
  it('asks for the first page, then the page after the cursor', async () => {
    const call = answer({ ok: true, data: { items: [], next: null } });
    await loadReportsPage(undefined, call);
    expect(call).toHaveBeenLastCalledWith(`/reports?limit=${REPORTS_PAGE_SIZE}`);
    await loadReportsPage(`open_${REPORT}`, call);
    expect(call).toHaveBeenLastCalledWith(
      `/reports?limit=${REPORTS_PAGE_SIZE}&after=open_${REPORT}`,
    );
  });

  it('passes on the problem, and treats a wrong shape as a busy server', async () => {
    await expect(
      loadReportsPage(undefined, answer({ ok: false, problem: 'refused' })),
    ).rejects.toEqual(new ApiFailure('refused'));
    await expect(loadReportsPage(undefined, answer({ ok: true, data: 'x' }))).rejects.toEqual(
      new ApiFailure('unavailable'),
    );
  });
});

describe('loadOpenReportCount', () => {
  it('reads the count, and refuses a wrong shape', async () => {
    await expect(loadOpenReportCount(answer({ ok: true, data: { count: 3 } }))).resolves.toBe(3);
    await expect(loadOpenReportCount(answer({ ok: true, data: { count: -1 } }))).rejects.toEqual(
      new ApiFailure('unavailable'),
    );
  });
});

describe('closeReport', () => {
  it('sends the decision and says how it ended', async () => {
    const call = answer({ ok: true, data: { closed: 1 } });
    await expect(closeReport(REPORT, 'no_action', call)).resolves.toBe('closed');
    expect(call).toHaveBeenLastCalledWith(`/reports/${REPORT}/close`, {
      post: { action: 'no_action' },
    });
    await expect(
      closeReport(REPORT, 'remove_content', answer({ ok: false, problem: 'conflict' })),
    ).resolves.toBe('already-closed');
    await expect(
      closeReport(REPORT, 'remove_access', answer({ ok: false, problem: 'not-found' })),
    ).resolves.toBe('gone');
    await expect(
      closeReport(REPORT, 'no_action', answer({ ok: false, problem: 'network' })),
    ).resolves.toBe('network');
  });
});

describe('reportsQuery', () => {
  it('asks only for the system admin, under their own id', () => {
    expect(reportsQuery({ userId: ADMIN, role: 'system_admin' })).toEqual({
      key: ['reports', ADMIN],
      on: true,
    });
    expect(reportsQuery({ userId: ADMIN, role: 'owner' }).on).toBe(false);
    expect(reportsQuery(undefined).on).toBe(false);
  });
});

describe('listsAfterClose', () => {
  it('renews every list a close changes, and nothing after a sign-out', () => {
    expect(listsAfterClose('closed')).toEqual([
      'reports',
      'updates',
      'members',
      'trainer-accounts',
      'admin-record',
    ]);
    expect(listsAfterClose('signed-out')).toEqual([]);
  });
});
