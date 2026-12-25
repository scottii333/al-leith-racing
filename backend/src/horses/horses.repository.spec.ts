import type { Member } from '../auth/member.js';
import {
  recordingDatabase,
  worked,
} from '../../test/support/recording-database.js';
import { HorsesRepository, HORSES_LIST_MAX } from './horses.repository.js';

const trainer: Member = {
  id: 'p1',
  fullName: 'Trainer',
  role: 'trainer',
  isReview: false,
};
const owner: Member = {
  id: 'p3',
  fullName: 'Owner',
  role: 'owner',
  isReview: false,
};
const admin: Member = {
  id: 'p4',
  fullName: 'Admin',
  role: 'system_admin',
  isReview: false,
};

const NOT_REMOVED = '"horses"."deleted_at" is null';

// Decision 0077: a removed horse is hidden from everyone, in the query itself.
describe('HorsesRepository hides a removed horse', () => {
  it.each([trainer, owner, admin])(
    'in the list, for the $role',
    async (member) => {
      const { db, statements } = recordingDatabase();
      await new HorsesRepository(db).list(member);
      expect(statements[0]!.sql).toContain(NOT_REMOVED);
    },
  );

  it.each([trainer, owner, admin])(
    'when it is found by its link or by its id, for the $role',
    async (member) => {
      const { db, statements } = recordingDatabase();
      const repository = new HorsesRepository(db);
      await repository.findBySlug(member, 'some-horse');
      await repository.findById(member, 'h1');
      expect(statements).toHaveLength(2);
      for (const { sql } of statements) expect(sql).toContain(NOT_REMOVED);
    },
  );

  it('answers at most 500 horses, so the list can never grow without a bound', async () => {
    expect(HORSES_LIST_MAX).toBe(500);
    const { db, statements } = recordingDatabase();
    await new HorsesRepository(db).list(owner);
    expect(statements[0]!.params).toContain(HORSES_LIST_MAX);
  });

  it('still shows a trainer only the horses they train, besides hiding removed ones (R3)', async () => {
    const { db, statements } = recordingDatabase();
    await new HorsesRepository(db).list(trainer);
    expect(statements[0]!.sql).toContain('"horse_trainers"."trainer_id" = $');
    const owners = recordingDatabase();
    await new HorsesRepository(owners.db).list(owner);
    expect(owners.statements[0]!.sql).not.toContain('horse_trainers');
  });

  it('when its trainer edits it: a removed horse answers "not found" and nothing is changed', async () => {
    const { db, statements } = recordingDatabase();
    const input = { name: 'Some Horse' };
    await expect(
      new HorsesRepository(db).update(trainer, 'h1', input),
    ).resolves.toBe('not-found');
    const [select, ...others] = worked(statements);
    expect(select!.sql).toContain(NOT_REMOVED);
    expect(select!.sql).toContain('"horses"."added_by" = $');
    expect(select!.sql).toMatch(/for update$/);
    expect(others).toEqual([]);
  });
});
