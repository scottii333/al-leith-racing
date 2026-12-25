import { auditLog } from '../../src/database/schema/index.js';
import { startSampleServer, type SampleServer } from './sample-server.js';
import { PEOPLE } from './sample-stable.js';
import { daysBefore, testId } from './steady.js';

type Entry = Pick<
  typeof auditLog.$inferInsert,
  'action' | 'targetTable' | 'details'
>;

// Every action the server writes and every table it writes about, each at least once.
const ENTRIES: Entry[] = [
  { action: 'invite', targetTable: 'profiles', details: { role: 'owner' } },
  {
    action: 'invite',
    targetTable: 'profiles',
    details: { role: 'owner', account: 'review' },
  },
  { action: 'rename', targetTable: 'profiles' },
  {
    action: 'change_role',
    targetTable: 'profiles',
    details: { role: 'owner' },
  },
  { action: 'remove', targetTable: 'profiles' },
  { action: 'delete_account', targetTable: 'profiles' },
  {
    action: 'close_report',
    targetTable: 'reports',
    details: { kind: 'comment', action: 'remove_content' },
  },
  { action: 'hide', targetTable: 'updates' },
  { action: 'restore', targetTable: 'update_comments' },
  { action: 'hide', targetTable: 'race_entries' },
  { action: 'hide', targetTable: 'horse_wins' },
  {
    action: 'remove',
    targetTable: 'race_days',
    details: { raceDate: '2026-06-19', venue: 'meydan' },
  },
  { action: 'create', targetTable: 'wins' },
  { action: 'hide', targetTable: 'horses' },
  { action: 'reorder', targetTable: 'trainers' },
  { action: 'update', targetTable: 'stable_facts' },
  {
    action: 'invite',
    targetTable: 'profiles',
    details: { role: 'owner', kind: 'again' },
  },
];

describe.skipIf(process.env.TEST_AS_APP_ROLE)('samples: admin record', () => {
  let server: SampleServer;

  beforeAll(async () => {
    server = await startSampleServer();
    await server.db.insert(auditLog).values(
      ENTRIES.map((entry, n) => ({
        ...entry,
        actorId: PEOPLE.admin,
        targetId: entry.targetTable === 'profiles' ? PEOPLE.owner : testId(300),
        createdAt: daysBefore(20 - n),
      })),
    );
  });
  afterAll(() => server.stop());

  it('answers what the app reads', async () => {
    const { take } = server;
    const by = 'admin';
    await take('the record', 'GET /audit-log?limit=20', { by });
    const first = await take(
      'the record, a page with more',
      'GET /audit-log?limit=1',
      { by },
    );
    await take(
      'the record, the next page',
      `GET /audit-log?limit=20&after=${first.next}`,
      { by },
    );
  });

  it('takes every choice of the filter', async () => {
    const choices = [
      'show=invites',
      'show=name_corrections',
      'show=access_removed',
      'show=reports_closed',
      'show=reports_closed&reported=update',
      'show=reports_closed&reported=comment',
      'show=reports_closed&reported=member',
      'show=hidden_or_restored',
      'show=race_days_removed',
      'show=content_changes',
      'show=content_changes&content=wins',
      'show=content_changes&content=team',
      'show=content_changes&content=horses',
      'show=content_changes&content=stable_numbers',
      'year=2026&month=6&timeZone=Asia%2FDubai',
    ];
    for (const choice of choices)
      await server.take(`count ${choice}`, `GET /audit-log?limit=1&${choice}`, {
        by: 'admin',
      });
  });

  it('matches the saved samples', () => server.matchSaved('admin-record'));
});
