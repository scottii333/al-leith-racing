import { dedupeReports, readAdminReport, readReportsPage, readTarget } from './admin-reports-read';

const REPORT = '01900000-0000-7000-8000-0000000000d1';
const UPDATE = '01900000-0000-7000-8000-0000000000a1';
const COMMENT = '01900000-0000-7000-8000-0000000000c1';
const KHADIJA = { id: '01900000-0000-7000-8000-0000000000b1', fullName: 'Khadija' };
const KARL = { id: '01900000-0000-7000-8000-0000000000b2', fullName: 'Karl Burke' };
const ADMIN = { id: '01900000-0000-7000-8000-0000000000b3', fullName: 'App Dev' };

// The shape our server sends (backend/src/reports/reports.service.ts, toItem).
const openRow = {
  id: REPORT,
  kind: 'update',
  reason: 'spam',
  details: null,
  createdAt: '2026-12-16T09:30:00.000Z',
  state: 'open',
  reporter: KHADIJA,
  target: { id: UPDATE, trainer: KARL, horse: { id: 'h1', name: 'Miss Yechance' }, hidden: false },
  closed: null,
};

describe('readTarget', () => {
  it('reads an update, a comment and an account', () => {
    expect(readTarget('update', openRow.target)).toEqual({
      kind: 'update',
      id: UPDATE,
      trainer: KARL,
      horse: 'Miss Yechance',
      hidden: false,
    });
    expect(
      readTarget('comment', {
        id: COMMENT,
        updateId: UPDATE,
        author: KHADIJA,
        body: 'Nice run',
        hidden: true,
      }),
    ).toEqual({
      kind: 'comment',
      id: COMMENT,
      updateId: UPDATE,
      author: KHADIJA,
      body: 'Nice run',
      hidden: true,
    });
    expect(readTarget('member', { ...KARL, role: 'trainer', status: 'active' })).toEqual({
      kind: 'member',
      ...KARL,
      role: 'trainer',
      status: 'active',
    });
  });

  it('keeps an update that is about no horse (decision 0085)', () => {
    const horse = { id: null, name: null };
    expect(readTarget('update', { ...openRow.target, horse })).toEqual({
      kind: 'update',
      id: UPDATE,
      trainer: KARL,
      hidden: false,
    });
  });

  it('keeps an account with an unknown role, and refuses an unknown kind or a bad id', () => {
    expect(readTarget('member', { ...KARL, role: 'user' })).toEqual({
      kind: 'member',
      ...KARL,
      role: undefined,
      status: undefined,
    });
    expect(readTarget('horse', openRow.target)).toBeUndefined();
    expect(readTarget('update', { ...openRow.target, id: 'x' })).toBeUndefined();
  });
});

describe('readAdminReport', () => {
  it('reads an open report without details', () => {
    expect(readAdminReport(openRow)).toEqual({
      id: REPORT,
      reason: 'spam',
      createdAt: openRow.createdAt,
      reporter: KHADIJA,
      target: readTarget('update', openRow.target),
    });
  });

  it('reads a closed report with what was done, by whom and when', () => {
    const closed = { action: 'no_action', by: ADMIN, at: '2026-12-17T08:00:00.000Z' };
    expect(readAdminReport({ ...openRow, details: 'Ad', state: 'closed', closed })?.closed).toEqual(
      closed,
    );
  });

  it('drops a report of the wrong shape', () => {
    expect(readAdminReport({ ...openRow, reason: 'boring' })).toBeUndefined();
    expect(readAdminReport({ ...openRow, state: 'lost' })).toBeUndefined();
    expect(readAdminReport({ ...openRow, state: 'closed', closed: null })).toBeUndefined();
    expect(readAdminReport({ ...openRow, createdAt: 'yesterday' })).toBeUndefined();
  });
});

describe('readReportsPage', () => {
  it('keeps the good rows and a next cursor of our server’s shape only', () => {
    const next = `open_${REPORT}`;
    expect(readReportsPage({ items: [openRow, { id: 1 }], next })).toEqual({
      items: [readAdminReport(openRow)],
      next,
    });
    expect(readReportsPage({ items: [], next: 'drop table' })).toEqual({ items: [] });
    expect(readReportsPage({ items: [], next: null })).toEqual({ items: [] });
    expect(readReportsPage([])).toBeUndefined();
  });
});

describe('dedupeReports', () => {
  it('keeps each report once, the later copy in the first place', () => {
    const first = readAdminReport(openRow)!;
    const other = { ...first, id: '01900000-0000-7000-8000-0000000000d2' };
    const newer = { ...first, reason: 'abuse' as const };
    expect(dedupeReports([first, other, newer])).toEqual([newer, other]);
  });
});
