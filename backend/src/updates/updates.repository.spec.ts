import type { Member } from '../auth/member.js';
import {
  plain,
  recordingDatabase,
} from '../../test/support/recording-database.js';
import { UpdatesRepository } from './updates.repository.js';

const owner: Member = {
  id: 'p3',
  fullName: 'Owner',
  role: 'owner',
  isReview: false,
};

// The join names a horse only while it is not removed, and nothing else asks about the horse.
const HORSE_NOT_REMOVED =
  'left join "horses" on "horses"."id" = "updates"."horse_id" and "horses"."deleted_at" is null';
// The old rule dropped an update whose horse was gone (decision 0077); it must not come back.
const HORSE_NONE_OR_SHOWN =
  '"updates"."horse_id" is null or "horses"."id" is not null';

// Decision 0091: the updates of a removed horse stay, and name no horse.
describe('UpdatesRepository keeps the updates of a removed horse', () => {
  it('in the feed, so likes, comments, "Seen by" and reports cannot reach them either', async () => {
    const { db, statements } = recordingDatabase();
    await new UpdatesRepository(db).feed(owner, { limit: 20 });
    expect(plain(statements[0]!.sql)).toContain(HORSE_NOT_REMOVED);
    expect(plain(statements[0]!.sql)).not.toContain(HORSE_NONE_OR_SHOWN);
  });

  it('when one update is opened, which every route on an update does first', async () => {
    const { db, statements } = recordingDatabase();
    await new UpdatesRepository(db).find(owner, 'u1');
    expect(plain(statements[0]!.sql)).toContain(HORSE_NOT_REMOVED);
    expect(plain(statements[0]!.sql)).not.toContain(HORSE_NONE_OR_SHOWN);
  });

  it('in the number of updates not seen yet', async () => {
    const { db, statements } = recordingDatabase(() => [[0]]);
    await new UpdatesRepository(db).unseenCount(owner);
    expect(plain(statements[0]!.sql)).toContain(HORSE_NOT_REMOVED);
    expect(plain(statements[0]!.sql)).not.toContain(HORSE_NONE_OR_SHOWN);
  });
});
