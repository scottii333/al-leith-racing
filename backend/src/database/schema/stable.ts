import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  time,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { app } from './app-schema.js';
import { createdAt, deletedAt, id } from './columns.js';
import { profiles, trainers } from './people.js';

export const horses = app.table(
  'horses',
  {
    id: id(),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    bredIn: text('bred_in'),
    sex: text('sex'),
    breed: text('breed'),
    foaledYear: integer('foaled_year'),
    colour: text('colour'),
    sire: text('sire'),
    dam: text('dam'),
    photoKey: text('photo_key'),
    addedBy: uuid('added_by')
      .notNull()
      .references(() => profiles.id),
    createdAt: createdAt(),
    deletedAt: deletedAt(),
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
    // Decision 0087: a fixed breed list, and short free text for the other details (trimmed by our API).
    check(
      'horses_breed',
      sql`${t.breed} in ('Thoroughbred', 'Arabian', 'Quarter Horse', 'Other')`,
    ),
    check(
      'horses_colour',
      sql`char_length(${t.colour}) between 1 and 40 and ${t.colour} = btrim(${t.colour})`,
    ),
    check(
      'horses_sire',
      sql`char_length(${t.sire}) between 1 and 80 and ${t.sire} = btrim(${t.sire})`,
    ),
    check(
      'horses_dam',
      sql`char_length(${t.dam}) between 1 and 80 and ${t.dam} = btrim(${t.dam})`,
    ),
    // Decision 0089: a horse's one photo lives in its own folder and is a photo file, so no horse can show another's picture.
    check(
      'horses_photo_key',
      sql`starts_with(${t.photoKey}, 'horses/' || ${t.id}::text || '/') and ${t.photoKey} ~ '\\.(jpg|png|heic)$' and char_length(${t.photoKey}) <= 200`,
    ),
    // The upper limit moves with the calendar, so our API checks it; the database refuses only nonsense.
    check('horses_foaled_year', sql`${t.foaledYear} >= 1900`),
    // R9: not already in the stable, whatever the capitals. A removed horse does not count, so its name can be added again (decision 0077).
    uniqueIndex('horses_name_lower_key')
      .on(sql`lower(${t.name})`)
      .where(sql`${t.deletedAt} is null`),
    uniqueIndex('horses_slug_key')
      .on(t.slug)
      .where(sql`${t.deletedAt} is null`),
    index('horses_added_by_idx').on(t.addedBy),
  ],
);

export const horseTrainers = app.table(
  'horse_trainers',
  {
    horseId: uuid('horse_id')
      .notNull()
      .references(() => horses.id, { onDelete: 'cascade' }),
    // The trainer's own account, not the public Team page, so the app's people stay apart (decision 0063).
    trainerId: uuid('trainer_id')
      .notNull()
      .references(() => profiles.id),
  },
  (t) => [
    primaryKey({ columns: [t.horseId, t.trainerId] }),
    index('horse_trainers_trainer_id_idx').on(t.trainerId),
  ],
);

