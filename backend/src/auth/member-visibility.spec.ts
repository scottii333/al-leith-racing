import {
  plain,
  recordingDatabase,
} from '../../test/support/recording-database.js';
import { profiles, updateLikes, updates } from '../database/schema/index.js';
import type { Member } from './member.js';
import {
  inGroupOfAccount,
  madeInGroupOf,
  trainersThingSeenBy,
} from './member-visibility.js';

const member = (role: Member['role'], isReview = false): Member => ({
  id: 'p1',
  fullName: 'Member',
  role,
  isReview,
});

async function where(rule: Parameters<typeof plain>[0] | object) {
  const { db, statements } = recordingDatabase();
  await db
    .select({ id: updates.id })
    .from(updates)
    .where(rule as never);
  const { sql, params } = statements[0]!;
  return { sql: plain(sql).split(' where ').slice(1).join(' where '), params };
}

describe('madeInGroupOf (R38)', () => {
  it.each([true, false])(
    'asks that the maker has the same mark as the reader (%s), for an owner and a trainer alike',
    async (isReview) => {
      for (const role of ['owner', 'trainer'] as const) {
        const { sql, params } = await where(
          madeInGroupOf(member(role, isReview), updateLikes.profileId),
        );
        expect(sql).toBe(
          'exists select 1 from "profiles" as maker where maker.id = "update_likes"."profile_id" and maker.is_review = $1',
        );
        expect(params).toEqual([isReview]);
      }
    },
  );

  it('hides nothing from the system admin', async () => {
    const rule = madeInGroupOf(member('system_admin'), updateLikes.profileId);
    expect(await where(rule)).toEqual({ sql: 'true', params: [] });
  });
});

describe('trainersThingSeenBy (R3 and R38)', () => {
  it('shows a trainer only their own, whichever group they are in', async () => {
    for (const isReview of [true, false])
      expect(
        await where(
          trainersThingSeenBy(member('trainer', isReview), updates.trainerId),
        ),
      ).toEqual({ sql: '"updates"."trainer_id" = $1', params: ['p1'] });
  });

  it("shows an owner their group's, and the system admin everyone's", async () => {
    const owner = await where(
      trainersThingSeenBy(member('owner', true), updates.trainerId),
    );
    expect(owner.sql).toContain('maker.is_review = $1');
    expect(owner.params).toEqual([true]);
    const admin = await where(
      trainersThingSeenBy(member('system_admin'), updates.trainerId),
    );
    expect(admin.sql).toBe('true');
  });
});

describe('inGroupOfAccount (R38)', () => {
  it('compares the account being told with the account that acted', async () => {
    const { db, statements } = recordingDatabase();
    await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(inGroupOfAccount('p9'));
    expect(plain(statements[0]!.sql)).toContain(
      '"profiles"."is_review" = select actor.is_review from "profiles" as actor where actor.id = $1',
    );
    expect(statements[0]!.params).toEqual(['p9']);
  });
});
