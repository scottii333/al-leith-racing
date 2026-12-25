import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { recordingDatabase } from '../../test/support/recording-database.js';
import type { Member } from '../auth/member.js';
import { NotificationsRepository } from './notifications.repository.js';

const owner: Member = {
  id: 'p1',
  fullName: 'Owner',
  role: 'owner',
  isReview: false,
};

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
    await new NotificationsRepository(db).list(owner, { limit: 20 });
    for (const rule of SHOWN) expect(statements[0]!.sql).toContain(rule);
  });

  it('in the unread number, so it never counts a line the list does not show', async () => {
    const { db, statements } = recordingDatabase(() => [[0]]);
    await new NotificationsRepository(db).unreadCount('p1');
    for (const rule of SHOWN) expect(statements[0]!.sql).toContain(rule);
  });

  it('but not for a win, which stays shown', async () => {
    const { db, statements } = recordingDatabase();
    await new NotificationsRepository(db).list(owner, { limit: 20 });
    expect(statements[0]!.sql).not.toContain('"win_horse"."deleted_at"');
  });
});

// R38: with one place that writes notifications, no new kind can forget who must never get one.
describe('Notifications are written in one place', () => {
  it('and no other file of the server adds one', () => {
    const src = join(import.meta.dirname, '..');
    const writers = readdirSync(src, { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.ts') && !file.endsWith('.spec.ts'))
      .filter((file) =>
        /insert\(\s*notifications\b/.test(
          readFileSync(join(src, file), 'utf8'),
        ),
      );
    expect(writers).toEqual(['notifications/notifications.repository.ts']);
  });
});
