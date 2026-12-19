import type { Member } from '../auth/member.js';
import {
  plain,
  recordingDatabase,
} from '../../test/support/recording-database.js';
import { UpdatesRepository } from './updates.repository.js';

const owner: Member = { id: 'p3', fullName: 'Owner', role: 'owner' };

// The join to the horse carries the rule, so every query that joins it drops the updates of a removed horse.
const HORSE_NOT_REMOVED =
  'left join "horses" on "horses"."id" = "updates"."horse_id" and "horses"."deleted_at" is null';
// An update with no horse is shown; one whose horse is removed is not (decision 0085).
const HORSE_NONE_OR_SHOWN =
  '"updates"."horse_id" is null or "horses"."id" is not null';

// Decision 0077: the updates of a removed horse are hidden with it, and come back with it.
describe('UpdatesRepository hides the updates of a removed horse', () => {
  it('in the feed, so likes, comments, "Seen by" and reports cannot reach them either', async () => {
    const { db, statements } = recordingDatabase();
    await new UpdatesRepository(db).feed(owner, { limit: 20 });
    expect(plain(statements[0]!.sql)).toContain(HORSE_NOT_REMOVED);
    expect(plain(statements[0]!.sql)).toContain(HORSE_NONE_OR_SHOWN);
  });

  it('when one update is opened, which every route on an update does first', async () => {
    const { db, statements } = recordingDatabase();
    await new UpdatesRepository(db).find(owner, 'u1');
    expect(plain(statements[0]!.sql)).toContain(HORSE_NOT_REMOVED);
    expect(plain(statements[0]!.sql)).toContain(HORSE_NONE_OR_SHOWN);
  });

  it('in the number of updates not seen yet', async () => {
    const { db, statements } = recordingDatabase(() => [[0]]);
    await new UpdatesRepository(db).unseenCount(owner);
    expect(plain(statements[0]!.sql)).toContain(HORSE_NOT_REMOVED);
    expect(plain(statements[0]!.sql)).toContain(HORSE_NONE_OR_SHOWN);
  });
});
