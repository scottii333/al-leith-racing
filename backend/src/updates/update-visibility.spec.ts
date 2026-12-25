import {
  plain,
  recordingDatabase,
} from '../../test/support/recording-database.js';
import { MEMBER_ROLES, type Member } from '../auth/member.js';
import { updates } from '../database/schema/index.js';
import { updateVisibleTo } from './update-visibility.js';

async function updatesSeenBy(role: Member['role']) {
  const { db, statements } = recordingDatabase();
  await db
    .select({ id: updates.id })
    .from(updates)
    .where(
      updateVisibleTo({ id: 'p1', fullName: 'Member', role, isReview: false }),
    );
  return { sql: plain(statements[0]!.sql), params: statements[0]!.params };
}

describe('updateVisibleTo', () => {
  it.each(MEMBER_ROLES)('hides a removed update from the %s', async (role) => {
    expect((await updatesSeenBy(role)).sql).toContain(
      '"updates"."deleted_at" is null',
    );
  });

  it('shows a trainer only their own updates (R3)', async () => {
    const { sql, params } = await updatesSeenBy('trainer');
    expect(sql).toContain('"updates"."trainer_id" = $1');
    expect(params).toEqual(['p1']);
  });

  it('shows the owner the updates of every trainer in their group (R38)', async () => {
    const { sql, params } = await updatesSeenBy('owner');
    expect(sql).toContain(
      'maker.id = "updates"."trainer_id" and maker.is_review = $1',
    );
    expect(params).toEqual([false]);
  });

  it('shows the system admin the updates of every trainer', async () => {
    const { sql, params } = await updatesSeenBy('system_admin');
    expect(sql).not.toContain('trainer_id');
    expect(params).toEqual([]);
  });
});
