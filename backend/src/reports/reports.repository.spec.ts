import type { Member } from '../auth/member.js';
import {
  plain,
  recordingDatabase,
} from '../../test/support/recording-database.js';
import { ReportsRepository } from './reports.repository.js';

const owner: Member = {
  id: 'p3',
  fullName: 'Owner',
  role: 'owner',
  isReview: false,
};

// The old rule dropped an update whose horse was gone (decision 0077); it must not come back.
const HORSE_NONE_OR_SHOWN =
  '"updates"."horse_id" is null or "horses"."id" is not null';

// Decision 0091: an update of a removed horse, and its comments, stay, so they can be reported:
// the query never looks at horses, so a removed horse cannot hide them.
describe('ReportsRepository.findTarget', () => {
  it('finds an update even when its horse is removed, naming no horse', async () => {
    const { db, statements } = recordingDatabase();
    await new ReportsRepository(db).findTarget(owner, 'update', 'u1');
    expect(statements[0]!.sql).not.toContain('horses');
    expect(plain(statements[0]!.sql)).not.toContain(HORSE_NONE_OR_SHOWN);
  });

  it('finds a comment on an update whose horse is removed', async () => {
    const { db, statements } = recordingDatabase();
    await new ReportsRepository(db).findTarget(owner, 'comment', 'c1');
    expect(statements[0]!.sql).not.toContain('horses');
    expect(plain(statements[0]!.sql)).not.toContain(HORSE_NONE_OR_SHOWN);
  });

  it('does not ask about horses for an account either', async () => {
    const { db, statements } = recordingDatabase();
    await new ReportsRepository(db).findTarget(owner, 'member', 'p9');
    expect(statements[0]!.sql).not.toContain('horses');
  });

  it.each(['update', 'comment', 'member'] as const)(
    'finds the %s only when a person of the same group made it (R38)',
    async (kind) => {
      const { db, statements } = recordingDatabase();
      await new ReportsRepository(db).findTarget(owner, kind, 'x1');
      const maker = {
        update: 'updates"."trainer_id',
        comment: 'update_comments"."profile_id',
        member: 'profiles"."id',
      }[kind];
      expect(plain(statements[0]!.sql)).toContain(
        `maker.id = "${maker}" and maker.is_review = $`,
      );
    },
  );
});
