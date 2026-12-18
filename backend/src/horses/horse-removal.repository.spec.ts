import {
  recordingDatabase,
  worked,
  type Statement,
} from '../../test/support/recording-database.js';
import { HorseRemovalRepository } from './horse-removal.repository.js';

const TRAINER = 'trainer-1';
const ADMIN = 'admin-1';
const HORSE = 'horse-1';

const updatedOne = ({ sql }: Statement) =>
  sql.startsWith('update "app"."horses"') ? [[HORSE]] : [];
const uniqueViolation = Object.assign(new Error('duplicate key'), {
  code: '23505',
});

describe('HorseRemovalRepository.hide (decision 0077)', () => {
  it('hides the horse, and nothing else, and writes the admin record in the same transaction', async () => {
    const { db, statements } = recordingDatabase(updatedOne);
    await expect(
      new HorseRemovalRepository(db).hide(TRAINER, HORSE),
    ).resolves.toBe(true);

    expect(statements.map(({ sql }) => sql.split(' ')[0])).toEqual([
      'begin',
      'update',
      'insert',
      'commit',
    ]);
    const [update, record] = worked(statements);
    expect(update!.sql).toMatch(
      /^update "app"."horses" set "deleted_at" = now\(\)/,
    );
    // Only the horse of the trainer who added it, and only one that is not already removed.
    expect(update!.sql).toContain('"horses"."added_by" = $');
    expect(update!.sql).toContain('"horses"."deleted_at" is null');
    expect(update!.params).toEqual([HORSE, TRAINER]);
    expect(record!.sql).toMatch(/^insert into "app"."audit_log"/);
    expect(record!.params).toEqual(
      expect.arrayContaining([TRAINER, 'hide', 'horses', HORSE]),
    );
  });

  it('never touches races, updates or notifications: they are hidden by the horse itself and tell nobody', async () => {
    const { db, statements } = recordingDatabase(updatedOne);
    await new HorseRemovalRepository(db).hide(TRAINER, HORSE);
    const tables = worked(statements).map(({ sql }) => sql);
    expect(tables.join('\n')).not.toMatch(
      /race_entries|"updates"|notifications|update_comments/,
    );
  });

  it('answers false and writes no record when there is nothing to hide (not theirs, or already removed)', async () => {
    const { db, statements } = recordingDatabase();
    await expect(
      new HorseRemovalRepository(db).hide(TRAINER, HORSE),
    ).resolves.toBe(false);
    expect(worked(statements)).toHaveLength(1);
  });
});

describe('HorseRemovalRepository.restore (decision 0077)', () => {
  it('brings back only a removed horse, and writes the admin record in the same transaction', async () => {
    const { db, statements } = recordingDatabase(updatedOne);
    await expect(
      new HorseRemovalRepository(db).restore(ADMIN, HORSE),
    ).resolves.toBe('restored');

    const [update, record] = worked(statements);
    expect(update!.sql).toMatch(
      /^update "app"."horses" set "deleted_at" = \$1/,
    );
    expect(update!.sql).toContain('"horses"."deleted_at" is not null');
    expect(update!.params).toEqual([null, HORSE]);
    expect(record!.params).toEqual(
      expect.arrayContaining([ADMIN, 'restore', 'horses', HORSE]),
    );
    expect(statements.at(-1)!.sql).toBe('commit');
  });

  it('answers "same name" when the name or link was added again meanwhile, and writes no record', async () => {
    const { db, statements } = recordingDatabase((statement) =>
      statement.sql.startsWith('update') ? uniqueViolation : [],
    );
    await expect(
      new HorseRemovalRepository(db).restore(ADMIN, HORSE),
    ).resolves.toBe('same-name');
    expect(statements.map(({ sql }) => sql)).toContain('rollback');
    expect(statements.some(({ sql }) => sql.includes('audit_log'))).toBe(false);
  });

  it('finds the unique rule behind the driver error, as the other repositories do', async () => {
    const wrapped = Object.assign(new Error('Failed query'), {
      cause: uniqueViolation,
    });
    const { db } = recordingDatabase(({ sql }) =>
      sql.startsWith('update') ? wrapped : [],
    );
    await expect(
      new HorseRemovalRepository(db).restore(ADMIN, HORSE),
    ).resolves.toBe('same-name');
  });

  it('answers "not found" for a horse that is not removed or does not exist, and writes no record', async () => {
    const { db, statements } = recordingDatabase();
    await expect(
      new HorseRemovalRepository(db).restore(ADMIN, HORSE),
    ).resolves.toBe('not-found');
    expect(statements.some(({ sql }) => sql.includes('audit_log'))).toBe(false);
  });

  it('does not hide any other database error as "same name"', async () => {
    const broken = Object.assign(new Error('connection lost'), {
      code: '08006',
    });
    const { db } = recordingDatabase(({ sql }) =>
      sql.startsWith('update') ? broken : [],
    );
    await expect(
      new HorseRemovalRepository(db).restore(ADMIN, HORSE),
    ).rejects.toThrow();
  });
});
