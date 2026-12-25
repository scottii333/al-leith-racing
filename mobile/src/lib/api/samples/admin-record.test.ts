import { loadRecordCount, loadRecordPage } from '@/lib/api/admin-record';
import { readRecordPage, REPORTED_KINDS } from '@/lib/api/admin-record-read';
import { CONTENT_KINDS, type RecordFilter, SHOW_KINDS } from '@/lib/api/record-filter';

import choices from '../../../../../backend/samples/choices.json';
import samples from '../../../../../backend/samples/admin-record.json';

import { sampleBook, sampleId } from './sample-book';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const { answerOf, ask, unread } = sampleBook(samples);

const ZONE = 'Asia/Dubai';
const actor = { id: sampleId(4), fullName: 'Adam Admin' };
const account = { id: sampleId(1), fullName: 'Olivia Owner', email: 'owner@example.test' };

/** Every line of the record, oldest first, one a day from 26 May. */
const lines = [
  { action: 'invite', table: 'profiles', account, details: { role: 'owner' } },
  { action: 'invite', table: 'profiles', account, details: { role: 'owner', account: 'review' } },
  { action: 'rename', table: 'profiles', account, details: {} },
  { action: 'change_role', table: 'profiles', account, details: { role: 'owner' } },
  { action: 'remove', table: 'profiles', account, details: {} },
  { action: 'delete_account', table: 'profiles', account, details: {}, byAdmin: true },
  {
    action: 'close_report',
    table: 'reports',
    details: { kind: 'comment', action: 'remove_content' },
  },
  { action: 'hide', table: 'updates', details: {} },
  { action: 'restore', table: 'update_comments', details: {} },
  { action: 'hide', table: 'race_entries', details: {} },
  // The app has no name for a trainer's own wins yet, so the line says only what was done.
  { action: 'hide', table: 'other', details: {} },
  { action: 'remove', table: 'race_days', details: { venue: 'meydan' } },
  { action: 'create', table: 'wins', details: {} },
  { action: 'hide', table: 'horses', details: {} },
  { action: 'reorder', table: 'trainers', details: {} },
  { action: 'update', table: 'stable_facts', details: {} },
  { action: 'invite', table: 'profiles', account, details: { role: 'owner', again: true } },
].map((entry, n) => ({
  ...entry,
  id: n + 1,
  actor,
  createdAt: new Date(Date.UTC(2026, 4, 26 + n, 8)).toISOString(),
}));
const newestFirst = [...lines].reverse();

describe('the admin record, as our server answers it', () => {
  it('reads a line of every action our server writes, page after page', async () => {
    const page = await ask('the record', ({ call }) => loadRecordPage({}, call, ZONE));
    expect(page).toEqual({ items: newestFirst, count: lines.length });
    const actions = new Set<string>(page.items.map((entry) => entry.action));
    expect(actions).toEqual(new Set(choices.adminRecordActions));

    const first = readRecordPage(answerOf('the record, a page with more'));
    expect(first?.items).toEqual(newestFirst.slice(0, 1));
    await expect(
      ask('the record, the next page', ({ call }) =>
        loadRecordPage({ after: first?.next }, call, ZONE),
      ),
    ).resolves.toEqual({ items: newestFirst.slice(1), count: lines.length });
  });
});

describe('the filter, as our server takes it', () => {
  const filters: [string, RecordFilter][] = [
    ...SHOW_KINDS.map((show): [string, RecordFilter] => [`show=${show}`, { show }]),
    ...REPORTED_KINDS.map((reported): [string, RecordFilter] => [
      `show=reports_closed&reported=${reported}`,
      { show: 'reports_closed', reported },
    ]),
    ...CONTENT_KINDS.map((content): [string, RecordFilter] => [
      `show=content_changes&content=${content}`,
      { show: 'content_changes', content },
    ]),
    ['year=2026&month=6&timeZone=Asia%2FDubai', { year: 2026, month: 6 }],
  ];

  it.each(filters)('counts %s', async (name, filter) => {
    const count = await ask(`count ${name}`, ({ call }) => loadRecordCount(filter, call, ZONE));
    expect(count).toBe((answerOf(`count ${name}`) as { count: number }).count);
  });
});

it('reads every sample', () => expect(unread()).toEqual([]));
