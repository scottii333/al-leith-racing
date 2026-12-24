import { closeReport, loadOpenReportCount, loadReportsPage } from '@/lib/api/admin-reports';
import { readReportsPage } from '@/lib/api/admin-reports-read';
import { type ReportKind, type ReportReason, sendReport } from '@/lib/api/reports';

import samples from '../../../../../backend/samples/reports.json';

import { sampleBook, sampleId } from './sample-book';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const { answerOf, ask, unread } = sampleBook(samples);

const NOW = '2026-06-15T08:00:00.000Z';
const owner = { id: sampleId(1), fullName: 'Olivia Owner' };
const trainer = { id: sampleId(2), fullName: 'Thomas Trainer' };
const other = { id: sampleId(3), fullName: 'Tara Trainer' };
const comment = {
  kind: 'comment',
  id: sampleId(31),
  updateId: sampleId(21),
  author: other,
  body: 'A comment to report.',
  hidden: false,
};

const reports = [
  {
    id: sampleId(903),
    reason: 'abuse',
    createdAt: NOW,
    reporter: trainer,
    target: { kind: 'member', ...owner, role: 'owner', status: 'active' },
  },
  {
    id: sampleId(902),
    reason: 'other',
    details: 'This is not about racing.',
    createdAt: NOW,
    reporter: owner,
    target: comment,
  },
  {
    id: sampleId(901),
    reason: 'spam',
    createdAt: NOW,
    reporter: owner,
    target: { kind: 'update', id: sampleId(21), trainer, horse: 'Full Star', hidden: false },
  },
  {
    // An update may be about no horse (decision 0085), and its report must still be listed.
    id: sampleId(2),
    reason: 'false',
    createdAt: '2026-05-18T08:00:00.000Z',
    reporter: other,
    target: { kind: 'update', id: sampleId(22), trainer, hidden: false },
  },
  {
    id: sampleId(1),
    reason: 'abuse',
    createdAt: '2026-05-17T08:00:00.000Z',
    reporter: owner,
    target: { kind: 'member', ...other, role: 'trainer', status: 'active' },
  },
  {
    id: sampleId(3),
    reason: 'spam',
    createdAt: '2026-05-19T08:00:00.000Z',
    reporter: other,
    target: comment,
    closed: {
      action: 'no_action',
      by: { id: sampleId(4), fullName: 'Adam Admin' },
      at: '2026-06-14T08:00:00.000Z',
    },
  },
];

describe('reports, as our server answers them', () => {
  it('reads a report of every kind, open and closed, page after page', async () => {
    await expect(
      ask('the reports', ({ call }) => loadReportsPage(undefined, call)),
    ).resolves.toEqual({ items: reports });
    const first = readReportsPage(answerOf('the reports, a page with more'));
    expect(first?.items).toEqual(reports.slice(0, 1));
    await expect(
      ask('the reports, the next page', ({ call }) => loadReportsPage(first?.next, call)),
    ).resolves.toEqual({ items: reports.slice(1) });
  });

  it('reads how many are open', async () => {
    await expect(ask('how many are open', ({ call }) => loadOpenReportCount(call))).resolves.toBe(
      reports.filter((report) => !('closed' in report)).length,
    );
  });
});

describe('reports, as our server takes them', () => {
  const report = (kind: ReportKind, n: number, reason: ReportReason) => ({
    kind,
    id: sampleId(n),
    reason,
  });

  it('sends a report of every kind, and says when it was sent before', async () => {
    const update = report('update', 21, 'spam');
    await expect(ask('report an update', ({ call }) => sendReport(update, call))).resolves.toBe(
      'sent',
    );
    await expect(
      ask('report the same update again', ({ call }) => sendReport(update, call)),
    ).resolves.toBe('already-reported');
    const words = { ...report('comment', 31, 'other'), details: 'This is not about racing.' };
    await expect(ask('report a comment', ({ call }) => sendReport(words, call))).resolves.toBe(
      'sent',
    );
    await expect(
      ask('report a member', ({ call }) => sendReport(report('member', 1, 'abuse'), call)),
    ).resolves.toBe('sent');
  });

  it('closes a report, and says when it is closed or gone', async () => {
    const one = sampleId(1);
    await expect(
      ask('close a report', ({ call }) => closeReport(one, 'no_action', call)),
    ).resolves.toBe('closed');
    await expect(
      ask('close it again', ({ call }) => closeReport(one, 'no_action', call)),
    ).resolves.toBe('already-closed');
    await expect(
      ask('close a report that is gone', ({ call }) =>
        closeReport(sampleId(9), 'remove_content', call),
      ),
    ).resolves.toBe('gone');
  });
});

it('reads every sample', () => expect(unread()).toEqual([]));
