import {
  plain,
  recordingDatabase,
  type Statement,
} from '../../test/support/recording-database.js';
import { seedDevTestUpdates } from './dev-test-updates.repository.js';

const STOP = new Error('stop after the horses are chosen');

// The trainer is found, their horses are asked for, and then the run is stopped: only that query matters here.
function seedUntilUpdates(horseRows: unknown[][]) {
  return recordingDatabase((statement: Statement) => {
    const text = plain(statement.sql);
    if (text.startsWith('select "id" from "profiles"')) return [['p1']];
    if (text.includes('from "horse_trainers"')) return horseRows;
    if (text.startsWith('insert into "horses"')) return [['h-new']];
    if (text.startsWith('insert into "updates"')) return STOP;
    return [];
  });
}

// Decision 0077: the development test updates are never posted about a removed horse.
describe('seedDevTestUpdates', () => {
  it('chooses only the trainer’s horses that are not removed', async () => {
    const { db, statements } = seedUntilUpdates([['h1']]);
    await expect(seedDevTestUpdates(db)).rejects.toThrow(
      'insert into "app"."updates"',
    );
    const query = statements
      .map(({ sql }) => plain(sql))
      .find((text) => text.includes('from "horse_trainers"'));
    expect(query).toContain(
      'inner join "horses" on "horses"."id" = "horse_trainers"."horse_id" and "horses"."deleted_at" is null',
    );
  });

  it('adds the test horse when the trainer has only removed horses, which no longer count', async () => {
    const { db, statements } = seedUntilUpdates([]);
    await expect(seedDevTestUpdates(db)).rejects.toThrow(
      'insert into "app"."updates"',
    );
    expect(
      statements.some(({ sql }) =>
        plain(sql).startsWith('insert into "horses"'),
      ),
    ).toBe(true);
  });
});
