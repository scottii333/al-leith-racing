import { recordingDatabase } from '../../test/support/recording-database.js';
import { NotificationsRepository } from './notifications.repository.js';

// Decision 0077: nothing is said about a removed horse, a race of it or an update of it. A win stays,
// since wins are public facts. The unread number counts only what the list shows.
const SHOWN = [
  '"update_horse"."deleted_at" is null',
  '"race_horse"."deleted_at" is null',
  '"horses"."deleted_at" is null',
];

describe('NotificationsRepository hides what is about a removed horse', () => {
  it('in the list', async () => {
    const { db, statements } = recordingDatabase();
    await new NotificationsRepository(db).list('p1', { limit: 20 });
    for (const rule of SHOWN) expect(statements[0]!.sql).toContain(rule);
  });

  it('in the unread number, so it never counts a line the list does not show', async () => {
    const { db, statements } = recordingDatabase(() => [[0]]);
    await new NotificationsRepository(db).unreadCount('p1');
    for (const rule of SHOWN) expect(statements[0]!.sql).toContain(rule);
  });

  it('but not for a win, which stays shown', async () => {
    const { db, statements } = recordingDatabase();
    await new NotificationsRepository(db).list('p1', { limit: 20 });
    expect(statements[0]!.sql).not.toContain('"win_horse"."deleted_at"');
  });
});