export const raceEntries = app.table(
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
    // R7: a horse is in the same race on the same day once, whatever the capitals (our API trims the name first).
    // A removed race does not count, so it can be added again.
    uniqueIndex('race_entries_same_race_key')
      .on(t.horseId, t.raceDate, sql`lower(${t.raceName})`)
      .where(sql`${t.deletedAt} is null`),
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

// Decision 0088: a trainer's own record of a horse's wins, shown only to members. It never feeds the public Wins page, which comes from `wins` below.
export const horseWins = app.table(
  'horse_wins',
  {
    id: id(),
    // Wins go with their horse if it is ever erased for good (account deletion, R21); a removed horse only hides them.
    horseId: uuid('horse_id')
      .notNull()
      .references(() => horses.id, { onDelete: 'cascade' }),
    addedBy: uuid('added_by')
      .notNull()
      .references(() => profiles.id),
    raceName: text('race_name').notNull(),
    racecourse: text('racecourse').notNull(),
    country: text('country').notNull(),
    // "Not in the future" moves with the calendar, so our API checks it; the database refuses only nonsense.
    raceDate: date('race_date').notNull(),
    level: text('level'),
    jockey: text('jockey'),
    metres: integer('metres'),
    winningTime: text('winning_time'),
    margin: text('margin'),
    odds: text('odds'),
    fieldSize: integer('field_size'),
    surface: text('surface'),
    prize: text('prize'),
    report: text('report'),
    createdAt: createdAt(),
    deletedAt: deletedAt(),
  },
  (t) => [
    check(
      'horse_wins_race_name',
      sql`char_length(${t.raceName}) between 1 and 120 and ${t.raceName} = btrim(${t.raceName})`,
    ),
    check(
      'horse_wins_racecourse',
      sql`char_length(${t.racecourse}) between 1 and 80 and ${t.racecourse} = btrim(${t.racecourse})`,
    ),
    check(
      'horse_wins_country',
      sql`${t.country} in ('AE', 'FR', 'GB', 'IRE', 'USA', 'CHI')`,
    ),
    check('horse_wins_race_date', sql`${t.raceDate} >= date '1900-01-01'`),
    check(
      'horse_wins_level',
      sql`${t.level} in ('G1', 'G2', 'G3', 'listed', 'maiden', 'conditions', 'handicap')`,
    ),
    check(
      'horse_wins_jockey',
      sql`char_length(${t.jockey}) between 1 and 80 and ${t.jockey} = btrim(${t.jockey})`,
    ),
    check('horse_wins_metres', sql`${t.metres} between 800 and 7200`),
    // A winning time as racing writes it: 1:12.90, 1:26.2 or 55.08 (seconds only), the same as `wins`.
    check(
      'horse_wins_winning_time',
      sql`${t.winningTime} ~ '^([0-9]:)?[0-5]?[0-9]\\.[0-9]{1,2}$'`,
    ),
    check(
      'horse_wins_margin',
      sql`char_length(${t.margin}) between 1 and 40 and ${t.margin} = btrim(${t.margin})`,
    ),
    // Fractional odds as bookmakers write them, like 5/1 or 11/4.
    check('horse_wins_odds', sql`${t.odds} ~ '^[0-9]{1,3}/[0-9]{1,3}$'`),
    check('horse_wins_field_size', sql`${t.fieldSize} between 2 and 40`),
    check(
      'horse_wins_surface',
      sql`${t.surface} in ('turf', 'dirt', 'all_weather')`,
    ),
    check(
      'horse_wins_prize',
      sql`char_length(${t.prize}) between 1 and 40 and ${t.prize} = btrim(${t.prize})`,
    ),
    check(
      'horse_wins_report',
      sql`char_length(${t.report}) between 1 and 2000 and ${t.report} = btrim(${t.report})`,
    ),
    // A horse wins a race once: a double tap or a retry after a lost answer cannot save it twice. A removed win does not count.
    uniqueIndex('horse_wins_same_race_key')
      .on(t.horseId, t.raceDate, sql`lower(${t.raceName})`)
      .where(sql`${t.deletedAt} is null`),
    // The Record list: one horse's wins, newest first (read backwards).
    index('horse_wins_record_idx')
      .on(t.horseId, t.raceDate, t.id)
      .where(sql`${t.deletedAt} is null`),
    index('horse_wins_added_by_idx').on(t.addedBy),
  ],
);

// Wins are public facts (R15): every word in English and Arabic (R16), so both columns are required.
export const wins = pgTable(
  'wins',
  {
    id: id(),
    slug: text('slug').notNull().unique(),
    horseId: uuid('horse_id')
      .notNull()
      .references(() => horses.id),
    raceDate: date('race_date').notNull(),
    country: text('country').notNull(),
    grade: text('grade'),
    surface: text('surface'),
    winningTime: text('winning_time'),
    raceNameEn: text('race_name_en').notNull(),
    raceNameAr: text('race_name_ar').notNull(),
    racecourseEn: text('racecourse_en').notNull(),
    racecourseAr: text('racecourse_ar').notNull(),
    categoryEn: text('category_en').notNull(),
    categoryAr: text('category_ar').notNull(),
    // Kept as racing wrote it ("1,200m", "5 furlongs"), so no distance is converted or rounded.
    distanceEn: text('distance_en'),
    distanceAr: text('distance_ar'),
    jockeyEn: text('jockey_en'),
    jockeyAr: text('jockey_ar'),
    reportEn: text('report_en').notNull(),
    reportAr: text('report_ar').notNull(),
    photoKey: text('photo_key'),
    photoAltEn: text('photo_alt_en'),
    photoAltAr: text('photo_alt_ar'),
    createdAt: createdAt(),
    deletedAt: deletedAt(),
  },
  (t) => [
    check('wins_slug_format', sql`${t.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`),
    check(
      'wins_country',
      sql`${t.country} in ('uae', 'uk', 'france', 'morocco')`,
    ),
    check('wins_grade', sql`${t.grade} in ('G1', 'G2', 'G3')`),
    check('wins_surface', sql`${t.surface} in ('turf', 'dirt', 'all_weather')`),
    // A winning time as racing writes it: 1:12.90, 1:26.2 or 55.08 (seconds only).
    check(
      'wins_winning_time',
      sql`${t.winningTime} ~ '^([0-9]:)?[0-5]?[0-9]\\.[0-9]{1,2}$'`,
    ),
    check(
      'wins_words_length',
      sql`char_length(${t.raceNameEn}) between 1 and 120 and char_length(${t.raceNameAr}) between 1 and 120
        and char_length(${t.racecourseEn}) between 1 and 80 and char_length(${t.racecourseAr}) between 1 and 80
        and char_length(${t.categoryEn}) between 1 and 80 and char_length(${t.categoryAr}) between 1 and 80
        and char_length(${t.reportEn}) between 1 and 2000 and char_length(${t.reportAr}) between 1 and 2000`,
    ),
    // R16: a distance, a jockey name or a photo description comes in both languages or in neither.
    check(
      'wins_distance_both_languages',
      sql`(${t.distanceEn} is null) = (${t.distanceAr} is null)`,
    ),
    check(
      'wins_jockey_both_languages',
      sql`(${t.jockeyEn} is null) = (${t.jockeyAr} is null)`,
    ),
    check(
      'wins_photo_alt_both_languages',
      sql`(${t.photoAltEn} is null) = (${t.photoAltAr} is null)`,
    ),
    index('wins_horse_id_idx').on(t.horseId),
    // The Wins page lists the newest first.
    index('wins_race_date_idx')
      .on(t.raceDate)
      .where(sql`${t.deletedAt} is null`),
  ],
);

export const winTrainers = pgTable(
  'win_trainers',
  {
    winId: uuid('win_id')
      .notNull()
      .references(() => wins.id, { onDelete: 'cascade' }),
    trainerId: uuid('trainer_id')
      .notNull()
      .references(() => trainers.id),
  },
  (t) => [
    primaryKey({ columns: [t.winId, t.trainerId] }),
    index('win_trainers_trainer_id_idx').on(t.trainerId),
  ],
);

// The UAE racing calendar: one meeting a day at a racecourse.
export const raceDays = pgTable(
  'race_days',
  {
    id: id(),
    raceDate: date('race_date').notNull(),
    venue: text('venue').notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    check(
      'race_days_venue',
      sql`${t.venue} in ('meydan', 'jebelali', 'abudhabi', 'alain', 'sharjah')`,
    ),
    unique('race_days_date_venue_key').on(t.raceDate, t.venue),
  ],
);

export const raceDayRaces = pgTable(
  'race_day_races',
  {
    id: id(),
    raceDayId: uuid('race_day_id')
      .notNull()
      .references(() => raceDays.id, { onDelete: 'cascade' }),
    // The order on our list; the official race number and name are not known for every race.
    position: integer('position').notNull(),
    number: integer('number'),
    name: text('name'),
    breed: text('breed').notNull(),
    raceClass: text('race_class'),
    band: text('band'),
    // Ages are "4 and up" (min_age, and_up) or by hemisphere (northern, southern), never both.
    minAge: integer('min_age'),
    andUp: boolean('and_up'),
    northernAge: integer('northern_age'),
    southernAge: integer('southern_age'),
    metres: integer('metres').notNull(),
    surface: text('surface').notNull(),
    prizeAed: integer('prize_aed'),
  },
  (t) => [
    unique('race_day_races_day_position_key').on(t.raceDayId, t.position),
    unique('race_day_races_day_number_key').on(t.raceDayId, t.number),
    check('race_day_races_position_positive', sql`${t.position} > 0`),
    check('race_day_races_number_positive', sql`${t.number} > 0`),
    check(
      'race_day_races_name_length',
      sql`char_length(${t.name}) between 1 and 120`,
    ),
    check(
      'race_day_races_breed',
      sql`${t.breed} in ('thoroughbred', 'arabian')`,
    ),
    check(
      'race_day_races_class',
      sql`${t.raceClass} in ('G1', 'G2', 'G3', 'listed', 'maiden', 'conditions', 'handicap')`,
    ),
    check('race_day_races_band', sql`${t.band} ~ '^[0-9]{1,3}-[0-9]{1,3}$'`),
    check(
      'race_day_races_ages',
      sql`(${t.minAge} is not null and ${t.andUp} is not null and ${t.northernAge} is null and ${t.southernAge} is null)
        or (${t.minAge} is null and ${t.andUp} is null and ${t.northernAge} is not null and ${t.southernAge} is not null)
        or (${t.minAge} is null and ${t.andUp} is null and ${t.northernAge} is null and ${t.southernAge} is null)`,
    ),
    check('race_day_races_metres', sql`${t.metres} between 800 and 7200`),
    check('race_day_races_surface', sql`${t.surface} in ('turf', 'dirt')`),
    check('race_day_races_prize', sql`${t.prizeAed} >= 0`),
  ],
);
