import type { Member } from '../auth/member.js';
import {
  plain,
  recordingDatabase,
  worked,
  type Statement,
} from '../../test/support/recording-database.js';
import { RaceEntriesRepository } from './race-entries.repository.js';
import type { CreateRaceEntry } from './race-entries.schemas.js';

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

const input: CreateRaceEntry = {
  horseId: 'h1',
  raceName: 'Test Stakes',
  racecourse: 'Meydan',
  raceDate: '2027-01-15',
  raceClass: undefined,
};

const HORSE_NOT_REMOVED =
  'inner join "horses" on "horses"."id" = "race_entries"."horse_id" and "horses"."deleted_at" is null';
const isHorseCheck = ({ sql }: Statement) =>
  plain(sql).startsWith('select "id" from "horses"');

// Decision 0077: the races of a removed horse are hidden with it, and none can be added to it.
describe('RaceEntriesRepository hides the races of a removed horse', () => {
  it('in the upcoming list and when one race is opened', async () => {
    const { db, statements } = recordingDatabase();
    const repository = new RaceEntriesRepository(db);
    await repository.listUpcoming(owner, { limit: 20 }, '2026-12-18');
    await repository.find(owner, 'r1');
    expect(statements).toHaveLength(2);
    for (const { sql } of statements)
      expect(plain(sql)).toContain(HORSE_NOT_REMOVED);
  });

  it('for "does this trainer train the horse", so a removed horse is not theirs to enter', async () => {
    const { db, statements } = recordingDatabase();
    await new RaceEntriesRepository(db).trainsHorse('p1', 'h1');
    expect(plain(statements[0]!.sql)).toContain(
      'inner join "horses" on "horses"."id" = "horse_trainers"."horse_id" and "horses"."deleted_at" is null',
    );
  });
});

describe('RaceEntriesRepository checks the horse is not removed before it saves a race', () => {
  const answers = (horseShown: boolean) => (statement: Statement) => {
    if (isHorseCheck(statement)) return horseShown ? [['h1']] : [];
    if (statement.sql.includes('count(*)')) return [[0]];
    return statement.sql.startsWith('insert into "app"."race_entries"') ||
      statement.sql.startsWith('update "app"."race_entries"')
      ? [['r1']]
      : [];
  };

  it('on adding: a removed horse is "not linked", and nothing is saved', async () => {
    const { db, statements } = recordingDatabase(answers(false));
    await expect(
      new RaceEntriesRepository(db).create(trainer, 'p1', input),
    ).resolves.toBe('not-linked');
    const [check, ...others] = worked(statements);
    expect(plain(check!.sql)).toContain('"horses"."deleted_at" is null');
    // The share lock makes a removal in progress finish first, so no race slips in beside it.
    expect(check!.sql).toMatch(/for share$/);
    expect(others).toEqual([]);
  });

  it('on editing: moving a race to a removed horse is "not linked", and nothing is saved', async () => {
    const { db, statements } = recordingDatabase(answers(false));
    await expect(
      new RaceEntriesRepository(db).update('p1', 'r1', input),
    ).resolves.toBe('not-linked');
    expect(worked(statements)).toHaveLength(1);
  });

  it('saves the race when the horse is shown, after the check and in the same transaction', async () => {
    const { db, statements } = recordingDatabase(answers(true));
    await expect(
      new RaceEntriesRepository(db).create(trainer, 'p1', input),
    ).resolves.toEqual({ id: 'r1' });
    expect(statements[0]!.sql).toBe('begin');
    expect(isHorseCheck(statements[1]!)).toBe(true);
    // The daily limit is checked in the same transaction, before the insert (T-06).
    const insert = statements.findIndex(({ sql }) =>
      sql.startsWith('insert into "app"."race_entries"'),
    );
    expect(insert).toBeGreaterThan(1);
    expect(statements.some(({ sql }) => sql.includes('count(*)'))).toBe(true);
    expect(statements.at(-1)!.sql).toBe('commit');

    const edit = recordingDatabase(answers(true));
    await expect(
      new RaceEntriesRepository(edit.db).update('p1', 'r1', input),
    ).resolves.toBe('updated');
    expect(isHorseCheck(edit.statements[1]!)).toBe(true);
  });
});
