import type { Member } from '../auth/member.js';
import {
  plain,
  recordingDatabase,
} from '../../test/support/recording-database.js';
import { ReportsRepository } from './reports.repository.js';

const owner: Member = { id: 'p3', fullName: 'Owner', role: 'owner' };

const HORSE_NOT_REMOVED =
  'left join "horses" on "horses"."id" = "updates"."horse_id" and "horses"."deleted_at" is null';
// An update with no horse is shown; one whose horse is removed is not (decision 0085).
const HORSE_NONE_OR_SHOWN =
  '"updates"."horse_id" is null or "horses"."id" is not null';

// Decision 0077: an update of a removed horse, and its comments, are hidden, so they cannot be reported.
describe('ReportsRepository.findTarget', () => {
  it('finds an update only when its horse is not removed', async () => {
    const { db, statements } = recordingDatabase();
    await new ReportsRepository(db).findTarget(owner, 'update', 'u1');
    expect(plain(statements[0]!.sql)).toContain(HORSE_NOT_REMOVED);
    expect(plain(statements[0]!.sql)).toContain(HORSE_NONE_OR_SHOWN);
  });

  it('finds a comment only when the update it is on is shown', async () => {
    const { db, statements } = recordingDatabase();
    await new ReportsRepository(db).findTarget(owner, 'comment', 'c1');
    expect(plain(statements[0]!.sql)).toContain(HORSE_NOT_REMOVED);
    expect(plain(statements[0]!.sql)).toContain(HORSE_NONE_OR_SHOWN);
  });

  it('does not ask about horses when the report is about an account', async () => {
    const { db, statements } = recordingDatabase();
    await new ReportsRepository(db).findTarget(owner, 'member', 'p9');
    expect(statements[0]!.sql).not.toContain('horses');
  });
});
