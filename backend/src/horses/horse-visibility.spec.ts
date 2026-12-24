import {
  plain,
  recordingDatabase,
} from '../../test/support/recording-database.js';
import { MEMBER_ROLES, type Member } from '../auth/member.js';
import { horses } from '../database/schema/index.js';
import { horseVisibleTo, trainsHorse } from './horse-visibility.js';

const member = (role: Member['role']): Member => ({
  id: 'p1',
  fullName: 'Member',
  role,
});

async function horsesSeenBy(role: Member['role']) {
  const { db, statements } = recordingDatabase();
  await db
    .select({ id: horses.id })
    .from(horses)
    .where(horseVisibleTo(db, member(role)));
  return { sql: plain(statements[0]!.sql), params: statements[0]!.params };
}

describe('horseVisibleTo', () => {
  it.each(MEMBER_ROLES)('hides a removed horse from the %s', async (role) => {
    expect((await horsesSeenBy(role)).sql).toContain(
      '"horses"."deleted_at" is null',
    );
  });

  it('shows a trainer only the horses they train (R3)', async () => {
    const { sql, params } = await horsesSeenBy('trainer');
    expect(sql).toContain(
      '"horse_trainers"."horse_id" = "horses"."id" and "horse_trainers"."trainer_id" = $1',
    );
    expect(params).toEqual(['p1']);
  });

  it.each(['owner', 'system_admin'] as const)(
    'shows the %s the horses of every trainer',
    async (role) => {
      expect((await horsesSeenBy(role)).sql).not.toContain('horse_trainers');
    },
  );
});

describe('trainsHorse', () => {
  it('asks for the link of this trainer to this horse, and only while the horse is not removed', async () => {
    const { db, statements } = recordingDatabase();
    await expect(trainsHorse(db, 'p1', 'h1')).resolves.toBe(false);
    expect(plain(statements[0]!.sql)).toContain(
      '"horses"."deleted_at" is null where "horse_trainers"."horse_id" = $1 and "horse_trainers"."trainer_id" = $2',
    );
    expect(statements[0]!.params).toEqual(['h1', 'p1']);
  });

  it('is true when the link is found', async () => {
    const { db } = recordingDatabase(() => [['h1']]);
    await expect(trainsHorse(db, 'p1', 'h1')).resolves.toBe(true);
  });
});
