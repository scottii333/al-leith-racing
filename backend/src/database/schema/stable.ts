import { sql } from 'drizzle-orm';
import {
  check,
  date,
  foreignKey,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  time,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { createdAt, deletedAt, id } from './columns.js';
import { profiles, trainers } from './people.js';

export const horses = pgTable(
  'horses',
  {
    id: id(),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    bredIn: text('bred_in'),
    sex: text('sex'),
    foaledYear: integer('foaled_year'),
    colour: text('colour'),
    sire: text('sire'),
    dam: text('dam'),
    photoKey: text('photo_key'),
    addedBy: uuid('added_by')
      .notNull()
      .references(() => profiles.id),
    createdAt: createdAt(),
  },
  (t) => [
    check('horses_slug_format', sql`${t.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`),
    // R9: the same letters the app allows (Latin, accents, ' . -), at most 30.
    check(
      'horses_name_format',
      sql`char_length(${t.name}) between 1 and 30 and ${t.name} ~ '^[A-Za-z\\u00C0-\\u00FF'' .-]+$'`,
    ),
    check(
      'horses_bred_in',
      sql`${t.bredIn} in ('AE', 'FR', 'GB', 'IRE', 'USA', 'CHI')`,
    ),
    check(
      'horses_sex',
      sql`${t.sex} in ('colt', 'filly', 'gelding', 'mare', 'horse')`,
    ),
    // The upper limit moves with the calendar, so our API checks it; the database refuses only nonsense.
    check('horses_foaled_year', sql`${t.foaledYear} >= 1900`),
    // R9: not already in the stable, whatever the capitals.
    uniqueIndex('horses_name_lower_key').on(sql`lower(${t.name})`),
    index('horses_added_by_idx').on(t.addedBy),
  ],
);

export const horseTrainers = pgTable(
  'horse_trainers',
  {
    horseId: uuid('horse_id')
      .notNull()
      .references(() => horses.id, { onDelete: 'cascade' }),
    trainerId: uuid('trainer_id')
      .notNull()
      .references(() => trainers.id),
  },
  (t) => [
    primaryKey({ columns: [t.horseId, t.trainerId] }),
    index('horse_trainers_trainer_id_idx').on(t.trainerId),
  ],
);

export const raceEntries = pgTable(
  'race_entries',
  {
    id: id(),
    horseId: uuid('horse_id').notNull(),
    trainerId: uuid('trainer_id').notNull(),
    raceName: text('race_name').notNull(),
    racecourse: text('racecourse').notNull(),
    // "Not in the past" is checked by our API: a database rule on today's date would refuse old rows on a restore.
    raceDate: date('race_date').notNull(),
    startTime: time('start_time'),
    metres: integer('metres'),
    raceClass: text('race_class'),
    addedBy: uuid('added_by')
      .notNull()
      .references(() => profiles.id),
    createdAt: createdAt(),
    deletedAt: deletedAt(),
  },
  (t) => [
    // R7: the pair must exist in horse_trainers, so a trainer can only enter a horse they train.
    foreignKey({
      name: 'race_entries_horse_trainer_fkey',
      columns: [t.horseId, t.trainerId],
      foreignColumns: [horseTrainers.horseId, horseTrainers.trainerId],
    }),
    check(
      'race_entries_race_name_length',
      sql`char_length(${t.raceName}) between 1 and 120`,
    ),
    check(
      'race_entries_racecourse_length',
      sql`char_length(${t.racecourse}) between 1 and 80`,
    ),
    check('race_entries_metres', sql`${t.metres} between 800 and 7200`),
    check(
      'race_entries_race_class_length',
      sql`char_length(${t.raceClass}) <= 40`,
    ),
    index('race_entries_horse_trainer_idx').on(t.horseId, t.trainerId),
    // R8: every trainer's races from today on, soonest first.
    index('race_entries_upcoming_idx')
      .on(t.raceDate)
      .where(sql`${t.deletedAt} is null`),
    index('race_entries_trainer_upcoming_idx')
      .on(t.trainerId, t.raceDate)
      .where(sql`${t.deletedAt} is null`),
    index('race_entries_added_by_idx').on(t.addedBy),
  ],
);
