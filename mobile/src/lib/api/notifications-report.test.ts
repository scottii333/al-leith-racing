import { readServerNotice } from '@/lib/api/notifications';

const REPORT_ID = '01900000-0000-7000-8000-0000000000b1';

// A report notification as our server sends it to a system admin (decision 0075).
const reported = {
  id: 'n1',
  kind: 'newReport',
  createdAt: '2026-12-16T08:00:00Z',
  readAt: null,
  actor: { id: 'a1', fullName: 'Khadija' },
  update: null,
  horse: null,
  win: null,
  raceDay: null,
  raceEntry: null,
  report: { id: REPORT_ID, kind: 'comment' },
};

describe('readServerNotice for a new report', () => {
  it('reads who reported and what kind of thing', () => {
    expect(readServerNotice(reported)).toMatchObject({
      kind: 'newReport',
      actorName: 'Khadija',
      report: { id: REPORT_ID, kind: 'comment' },
    });
  });

  it.each(['update', 'comment', 'member'])('takes a report about a %s', (kind) => {
    const row = { ...reported, report: { id: REPORT_ID, kind } };
    expect(readServerNotice(row)?.report?.kind).toBe(kind);
  });

  it.each([
    ['without who reported', { actor: null }],
    ['without the report', { report: null }],
    ['with a report id of the wrong shape', { report: { id: 'r1', kind: 'update' } }],
    ['about an unknown kind of thing', { report: { id: REPORT_ID, kind: 'horse' } }],
  ])('leaves out a report %s', (_name, change) => {
    expect(readServerNotice({ ...reported, ...change })).toBeUndefined();
  });
});
